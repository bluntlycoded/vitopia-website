import "server-only";
import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";
import { cookies } from "next/headers";
import { asAccountDesk, asUser } from "@/lib/database/client";
import { SQL } from "@/lib/database/query";
import { env } from "@/lib/env";
import { hashPassword, NOBODY, verifyPassword } from "./password";

/*
 * Accounts on AWS: they live in our own database (supabase/aws/90_accounts.sql) instead of Supabase Auth. The browser holds a random token and the
 * database only its hash. Signing in runs as "account_desk"; what only a Super Admin may do runs as that person, and the database checks it.
 */
const secure = () => env.siteUrl().startsWith("https:"), COOKIE = () => (secure() ? "__Host-vitopia-session" : "vitopia-session"), DAYS = 7;
const digest = (t: string) => createHash("sha256").update(t).digest("hex");
const options = () => ({ httpOnly: true, secure: secure(), sameSite: "lax", path: "/" }) as const; // a __Host- cookie is only cleared with the same settings
const token = async () => { const t = (await cookies()).get(COOKIE())?.value; return t && t.length <= 100 ? t : null; };
/** A code has only a million values, so its hash needs a key that is not in the database. */
const codeHash = (email: string, code: string) => { const k = env.authSecret(); if (!k) throw new Error("AUTH_SECRET is not set on the server (32 characters or more)."); return createHmac("sha256", k).update(`code:${email}:${code}`).digest("hex"); };

export async function awsSession(): Promise<{ id: string; since: number } | null> {
  const t = await token(); if (!t) return null;
  const [s] = await asAccountDesk((sql) => sql<{ id: string; since: string }>(SQL`select id, since from app.account_session($1)`, [digest(t)]));
  return s ? { id: s.id, since: Date.parse(s.since) } : null;
}
async function openSession(userId: string): Promise<void> {
  const old = await token(), t = randomBytes(32).toString("base64url");
  await asAccountDesk(async (sql) => { if (old) await sql(SQL`select app.account_close($1)`, [digest(old)]); await sql(SQL`select app.account_open($1, $2)`, [userId, digest(t)]); });
  (await cookies()).set(COOKIE(), t, { ...options(), maxAge: DAYS * 86_400 });
}
async function check(email: string, password: string): Promise<string | null> {
  const [u] = await asAccountDesk((sql) => sql<{ id: string; hash: string | null }>(SQL`select id, hash from app.account_password($1)`, [email]));
  return (await verifyPassword(password, u?.hash ?? NOBODY)) ? u!.id : null; // same work either way
}
export async function awsSignIn(email: string, password: string): Promise<boolean> {
  const id = await check(email, password); if (id) await openSession(id);
  return !!id;
}
export const awsPasswordIs = async (email: string, password: string): Promise<boolean> => !!(await check(email, password));
export async function awsSignOut(): Promise<void> {
  const t = await token(); if (!t) return;
  await asAccountDesk((sql) => sql(SQL`select app.account_close($1)`, [digest(t)]));
  (await cookies()).set(COOKIE(), "", { ...options(), maxAge: 0 });
}
/** Their own new password. Every other browser is signed out. */
export async function awsSetPassword(userId: string, password: string): Promise<void> {
  const hash = await hashPassword(password), t = await token();
  await asAccountDesk((sql) => sql(SQL`select app.account_set_password($1, $2)`, [hash, t && digest(t)]), userId);
}

/** Emails a one-time code to a sports player. False when it could not be sent. */
export async function awsSendCode(email: string): Promise<boolean> {
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  const [r] = await asAccountDesk((sql) => sql<{ ok: boolean }>(SQL`select app.account_code($1, $2) as ok`, [email, codeHash(email, code)]));
  if (!r?.ok) return true; // someone with a role signs in with their password. Nobody learns from the answer who that is
  try { await (await import("@/lib/mail")).sendMail(email, `${code} is your VITopia sign-in code`, `Your VITopia sports sign-in code is ${code}\n\nIt works once, for ten minutes. If you did not ask for it, ignore this email.`); return true; }
  catch (e) { console.error("Sign-in code not sent:", e instanceof Error ? e.name : "failed"); return false; }
}
export async function awsVerifyCode(email: string, code: string): Promise<boolean> {
  const [r] = await asAccountDesk((sql) => sql<{ id: string | null }>(SQL`select app.account_use_code($1, $2) as id`, [email, codeHash(email, code)]));
  if (!r?.id) return false;
  await openSession(r.id);
  return true;
}
export async function awsAddPlayer(email: string): Promise<void> { await asAccountDesk((sql) => sql(SQL`select app.account_add_player($1)`, [email])); }

/* What only a Super Admin may do. "actor" is the person asking. */
const firstPassword = () => randomBytes(12).toString("base64url");
export async function awsInvite(actor: string, email: string, name: string): Promise<string> {
  const password = firstPassword(), hash = await hashPassword(password);
  await asUser(actor, (sql) => sql(SQL`select app.account_invite($1, $2, $3)`, [email, name, hash]));
  return password;
}
export async function awsFirstPassword(actor: string, userId: string, email: string): Promise<string> {
  const password = firstPassword(), hash = await hashPassword(password);
  await asUser(actor, (sql) => sql(SQL`select app.account_first_password($1, $2, $3)`, [userId, email, hash]));
  return password;
}
export async function awsDelete(actor: string, userId: string, email: string): Promise<void> { await asUser(actor, (sql) => sql(SQL`select app.account_delete($1, $2)`, [userId, email])); }
