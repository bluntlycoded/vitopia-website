import "server-only";
import { createHmac } from "node:crypto";
import { asGoogleDesk } from "@/lib/database/client";
import { env } from "@/lib/env";
import { join, place, SQL } from "@/lib/database/query";

const hits = new Map<string, { n: number; reset: number }>(), shut = new Map<string, number>();
/** This server's own count. It answers at once and spares the database during a flood. */
function here(key: string, max: number, seconds: number): number {
  const now = Date.now();
  if (hits.size > 5000) { for (const [k, v] of hits) if (v.reset < now) hits.delete(k); for (const [k, v] of shut) if (v < now) shut.delete(k); if (hits.size > 50_000) hits.clear(); }
  const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + seconds * 1000 }); return 1; }
  return ++h.n;
}
const secretKey = (key: string) => { const i = key.indexOf(":"); return `${key.slice(0, i)}:${createHmac("sha256", env.authSecret() ?? "unset").update(key.slice(i + 1)).digest("base64url")}`; };
/** The count every server shares. If the database does not answer, this server's own count still stands. */
async function everywhere(key: string, max: number, seconds: number, n: number): Promise<boolean> {
  try { return (await asGoogleDesk((sql) => sql<{ ok: boolean }>(SQL`select app.take($1,$2,$3,$4) as ok`, [secretKey(key), max, seconds, n])))[0]!.ok; }
  catch (e) { console.error("Rate limit:", e instanceof Error ? e.message : "failed"); return true; }
}
/** True while there have been at most max tries in this many seconds, on all servers together. key: "what:who". */
export async function limit(key: string, max: number, seconds: number): Promise<boolean> {
  return here(key, max, seconds) <= max && everywhere(key, max, seconds, 1);
}
export type Answer = "ok" | "over" | "down";
/**
 * For signing in, codes and votes. Several counts in one question to the database, in order, stopping at the first that is full.
 * Unlike limit(), it says "down" when the shared count cannot be reached, and the caller refuses: a guesser must not gain tries by catching the database at a bad moment.
 */
export async function guard(...tries: [key: string, max: number, seconds: number][]): Promise<Answer> {
  for (const [key, max, seconds] of tries) if (here(key, max, seconds) > max) return "over";
  const each = join(tries.map((_t, i) => SQL`when not app.take(${place(3 * i + 1)}, ${place(3 * i + 2)}::int, ${place(3 * i + 3)}::int) then false`), SQL` `);
  try { return (await asGoogleDesk((sql) => sql<{ ok: boolean }>(SQL`select case ${each} else true end as ok`, tries.flatMap(([key, max, seconds]) => [secretKey(key), max, seconds]))))[0]!.ok ? "ok" : "over"; }
  catch (e) { console.error("Rate limit, refusing:", e instanceof Error ? e.message : "failed"); return "down"; }
}
export const DOWN = "This is not available for a moment. Try again shortly.";
/** For things that happen all the time, such as page views: the shared count hears about every 25th (or as many as `step` says), so it costs next to nothing. */
export async function limitBulk(key: string, max: number, seconds: number, step = 25): Promise<boolean> {
  if ((shut.get(key) ?? 0) > Date.now()) return false;
  const n = here(key, max, seconds);
  if (n > max) return false;
  if (n % step || await everywhere(key, max, seconds, step)) return true;
  shut.set(key, Date.now() + Math.min(seconds, 60) * 1000);
  return false;
}
/** Voters' sign-ins, and their votes, from one internet address in ten minutes. High, because a whole campus can share one address; each person has limits of their own. */
export const CAMPUS = 20_000;
/**
 * The visitor's address as the host saw it. Vercel sets its own headers and drops any the visitor made up. With our AWS backend the website stands on Amplify, where CloudFront writes
 * the visitor's address and port itself, over anything the visitor made up; the other list ends there with Amazon's own machines, the same ones for everybody.
 * Elsewhere, and with SERVER=own (no CloudFront in front, so a visitor could make up its header), every proxy adds the address it saw to the end of the list, so the visitor's own is the last one, or further from the end where TRUSTED_PROXIES says that
 * more than one of the host's own stand in between. Never counted from the front: that part a visitor can make up.
 */
export const clientIp = (h: Headers): string => {
  if (process.env.VERCEL) return (h.get("x-vercel-forwarded-for") ?? h.get("x-real-ip"))?.trim() || "unknown";
  if (process.env.VITOPIA_BACKEND?.trim() === "aws" && !env.ownServer()) return h.get("cloudfront-viewer-address")?.trim().replace(/:\d+$/, "") || "unknown";
  return h.get("x-forwarded-for")?.split(",").at(-Math.min(5, Math.max(1, Math.trunc(Number(process.env.TRUSTED_PROXIES)) || 1)))?.trim() || "unknown";
};
