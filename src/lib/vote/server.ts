import "server-only";
import { cookies } from "next/headers";
import { asPublic, asVoteDesk } from "@/lib/database/client";
import { backend, env } from "@/lib/env";
import { voteUrl } from "./address";
import { seal, unseal, type Voter } from "./token";

const secure = () => voteUrl()?.startsWith("https:") ?? true;
export const hostCookie = (n: string) => (secure() ? `__Host-${n}` : n); // __Host- cookies cannot be planted by another subdomain
const HOURS = 2;

/** What still has to be set on the server before anyone can vote. Voting stays shut until this is empty. */
export function missing(): string[] {
  if (backend() === "local") return [];
  return [!env.voteSecret() && "VOTE_SECRET", !env.voteGoogleId() && "VOTE_GOOGLE_CLIENT_ID", !env.turnstile() && "TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY"].filter((x): x is string => !!x);
}
export const signingSecret = () => { const s = env.voteSecret() ?? (backend() === "local" ? env.localSecret() : undefined); if (!s) throw new Error("Set VOTE_SECRET (32 characters or more)"); return s; };

/* ---------- the voter's own short session, unrelated to dashboard accounts ---------- */
export async function openSession(who: Voter) { (await cookies()).set(hostCookie("shirt-voter"), seal(signingSecret(), "voter", who, HOURS * 3600), { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: HOURS * 3600 }); }
export async function closeSession() { (await cookies()).set(hostCookie("shirt-voter"), "", { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: 0 }); }
export const voter = async () => unseal<Voter>(signingSecret(), "voter", (await cookies()).get(hostCookie("shirt-voter"))?.value);

/** True only for requests our own page sent. */
export function ownPage(req: Request): boolean {
  const home = voteUrl(), site = req.headers.get("sec-fetch-site");
  return !!home && req.headers.get("origin") === new URL(home).origin && (site === null || site === "same-origin");
}
/** Cloudflare Turnstile: each pass works once, for five minutes, on our address only. */
export async function human(pass: string): Promise<boolean> {
  const t = env.turnstile();
  if (!t) return backend() === "local";
  if (!pass || pass.length > 2048) return false;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: new URLSearchParams({ secret: t.secret, response: pass }), cache: "no-store", signal: AbortSignal.timeout(8000) });
    const a = (await r.json()) as { success?: boolean; hostname?: string; action?: string };
    return a.success === true && (backend() === "local" || (a.hostname === new URL(voteUrl()!).hostname && a.action === "vote"));
  } catch (e) { console.error("Turnstile:", e); return false; }
}

export type Outcome = "counted" | "already" | "closed" | "picks" | "account";
export const castVote = async (who: Voter, picks: string[]) => (await asVoteDesk((sql) => sql<{ r: Outcome }>("select app.cast_shirt_vote($1, $2, $3::text::uuid[]) as r", [who.id, who.email, `{${picks.join(",")}}`])))[0]!.r;
/** The vote this person has saved, first to third, or null. */
export const myVote = async (who: Voter) => { const r = (await asVoteDesk((sql) => sql<{ r: string | null }>("select array_to_string(app.my_shirt_vote($1, $2), ',') as r", [who.id, who.email])))[0]!.r; return r ? r.split(",") : null; };

export interface Shirt { id: string; n: number; front: string; back: string | null; frontFull: boolean; backFull: boolean }
/** What anyone may know before signing in. */
export interface Board { title: string; open: boolean; soon: boolean; opens: string | null; closes: string | null; ranked: boolean; ready: boolean; siteKey: string | null; announced: boolean }
export async function board(): Promise<Board> {
  return asPublic(async (sql) => {
    const [p] = await sql<{ title: string; is_open: boolean; opens_at: string | Date | null; closes_at: string | Date | null; ranked: boolean; show_results: boolean }>("select title, is_open, opens_at, closes_at, ranked, show_results from public.shirt_polls where is_current");
    const iso = (d: string | Date | null) => (d ? new Date(d).toISOString() : null), opens = iso(p?.opens_at ?? null), closes = iso(p?.closes_at ?? null), now = Date.now(), ready = !missing().length;
    const over = !!closes && Date.parse(closes) <= now, early = !!opens && Date.parse(opens) > now;
    return { title: p?.title ?? "T-shirt", open: !!p?.is_open && !over && !early && ready, soon: !!p?.is_open && early, opens, closes, ranked: p?.ranked ?? true, ready, siteKey: env.turnstile()?.site ?? null, announced: !!p?.show_results };
  });
}
/** The shirts, and the results once they are published. Only for someone who has signed in. */
export interface Rack { shirts: Shirt[]; results: { id: string; points: number; firsts: number }[] | null }
let held: { until: number; rack: Promise<Rack> } | undefined;
export function rack(): Promise<Rack> {
  if (held && held.until > Date.now()) return held.rack; // the same for every voter, so a rush asks the database once every few seconds
  const now = asVoteDesk(async (sql) => {
    const shirts = await sql<Shirt>(`select id, n, front, back, front_full as "frontFull", back_full as "backFull" from app.shirt_rack()`), results = await sql<{ id: string; points: number; firsts: number }>("select design_id as id, points, firsts from app.shirt_results()");
    return { shirts, results: results.length ? results : null };
  });
  held = { until: Date.now() + 5000, rack: now }; now.catch(() => { held = undefined; });
  return now;
}
