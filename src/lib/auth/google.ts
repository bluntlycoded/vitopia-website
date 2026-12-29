import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { asPublic } from "@/lib/database/client";
import { backend, env } from "@/lib/env";
import { portalUrl } from "@/lib/portal";
import { voteUrl } from "@/lib/vote/address";
import { hostCookie, openSession as openVoter, signingSecret } from "@/lib/vote/server";
import { readGoogle, seal, unseal, type Refusal, type Voter } from "@/lib/vote/token";
import { isCampusEmail } from "./campus-email";
import { openGoogleSession } from "./google-session";
import { CAMPUS, clientIp, guard, limit, limitBulk } from "./rate-limit";
import { endStep } from "./second-step";
import { recordSignIn } from "./sign-in-log";
import { SQL } from "@/lib/database/query";

/*
 * One Google sign-in for everything: the T-shirt vote, the dashboard, and the sports portal for coordinators and players.
 * Google signs its answer and posts it straight back here, so there is no extra call per person, no Google secret to keep,
 * and no sign-in limit of Supabase's in the way.
 */
export type Door = "vote" | "desk" | "staff" | "player";
type No = Refusal | "unknown";
const site = (path: string) => env.siteUrl().replace(/\/$/, "") + path;
const DOORS: Record<Door, { yes: () => string; no: (why: No) => string }> = {
  vote: { yes: () => `${voteUrl()}?in`, no: (why) => `${voteUrl()}?no=${why}` },
  desk: { yes: () => site("/vitapadmins"), no: (why) => site(`/vitapadmins/login?error=${why}`) },
  staff: { yes: () => `${portalUrl()}/staff`, no: (why) => `${portalUrl()}/staff/login?error=${why}` },
  player: { yes: () => `${portalUrl()}/me`, no: (why) => `${portalUrl()}/me?error=${why}` },
};
const home = (door: Door) => (door === "vote" ? voteUrl() : door === "desk" ? env.siteUrl() : portalUrl());
const origin = (u: string | null) => (u ? new URL(u).origin : null);
/** The one address Google may send people back to: the vote's, for as long as the vote is on the main website's address. */
const backAddress = (door: Door) => (door === "vote" || origin(voteUrl()) === origin(env.siteUrl()) ? `${voteUrl()}/google/back` : site("/auth/google/done"));

/** Whether to show the button. A part of the site on another address than Google's answer comes to cannot use it. */
export function googleReady(door: Door): boolean {
  return !!env.voteGoogleId() && !!home(door) && origin(home(door)) === origin(backAddress(door)) && (backend() === "local" || (!!env.voteSecret() && (backend() === "aws" || !!env.supabaseSecret())));
}
/** Without a key to sign with, no sign-in can start or finish: people are told so instead of meeting an error page. */
const canSign = () => backend() === "local" || !!env.voteSecret();
const digest = (s: string) => createHash("sha256").update(s).digest("base64url");
const go = (to: string) => new Response(null, { status: 303, headers: { Location: to, "Cache-Control": "no-store" } });
const NOTE = { httpOnly: true, secure: true, sameSite: "none", path: "/" } as const; // Google comes back with a cross-site POST, which only carries SameSite=None cookies

