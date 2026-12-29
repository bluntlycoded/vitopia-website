import "server-only";
import { randomBytes } from "node:crypto";
import { asGoogleDesk, asLocalSystem } from "@/lib/database/client";
import { backend, env } from "@/lib/env";
import { eventIp, securityEvent } from "@/lib/security-log";
import { DOWN, guard } from "./rate-limit";
import { clearStep, digest, setStep, stepHash } from "./step-cookie";
import { checkCode, hashRecovery, lock, newSecret, open, recoveryCodes } from "./totp";
import { SQL } from "@/lib/database/query";

/* The second step of signing in, for everyone who can change the website: a code from an authenticator app. */
export type Passed = { ok: true; codes?: string[]; left?: number } | { ok: false; message: string };
const master = () => { const s = env.authSecret(); if (!s) throw Object.assign(new Error("AUTH_SECRET is not set on the server (32 characters or more), so the second step cannot work."), { code: "22023" }); return s; };

export interface Setup { secret: string; uri: string }
/**
 * What to scan, for someone who has the setup code a Super Admin gave them. A password alone, stolen perhaps, cannot register a phone.
 * Each time makes a new secret, and only the browser that typed the code ever sees it.
 */
export async function openSetup(user: { id: string; email: string }, code: string): Promise<{ ok: true; setup: Setup } | { ok: false; message: string }> {
  const key = master(), may = await guard([`setup:${user.id}`, 8, 600]);
  if (may !== "ok") return { ok: false, message: may === "down" ? DOWN : TOO_MANY };
  const secret = newSecret(), [r] = await asGoogleDesk((sql) => sql<{ ok: boolean }>(SQL`select app.mfa_open($1, $2, $3) as ok`, [user.id, code.slice(0, 40), lock(key, user.id, secret)]));
  if (!r?.ok) { securityEvent("setup_code_wrong", { who: user.email, ip: await eventIp() }); return { ok: false, message: "That setup code is not right, or it has run out. Ask a Super Admin for a new one." }; }
  const issuer = backend() === "local" ? "VITopia (this computer)" : "VITopia";
  return { ok: true, setup: { secret, uri: `otpauth://totp/${encodeURIComponent(`${issuer}:${user.email}`)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}` } };
}
/** The sample accounts on this computer have nobody to ask, so their page shows the code. Never anywhere else: asLocalSystem refuses. */
export async function localSetupCode(user: { id: string; email: string }): Promise<string | null> {
  if (backend() !== "local" || !(await import("@/lib/database/local")).LOCAL_ACCOUNTS.some(([email]) => email === user.email)) return null;
  return (await asLocalSystem((sql) => sql<{ c: string | null }>(SQL`select app.make_setup_code($1) as c`, [user.id])))[0]?.c ?? null;
}
const TOO_MANY = "Too many tries. Wait ten minutes, then try again.";
/** Checks a code from the app, or a recovery code, and marks this browser as past the second step for 12 hours. setup: the setup code again, for the first time. */
export async function passStep(user: { id: string; email: string }, typed: string, setup = ""): Promise<Passed> {
  const key = master(), text = typed.replace(/\s/g, "");
  const may = await guard([`step:${user.id}`, 8, 600]);
  if (may === "down") return { ok: false, message: DOWN };
  if (may === "over") { securityEvent("sign_in_blocked", { who: user.email, ip: await eventIp(), detail: "second step" }); return { ok: false, message: TOO_MANY }; }
  const token = randomBytes(32).toString("base64url"), old = await stepHash();
  const [f] = await asGoogleDesk((sql) => sql<{ secret: string; confirmed: boolean }>(SQL`select secret, confirmed from app.mfa_secret($1)`, [user.id]));
  const no = async (): Promise<Passed> => { securityEvent("second_step_failed", { who: user.email, ip: await eventIp() }); return { ok: false, message: "That code is not right. Codes change every 30 seconds and work once, so use the next one." }; };
  if (!f) return no();
  if (/^\d{6}$/.test(text)) {
    const step = checkCode(open(key, user.id, f.secret), text), codes = f.confirmed ? null : recoveryCodes();
    if (step === null) return no();
    const [r] = await asGoogleDesk((sql) => codes ? sql<{ ok: boolean }>(SQL`select app.mfa_enrol($1,$2,$3,$4,$5::text::text[]) as ok`, [user.id, setup.slice(0, 40), step, digest(token), `{${codes.map((c) => hashRecovery(key, user.id, c)).join()}}`])
      : sql<{ ok: boolean }>(SQL`select app.mfa_pass($1,$2,$3,'{}') as ok`, [user.id, step, digest(token)]));
    if (!r?.ok) return no();
    if (codes) securityEvent("second_step_set_up", { who: user.email });
    await keep(token, old);
    return { ok: true, ...(codes && { codes }) };
  }
  const [r] = await asGoogleDesk((sql) => sql<{ left: number | null }>(SQL`select app.mfa_recover($1,$2,$3) as left`, [user.id, hashRecovery(key, user.id, text), digest(token)]));
  if (r?.left === null || r?.left === undefined) return no();
  securityEvent("recovery_code_used", { who: user.email, ip: await eventIp(), detail: `${r.left} left` });
  await keep(token, old);
  return { ok: true, left: r.left };
}
async function keep(token: string, old: string | null) { if (old) await asGoogleDesk((sql) => sql(SQL`select app.mfa_end($1)`, [old])); await setStep(token); }
export async function endStep(): Promise<void> {
  const h = await stepHash(); if (!h) return;
  await asGoogleDesk((sql) => sql(SQL`select app.mfa_end($1)`, [h])); await clearStep();
}
