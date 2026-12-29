import "server-only";
import { mkdir, readdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type OutputInfo } from "sharp";
import { backend, env } from "@/lib/env";
import { s3List, s3Read, s3Remove, s3Write } from "./s3";

const MAX = 8 * 1024 * 1024;
type Bucket = "media" | "vault";
type Saved = { path: string; url: string; bucket: Bucket; width: number; height: number; bytes: number };
const folder = () => path.join(/* turbopackIgnore: true */ process.cwd(), env.localDir(), "uploads");

/** Only the server's own key opens the picture folders. Every caller has already checked who is asking. */
async function store(bucket: Bucket) { return (await import("@/lib/auth/supabase")).supabaseAdmin().storage.from(bucket); }
/** The stored file, or null when there is none. Whoever calls this has checked who may see it. */
export async function readUpload(bucket: Bucket, key: string): Promise<Buffer | null> {
  if (backend() === "local") return readFile(path.join(folder(), key)).catch(() => null);
  if (backend() === "aws") return s3Read(key);
  const { data, error } = await (await store(bucket)).download(key);
  if (error) { if (/not.?found|404/i.test(`${error.name} ${error.message}`) || (error as { status?: number }).status === 400) return null; throw new Error(error.message); }
  return Buffer.from(await data.arrayBuffer());
}
/** Decodes and re-encodes every upload, so what we store is always a real image with its metadata (and location) stripped. */
export async function storeImage(file: File, name: string): Promise<Saved | { error: string }> {
  if (file.size > MAX) return { error: "Pictures can be up to 8 MB." };
  let out: { data: Buffer; info: OutputInfo };
  try {
    const img = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 });
    const { format, pages = 1 } = await img.metadata();
    if (pages > 1) return { error: "Use a picture that does not move." };
    if (!format || !["jpeg", "png", "webp", "heif", "avif"].includes(format)) return { error: "Use a JPEG, PNG, WebP or AVIF picture." };
    out = await img.rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
  } catch { return { error: "That file is not a picture we can read." }; }
  const key = `${name}.webp`, size = { width: out.info.width, height: out.info.height, bytes: out.data.length };
  if (backend() === "local") {
    await mkdir(folder(), { recursive: true });
    await writeFile(path.join(folder(), key), out.data);
  } else if (backend() === "aws") await s3Write(key, out.data);
  else {
    // the private folder: /media/<name> hands a picture out only once something published uses it
    const { error } = await (await store("vault")).upload(key, out.data, { contentType: "image/webp" });
    if (error) throw new Error(error.message);
  }
  return { path: key, url: `/media/${key}`, bucket: "vault", ...size };
}
/** Gives up after a while, so that one silent answer cannot hold up everything behind it. */
const within = <T,>(p: Promise<T>, ms = 15_000) => { let t: NodeJS.Timeout; return Promise.race([p, new Promise<never>((_ok, no) => { t = setTimeout(() => no(new Error("The picture store did not answer in time")), ms); })]).finally(() => clearTimeout(t)); };
const NAME = /^[a-z0-9-]+\.webp$/;
/** Whether the file is there. Throws when the store does not say. */
async function there(bucket: Bucket, key: string): Promise<boolean> {
  const { data, error } = await within((await store(bucket)).exists(key));
  // "no" counts only when the store says that there is no such file: any other error (no permission, too busy, out of order) says nothing about the file
  if (error && !missing(error)) throw new Error(`The store could not say whether it has the file: ${error.message}`);
  return data;
}
/** The store's own words for "no such file". It answers 404, or 400 with the reason in words. */
function missing(e: { message?: string; status?: number; code?: string }): boolean { return e.status === 404 || e.code === "NoSuchKey" || /not.?found|no.?such.?key/i.test(e.message ?? ""); }
/**
 * Whether the old public address still hands the file out. The query makes it a new question, not a remembered answer.
 * Only a clear "no such file" is a no. Every other answer (too many questions, an error of the store, a detour) throws, and the removal is tried again.
 */
async function openToAll(key: string): Promise<boolean> {
  const res = await fetch(`${env.supabaseUrl()}/storage/v1/object/public/media/${key}?check=${Date.now()}`, { headers: { Range: "bytes=0-0" }, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (res.ok) { await res.body?.cancel(); return true; }
  if (res.status === 404) return false;
  if (res.status === 400) { const said = (await res.json().catch(() => null)) as { statusCode?: string | number; error?: string; message?: string } | null; if (said && (String(said.statusCode) === "404" || missing({ message: `${said.error} ${said.message}` }))) return false; }
  throw new Error(`The public address gave an unexpected answer (${res.status})`);
}
/** Puts a picture from the public folder into the private one as well, reads it back and compares every byte. False when there is nothing to copy. Doing it twice does no harm. */
export async function copyToVault(key: string): Promise<boolean> {
  if (!NAME.test(key)) return false;
  if (backend() !== "supabase") return true; // one folder here
  if (!(await there("media", key))) return there("vault", key); // an earlier try got this far
  const old = await within(readUpload("media", key)); if (!old) throw new Error("The public copy could not be read");
  const { error } = await within((await store("vault")).upload(key, old, { contentType: "image/webp", upsert: true })); if (error) throw new Error(error.message);
  if (!(await within(readUpload("vault", key)))?.equals(old)) throw new Error("The private copy does not match");
  return true;
}
/** Deletes a file and then makes sure that it is gone. Throws in every other case, so that nobody can take a failure for a success. */
export async function removeUpload(bucket: Bucket, key: string): Promise<void> {
  if (!NAME.test(key)) throw new Error("Not the name of a picture");
  if (backend() === "local") { if (bucket === "vault") await unlink(path.join(folder(), key)).catch((e: NodeJS.ErrnoException) => { if (e.code !== "ENOENT") throw e; }); return; }
  if (backend() === "aws") { if (bucket === "vault") await s3Remove(key); return; } // there is no public folder
  const { error } = await within((await store(bucket)).remove([key])); if (error) throw new Error(error.message);
  if (await there(bucket, key)) throw new Error("The store still has the file");
  if (bucket === "media" && await openToAll(key)) throw new Error("The public address still answers");
}
/** Every file in a folder. */
export async function listUploads(bucket: Bucket): Promise<{ name: string; at: number }[]> {
  if (backend() === "local") return bucket === "media" ? [] : (await readdir(folder()).catch(() => [])).map((name) => ({ name, at: 0 }));
  if (backend() === "aws") return bucket === "media" ? [] : s3List();
  const box = await store(bucket), all: { name: string; at: number }[] = [];
  for (;;) {
    const { data, error } = await within(box.list("", { limit: 1000, offset: all.length, sortBy: { column: "name", order: "asc" } })); if (error) throw new Error(error.message);
    all.push(...data.map((f) => ({ name: f.name, at: Date.parse(f.created_at ?? "") || 0 }))); if (data.length < 1000) return all;
  }
}
