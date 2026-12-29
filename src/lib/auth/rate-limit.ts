import "server-only";
import { createHmac } from "node:crypto";
import { asGoogleDesk } from "@/lib/database/client";
import { env } from "@/lib/env";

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
  try { return (await asGoogleDesk((sql) => sql<{ ok: boolean }>("select app.take($1,$2,$3,$4) as ok", [secretKey(key), max, seconds, n])))[0]!.ok; }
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
  const each = tries.map((_t, i) => `when not app.take($${3 * i + 1}, $${3 * i + 2}::int, $${3 * i + 3}::int) then false`).join(" ");
  try { return (await asGoogleDesk((sql) => sql<{ ok: boolean }>(`select case ${each} else true end as ok`, tries.flatMap(([key, max, seconds]) => [secretKey(key), max, seconds]))))[0]!.ok ? "ok" : "over"; }
  catch (e) { console.error("Rate limit, refusing:", e instanceof Error ? e.message : "failed"); return "down"; }
}
export const DOWN = "This is not available for a moment. Try again shortly.";
/** For things that happen all the time, such as page views: the shared count hears about every 25th, so it costs next to nothing. */
export async function limitBulk(key: string, max: number, seconds: number): Promise<boolean> {
  if ((shut.get(key) ?? 0) > Date.now()) return false;
  const n = here(key, max, seconds);
  if (n > max) return false;
  if (n % 25 || await everywhere(key, max, seconds, 25)) return true;
  shut.set(key, Date.now() + Math.min(seconds, 60) * 1000);
  return false;
}
/** Voters' sign-ins, and their votes, from one internet address in ten minutes. High, because a whole campus can share one address; each person has limits of their own. */
export const CAMPUS = 20_000;
/** The visitor's address as the host saw it. Vercel sets its own headers and drops any the visitor made up; elsewhere every proxy adds the address it saw to the end of the list, so the visitor's own is the last one, or further from the end where TRUSTED_PROXIES says that more than one of the host's own stand in between. Never counted from the front: that part a visitor can make up. */
export const clientIp = (h: Headers) => (process.env.VERCEL ? h.get("x-vercel-forwarded-for") ?? h.get("x-real-ip") : h.get("x-forwarded-for")?.split(",").at(-Math.min(5, Math.max(1, Math.trunc(Number(process.env.TRUSTED_PROXIES)) || 1))))?.trim() || "unknown";
