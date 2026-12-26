import "server-only";
import { randomBytes } from "node:crypto";
import { asGoogleDesk } from "@/lib/database/client";
import { backend, env } from "@/lib/env";
import { eventIp, securityEvent } from "@/lib/security-log";
import { limit } from "./rate-limit";
import { clearStep, digest, setStep, stepHash } from "./step-cookie";
import { checkCode, hashRecovery, lock, newSecret, open, recoveryCodes } from "./totp";

/* The second step of signing in, for everyone who can change the website: a code from an authenticator app. */
export type Passed = { ok: true; codes?: string[]; left?: number } | { ok: false; message: string };
const master = () => { const s = env.authSecret(); if (!s) throw Object.assign(new Error("AUTH_SECRET is not set on the server (32 characters or more), so the second step cannot work."), { code: "22023" }); return s; };

/** What to scan. The same secret again when the page is reloaded; null once it has been set up. */
export async function beginStep(user: { id: string; email: string }): Promise<{ secret: string; uri: string } | null> {
  const key = master(), [r] = await asGoogleDesk((sql) => sql<{ s: string | null }>("select app.mfa_begin($1, $2) as s", [user.id, lock(key, user.id, newSecret())]));
  if (!r?.s) return null;
  const secret = open(key, user.id, r.s), issuer = backend() === "local" ? "VITopia (this computer)" : "VITopia";
  return { secret, uri: `otpauth://totp/${encodeURIComponent(`${issuer}:${user.email}`)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}` };
}
/** Checks a code from the app, or a recovery code, and marks this browser as past the second step for 12 hours. */
export async function passStep(user: { id: string; email: string }, typed: string): Promise<Passed> {
  const key = master(), text = typed.replace(/\s/g, "");
  if (!(await limit(`step:${user.id}`, 8, 600))) { securityEvent("sign_in_blocked", { who: user.email, ip: await eventIp(), detail: "second step" }); return { ok: false, message: "Too many tries. Wait ten minutes, then try again." }; }
  const token = randomBytes(32).toString("base64url"), old = await stepHash();
  const [f] = await asGoogleDesk((sql) => sql<{ secret: string; confirmed: boolean }>("select secret, confirmed from app.mfa_secret($1)", [user.id]));
  const no = async (): Promise<Passed> => { securityEvent("second_step_failed", { who: user.email, ip: await eventIp() }); return { ok: false, message: "That code is not right. Codes change every 30 seconds and work once, so use the next one." }; };
  if (!f) return no();
  if (/^\d{6}$/.test(text)) {
    const step = checkCode(open(key, user.id, f.secret), text), codes = f.confirmed ? null : recoveryCodes();
    if (step === null) return no();
    const [r] = await asGoogleDesk((sql) => sql<{ ok: boolean }>("select app.mfa_pass($1,$2,$3,$4::text::text[]) as ok", [user.id, step, digest(token), `{${(codes ?? []).map((c) => hashRecovery(key, user.id, c)).join()}}`]));
    if (!r?.ok) return no();
    if (codes) securityEvent("second_step_set_up", { who: user.email });
    await keep(token, old);
    return { ok: true, ...(codes && { codes }) };
  }
  const [r] = await asGoogleDesk((sql) => sql<{ left: number | null }>("select app.mfa_recover($1,$2,$3) as left", [user.id, hashRecovery(key, user.id, text), digest(token)]));
  if (r?.left === null || r?.left === undefined) return no();
  securityEvent("recovery_code_used", { who: user.email, ip: await eventIp(), detail: `${r.left} left` });
  await keep(token, old);
  return { ok: true, left: r.left };
}
async function keep(token: string, old: string | null) { if (old) await asGoogleDesk((sql) => sql("select app.mfa_end($1)", [old])); await setStep(token); }
export async function endStep(): Promise<void> {
  const h = await stepHash(); if (!h) return;
  await asGoogleDesk((sql) => sql("select app.mfa_end($1)", [h])); await clearStep();
}
