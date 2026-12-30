import "server-only";
import { cookies } from "next/headers";
import type { Fit, Shape } from "@/components/vote/fit";
import { asPublic, asVoteDesk } from "@/lib/database/client";
import { backend, env } from "@/lib/env";
import { passFor } from "@/lib/media/pass";
import { voteUrl } from "./address";
import { forEachKind, KINDS, lightLook, type Kind } from "./kinds";
import { withShape } from "./shapes";
import { orderFor, seal, unseal, type Voter } from "./token";
import { outOfTurn, turnsSchema, type Turn } from "./turns";
import { SQL } from "@/lib/database/query";

const secure = () => voteUrl()?.startsWith("https:") ?? true;
export const hostCookie = (n: string) => (secure() ? `__Host-${n}` : n); // __Host- cookies cannot be planted by another subdomain
const HOURS = 2;

/** What still has to be set on the server before anyone can vote. Voting stays shut until this is empty. */
export function missing(): string[] {
  if (backend() === "local") return [];
  return [!env.voteSecret() && "VOTE_SECRET", !env.authSecret() && "AUTH_SECRET", !env.voteGoogleId() && "VOTE_GOOGLE_CLIENT_ID", !env.turnstile() && "TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY"].filter((x): x is string => !!x);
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

let slots: { until: number; got: Promise<Turn[]> } | undefined;
/** The times of the batches, or none while every batch may vote together. Kept for five seconds, like the designs. */
function turns(): Promise<Turn[]> {
  if (slots && slots.until > Date.now()) return slots.got;
  const got = asPublic((sql) => sql<{ value: unknown }>(SQL`select value from public.site_settings where key = 'vote_turns'`)).then(([row]) => { const t = row && turnsSchema.parse(row.value); return t?.on ? t.turns : []; });
  slots = { until: Date.now() + 5000, got }; got.catch(() => { slots = undefined; });
  return got;
}
/** The time of this voter's batch when that is not now, or null when they may vote. */
export const waitsFor = async (who: Voter) => outOfTurn(who.email, await turns());

export type Outcome = "counted" | "already" | "closed" | "picks" | "account";
export const castVote = async (who: Voter, kind: Kind, picks: string[]) => (await asVoteDesk((sql) => sql<{ r: Outcome }>(SQL`select app.cast_shirt_vote($1, $2, $3::text::uuid[], $4) as r`, [who.id, who.email, `{${picks.join(",")}}`, kind])))[0]!.r;
/** outs: who was swiped out of each fight. The order of the fights is ours, and the database works out the points. */
export const castFights = async (who: Voter, kind: Kind, outs: string[]) => { const order = orderFor(signingSecret(), who.id, kind, (await racks())[kind].shirts.map((s) => s.id)); return (await asVoteDesk((sql) => sql<{ r: Outcome }>(SQL`select app.cast_shirt_fights($1, $2, $3::text::uuid[], $4::text::uuid[], $5) as r`, [who.id, who.email, `{${order.join(",")}}`, `{${outs.join(",")}}`, kind])))[0]!.r; };
/** What this person has saved in each vote, best first, or null. */
export async function myVotes(who: Voter): Promise<Record<Kind, string[] | null>> {
  const rows = await asVoteDesk((sql) => sql<{ kind: Kind; r: string | null }>(SQL`select k as kind, array_to_string(app.my_shirt_vote($1, $2, k), ',') as r from unnest($3::text::text[]) k`, [who.id, who.email, `{${KINDS.join(",")}}`]));
  return forEachKind((k) => rows.find((x) => x.kind === k)?.r?.split(",") ?? null);
}

/** The designer's name and registration number are never sent to voters. n: the number of the design, 0 in a round of fights, where voters see no numbers. shape: the outline of the shirt in the designer's own picture. original: that picture, whole. */
export interface Shirt { id: string; kind: Kind; n: number; front: string; back: string | null; frontFit: Fit; backFit: Fit; shape?: Shape | null; original?: string | null }
/** What anyone may know about a vote before signing in. */
export interface Round { title: string; open: boolean; soon: boolean; opens: string | null; closes: string | null; ranked: boolean; announced: boolean; /** One design against another, instead of a top three. */ duel: boolean }
export interface Board { ready: boolean; siteKey: string | null; votes: Record<Kind, Round>; /** When each batch votes. Empty: all together. */ turns: Turn[] }
export async function board(): Promise<Board> {
  const ready = !missing().length;
  const [slots, polls] = await Promise.all([turns(), asPublic((sql) => sql<{ kind: Kind; title: string; is_open: boolean; opens_at: string | Date | null; closes_at: string | Date | null; ranked: boolean; show_results: boolean; duel: boolean }>(SQL`select kind, title, is_open, opens_at, closes_at, ranked, show_results, duel from public.shirt_polls where is_current`))]);
  const iso = (d: string | Date | null) => (d ? new Date(d).toISOString() : null), now = Date.now();
  return { ready, siteKey: env.turnstile()?.site ?? null, turns: slots, votes: forEachKind((k) => {
    const p = polls.find((x) => x.kind === k), opens = iso(p?.opens_at ?? null), closes = iso(p?.closes_at ?? null), over = !!closes && Date.parse(closes) <= now, early = !!opens && Date.parse(opens) > now;
    const open = !!p?.is_open && !over && !early && ready, announced = !!p?.show_results;
    return { title: p?.title ?? "", open, soon: !!p?.is_open && early, opens, closes, ranked: p?.ranked ?? true, announced, duel: lightLook({ duel: !!p?.duel, open, announced }, backend() === "aws") };
  }) };
}
let lately: { at: number; got: Promise<Board> } | null = null;
/** The board for the page itself, at most ten seconds old like the copy the network keeps, so a rush of visitors asks the database once. Null when it does not answer in time: the page then asks again by itself. */
export async function boardSoon(): Promise<Board | null> {
  if (!lately || Date.now() - lately.at > 10_000) { const mine = { at: Date.now(), got: board() }; lately = mine; mine.got.catch(() => { if (lately === mine) lately = null; }); }
  let t: ReturnType<typeof setTimeout> | undefined;
  try { return await Promise.race([lately.got, new Promise<null>((done) => { t = setTimeout(() => done(null), 1200); })]); } catch { return null; } finally { clearTimeout(t); }
}
/** A link that lets this voter's browser fetch a private picture for the next hour or two. */
const opened = (url: string) => { const s = env.authSecret(), name = /^\/media\/([a-z0-9-]+\.webp)$/.exec(url)?.[1]; return s && name ? `${url}?k=${passFor(s, name)}` : url; };
/** The designs of a vote, and its results once they are published. Only for someone who has signed in. */
export interface Rack { shirts: Shirt[]; results: { id: string; points: number; firsts: number }[] | null; /** False until voting starts and after it ends, unless the results are out: then only those who voted get the designs. */ shown: boolean }
let held: { until: number; racks: Promise<Record<Kind, Rack>> } | undefined;
export function racks(): Promise<Record<Kind, Rack>> {
  if (held && held.until > Date.now()) return held.racks; // the same for every voter, so a rush asks the database once every few seconds
  const now = board().then(({ votes }) => asVoteDesk(async (sql) => {
    const all = {} as Record<Kind, Rack>;
    for (const k of KINDS) {
      const shirts = (await sql<Shirt>(SQL`select id, $1::text as kind, n, front, back, front_fit as "frontFit", back_fit as "backFit", shape, original from app.shirt_rack($1)`, [k])).map(withShape), results = await sql<{ id: string; points: number; firsts: number }>(SQL`select design_id as id, points, firsts from app.shirt_results($1)`, [k]);
      for (const s of shirts) { s.front = opened(s.front); s.back = s.back && opened(s.back); s.original = votes[k].duel ? null : s.original && opened(s.original); if (votes[k].duel) s.n = 0; }
      all[k] = { shirts, results: results.length ? results : null, shown: votes[k].open || votes[k].announced };
    }
    return all;
  }));
  held = { until: Date.now() + 5000, racks: now }; now.catch(() => { held = undefined; });
  return now;
}
/** The same designs, in the order this voter meets them in a round of fights. */
export const inOrder = (who: Voter, kind: Kind, shirts: Shirt[]) => { const at = new Map(shirts.map((s) => [s.id, s])); return orderFor(signingSecret(), who.id, kind, [...at.keys()]).map((id) => at.get(id)!); };
