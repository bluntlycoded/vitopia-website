import "server-only";
import { asGoogleDesk, asUser } from "@/lib/database/client";
import { OLD_PUBLIC } from "@/lib/admin/old-public";
import { securityEvent } from "@/lib/security-log";
import { copyToVault, listUploads, removeUpload } from "./storage";
import { SQL } from "@/lib/database/query";

/*
 * Picture files that have to go. The database writes the list itself, in the same transaction that takes a picture out of use (app.note_removal).
 * So whatever stops the server or the store half way, the line stays, and the work is taken up again. Every step can be repeated without harm.
 */
type Job = { bucket: "media" | "vault"; path: string };
export interface Removed { done: Job[]; failed: (Job & { why: string })[] }
async function inEights<T>(list: T[], fn: (x: T) => Promise<void>, until = Infinity) { let i = 0; for (; i < list.length && Date.now() < until; i += 8) await Promise.all(list.slice(i, i + 8).map(fn)); return Math.max(0, list.length - i); }
/** Works through the list until it is empty, or time is up, or nothing more succeeds. */
export async function finishRemovals(until = Date.now() + 10_000): Promise<Removed> {
  const out: Removed = { done: [], failed: [] };
  while (Date.now() < until) {
    const jobs = await asGoogleDesk((sql) => sql<Job>(SQL`select bucket, path from app.next_removals(24)`)), before = out.done.length;
    await inEights(jobs, async (j) => {
      let why: string | null = null; try { await removeUpload(j.bucket, j.path); } catch (e) { why = e instanceof Error ? e.message : "failed"; }
      try { await asGoogleDesk((sql) => sql(SQL`select app.removal_result($1, $2, $3)`, [j.bucket, j.path, why])); } catch { why ??= "It could not be written down that the file is gone"; } // the line stays, and somebody looks again in two minutes
      if (why === null) out.done.push(j); else if (!out.failed.some((f) => f.bucket === j.bucket && f.path === j.path)) out.failed.push({ ...j, why });
    });
    if (jobs.length < 24 || out.done.length === before) break;
  }
  const open = out.failed.filter((f) => f.bucket === "media").length;
  if (out.failed.length) console.error("Picture files not removed:", out.failed.length, out.failed[0]!.why);
  if (open) securityEvent("picture_still_public", { detail: `${open} files` });
  return out;
}
/** Asks for a file to go that no picture in the library uses. */
export const queueRemoval = (bucket: Job["bucket"], path: string) => asGoogleDesk((sql) => sql<{ ok: boolean }>(SQL`select app.queue_removal($1, $2) as ok`, [bucket, path])).then(([r]) => r!.ok);
/** After an upload that could not be written down. If the database is away as well, the file is private anyway, and "Check the folders" finds it. */
export async function dropUpload(bucket: Job["bucket"], path: string): Promise<void> {
  try { await removeUpload(bucket, path); } catch (e) { console.error("Upload not cleaned up:", e instanceof Error ? e.message : "failed"); await queueRemoval(bucket, path).catch(() => {}); }
}
export interface Moved { moved: number; missing: number; failed: number; left: number; why: string; removed: Removed }
/** Moves what is left in the old public folder: copy, compare, point the website at the copy, and only then remove the public one. */
export async function moveOldPictures(userId: string, until = Date.now() + 20_000): Promise<Moved> {
  const list = await asUser(userId, (sql) => sql<{ id: string; path: string }>(SQL`select id, path from public.media where ${OLD_PUBLIC} order by created_at`)), m = { moved: 0, missing: 0, failed: 0, why: "" };
  const left = await inEights(list, async (p) => {
    try { if (!(await copyToVault(p.path))) { m.missing++; return; } await asUser(userId, (sql) => sql(SQL`update public.media set bucket = 'vault', url = '/media/' || path where id = $1 and bucket = 'media'`, [p.id])); m.moved++; }
    catch (e) { m.failed++; m.why = e instanceof Error ? e.message : "failed"; }
  }, until);
  return { ...m, left, removed: await finishRemovals(Math.max(until, Date.now() + 8000)) };
}
export interface Checked { /** In the public folder with no picture in the library behind them. */ strays: number; removed: Removed; /** In the library, but the file is not there. */ missing: string[]; /** Private files nothing uses. */ loose: number; /** Public files with names that are not ours: somebody has to look. */ odd: number }
const QUARTER = 15 * 60_000;
/** Compares the two folders with the library. Public files nobody uses get a private copy and leave the public folder; private ones are only counted, so nothing is ever lost here. */
export async function checkFolders(userId: string): Promise<Checked> {
  const [open, vault] = await Promise.all([listUploads("media"), listUploads("vault")]); // before the library, so that a picture added meanwhile is not taken for a stray
  const rows = await asUser(userId, (sql) => sql<Job>(SQL`select bucket, path from public.media where url not like '/art/%'`)), used = new Set(rows.map((r) => `${r.bucket}/${r.path}`)), old = Date.now() - QUARTER;
  const have = new Set([...open.map((f) => `media/${f.name}`), ...vault.map((f) => `vault/${f.name}`)]), free = open.filter((f) => !used.has(`media/${f.name}`) && f.at < old), ours = free.filter((f) => /^[a-z0-9-]+\.webp$/.test(f.name)); let strays = 0;
  await inEights(ours, async (f) => { if (await copyToVault(f.name) && await queueRemoval("media", f.name)) strays++; });
  return { strays, removed: await finishRemovals(), missing: rows.filter((r) => !have.has(`${r.bucket}/${r.path}`)).map((r) => r.path), loose: vault.filter((f) => !used.has(`vault/${f.name}`) && f.at < old).length, odd: free.length - ours.length };
}