/** The "Continue with Google" link: off to Google's own page, where the person picks their account. */
export async function googleStart(door: Door): Promise<Response> {
  if (!env.voteGoogleId() || !home(door) || !canSign() || (door !== "vote" && !googleReady(door))) return go(door === "vote" ? `${voteUrl()}?no=setup` : DOORS[door].no("google"));
  const nonce = randomBytes(32).toString("base64url");
  (await cookies()).set(hostCookie("google-nonce"), seal(signingSecret(), "nonce", [nonce, door], 900), { ...NOTE, maxAge: 900 });
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.search = new URLSearchParams({ client_id: env.voteGoogleId()!, redirect_uri: backAddress(door), response_type: "id_token", response_mode: "form_post", scope: "openid email", nonce: digest(nonce), prompt: "select_account", ...(door === "player" ? {} : { hd: "*" }) }).toString();
  return go(u.toString());
}
/** Where Google posts its signed answer. Nothing is believed until every check in readGoogle passes. */
export async function googleAnswer(req: Request, lost: string): Promise<Response> {
  if (!canSign()) return go(lost);
  const jar = await cookies(), asked = unseal<[string, Door]>(signingSecret(), "nonce", jar.get(hostCookie("google-nonce"))?.value);
  jar.set(hostCookie("google-nonce"), "", { ...NOTE, maxAge: 0 }); // one try each
  const ip = clientIp(req.headers); // voters are counted apart, so that a rush of them cannot keep the staff out
  if (!(await (asked?.[1] === "vote" ? limitBulk(`google-vote:${ip}`, CAMPUS, 600) : limit(`google:${ip}`, 3000, 600)))) return go(lost);
  if (!asked || (await guard([`google-answer:${asked[0]}`, 1, 3600])) !== "ok") return go(lost); // whoever this is did not come from one of our buttons, so they learn nothing about where those are
  const [nonce, door] = asked;
  let no: No | null = "google", refused = "";
  if (Number(req.headers.get("content-length") ?? 0) < 20_000) try {
    const jwt = (await req.formData()).get("id_token"), client = env.voteGoogleId();
    if (typeof jwt === "string" && client) { const who = await readGoogle(jwt, { client, nonce: digest(nonce), key: googleKey, anyone: door === "player", refused: (email) => { refused = email; } }); if (refused && DESKS[door]) await recordSignIn(DESKS[door], "google", refused, "refused"); no = typeof who === "string" ? who : await enter(door, who); }
  } catch (e) { console.error("Google sign-in:", e instanceof Error ? e.message : "failed"); no = "google"; }
  return go(no ? DOORS[door].no(no) : DOORS[door].yes());
}
/** Lets a person in whom Google has vouched for. Roles come only from the database, never from Google. */
export async function enter(door: Door, who: Voter): Promise<No | null> {
  if (door === "vote") { await openVoter(who); return null; }
  const no = await letIn(door, who), desk = DESKS[door];
  if (desk) await recordSignIn(desk, "google", who.email, no ? "refused" : "in");
  return no;
}
/** The doors whose visits are logged. Voters and players are not staff. */
const DESKS: Partial<Record<Door, "dashboard" | "sports">> = { desk: "dashboard", staff: "sports" };
async function letIn(door: Exclude<Door, "vote">, who: Voter): Promise<No | null> {
  const campus = isCampusEmail(who.email), staff = door !== "player";
  if (staff && !campus) return "domain";
  let r = await openGoogleSession(who.email, staff, campus);
  if (r === "new") { // a player's first visit
    const [may] = await asPublic((sql) => sql<{ ok: boolean }>(SQL`select app.may_register($1) as ok`, [who.email]));
    if (!may?.ok) return "unknown";
    if (backend() === "local") await (await import("./local")).localAddPlayer(who.email);
    else if (backend() === "aws") await (await import("./aws")).awsAddPlayer(who.email);
    else await (await import("./supabase")).supabaseAddPlayer(who.email);
    r = await openGoogleSession(who.email, staff, campus);
  }
  if (r === "ok" && staff) await endStep(); // whoever used this browser before passed their own second step, not this person's
  return r === "ok" ? null : r === "domain" ? "domain" : "unknown";
}

let certs: { at: number; until: number; keys: (JsonWebKey & { kid?: string })[] } | undefined, asking: Promise<void> | undefined;
async function googleKey(kid: string) {
  const find = () => certs?.keys.find((k) => k.kid === kid);
  const fresh = certs && certs.until > Date.now();
  if (fresh && (find() || Date.now() - certs!.at < 60_000)) return find(); // made-up key names cannot make us ask Google again and again
  asking ??= (async () => {
    const r = await fetch("https://www.googleapis.com/oauth2/v3/certs", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error(`Google keys: ${r.status}`);
    const age = Number(/max-age=(\d+)/.exec(r.headers.get("cache-control") ?? "")?.[1] ?? 300);
    certs = { at: Date.now(), until: Date.now() + Math.min(age, 21_600) * 1000, keys: ((await r.json()) as { keys: JsonWebKey[] }).keys };
  })().finally(() => { asking = undefined; });
  await asking;
  return find();
}
