import "server-only";
import { createHmac, randomBytes, randomInt } from "node:crypto";
import { cookies } from "next/headers";
import { asLocalSystem } from "@/lib/database/client";
import { env } from "@/lib/env";
import { hashPassword, verifyPassword } from "./password";
import { SQL } from "@/lib/database/query";

const COOKIE = "vitopia_local_session";
const HOURS = 8;
const digest = (t: string) => createHmac("sha256", env.localSecret()).update(t).digest("hex");
const DUMMY = "00000000000000000000000000000000:" + "0".repeat(128);

export async function localUserId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [s] = await asLocalSystem((sql) => sql<{ user_id: string }>(SQL`select user_id from auth.local_sessions where token_hash = $1 and expires_at > now()`, [digest(token)]));
  return s?.user_id ?? null;
}
export async function localSignIn(email: string, password: string): Promise<boolean> {
  const [u] = await asLocalSystem((sql) => sql<{ id: string; encrypted_password: string }>(SQL`select id, encrypted_password from auth.users where email = $1`, [email.toLowerCase()]));
  const ok = await verifyPassword(password, u?.encrypted_password ?? DUMMY); // same work either way
  if (!u || !ok) return false;
  await openSession(u.id);
  return true;
}
export async function localPasswordIs(userId: string, password: string): Promise<boolean> {
  const [u] = await asLocalSystem((sql) => sql<{ encrypted_password: string | null }>(SQL`select encrypted_password from auth.users where id = $1`, [userId]));
  return verifyPassword(password, u?.encrypted_password ?? DUMMY);
}
async function openSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  await asLocalSystem(async (sql) => {
    await sql(SQL`delete from auth.local_sessions where expires_at < now()`);
    await sql(SQL`insert into auth.local_sessions(user_id, token_hash, expires_at) values ($1,$2, now() + make_interval(hours => $3))`, [userId, digest(token), HOURS]);
    await sql(SQL`update auth.users set last_sign_in_at = now() where id = $1`, [userId]);
  });
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: env.siteUrl().startsWith("https"), path: "/", maxAge: HOURS * 3600 });
}
/** Sports sign-in on this computer. No email is sent, so the caller shows the code on screen. Organisers keep using their password: null means no code. */
export async function localSendCode(email: string): Promise<string | null> {
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  return asLocalSystem(async (sql) => {
    const [p] = await sql<{ role_id: string | null }>(SQL`select role_id from public.profiles where lower(email) = $1`, [email]);
    if (p?.role_id) return null;
    await sql(SQL`insert into auth.local_codes(email, code_hash, expires_at, tries) values ($1,$2, now() + interval '10 minutes', 0) on conflict (email) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, tries = 0`, [email, digest(code)]);
    return code;
  });
}
export async function localVerifyCode(email: string, code: string): Promise<boolean> {
  const id = await asLocalSystem(async (sql) => {
    const [c] = await sql<{ code_hash: string }>(SQL`update auth.local_codes set tries = tries + 1 where email = $1 and expires_at > now() and tries < 5 returning code_hash`, [email]);
    if (!c || c.code_hash !== digest(code)) return null;
    await sql(SQL`delete from auth.local_codes where email = $1`, [email]);
    const [u] = await sql<{ id: string }>(SQL`insert into auth.users(email) values ($1) on conflict (email) do update set email = excluded.email returning id`, [email]);
    return u!.id;
  });
  if (!id) return false;
  await openSession(id);
  return true;
}
/** A sports player signing in with Google for the first time. */
export async function localAddPlayer(email: string): Promise<void> { await asLocalSystem((sql) => sql(SQL`insert into auth.users(email) values ($1) on conflict (email) do nothing`, [email])); }
export async function localSignOut(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await asLocalSystem((sql) => sql(SQL`delete from auth.local_sessions where token_hash = $1`, [digest(token)]));
  jar.delete(COOKIE);
}
export async function localSetPassword(userId: string, password: string): Promise<void> {
  const hash = await hashPassword(password);
  const mine = (await cookies()).get(COOKIE)?.value;
  await asLocalSystem(async (sql) => {
    await sql(SQL`update auth.users set encrypted_password = $1 where id = $2`, [hash, userId]);
    await sql(SQL`delete from auth.local_sessions where user_id = $1 and token_hash <> $2`, [userId, mine ? digest(mine) : ""]); // every other browser is signed out
  });
}
/** The same for someone who already signs in as a player. */
export async function localFirstPassword(userId: string): Promise<string> { const password = randomBytes(9).toString("base64url"); await localSetPassword(userId, password); return password; }
/** Returns a one-time password for the Super Admin to pass on, as the live site does. */
export async function localInvite(email: string, name: string): Promise<string> {
  const password = randomBytes(9).toString("base64url");
  const hash = await hashPassword(password);
  await asLocalSystem((sql) => sql(SQL`insert into auth.users(email, encrypted_password, raw_user_meta_data) values ($1,$2,$3::text::jsonb)`, [email.toLowerCase(), hash, JSON.stringify({ display_name: name })]));
  return password;
}
/** Deletes an account for good, as the live site does. */
export async function localDelete(userId: string): Promise<void> { await asLocalSystem((sql) => sql(SQL`delete from auth.users where id = $1`, [userId])); }
