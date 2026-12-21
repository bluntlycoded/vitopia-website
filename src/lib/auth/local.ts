import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { asLocalSystem } from "@/lib/database/client";
import { env } from "@/lib/env";
import { hashPassword, verifyPassword } from "./password";

const COOKIE = "vitopia_local_session";
const HOURS = 8;
const digest = (t: string) => createHmac("sha256", env.localSecret()).update(t).digest("hex");
const DUMMY = "00000000000000000000000000000000:" + "0".repeat(128);

export async function localUserId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [s] = await asLocalSystem((sql) => sql<{ user_id: string }>("select user_id from auth.local_sessions where token_hash = $1 and expires_at > now()", [digest(token)]));
  return s?.user_id ?? null;
}
export async function localSignIn(email: string, password: string): Promise<boolean> {
  const [u] = await asLocalSystem((sql) => sql<{ id: string; encrypted_password: string }>("select id, encrypted_password from auth.users where email = $1", [email.toLowerCase()]));
  const ok = await verifyPassword(password, u?.encrypted_password ?? DUMMY); // same work either way
  if (!u || !ok) return false;
  const token = randomBytes(32).toString("base64url");
  await asLocalSystem(async (sql) => {
    await sql("delete from auth.local_sessions where expires_at < now()");
    await sql("insert into auth.local_sessions(user_id, token_hash, expires_at) values ($1,$2, now() + make_interval(hours => $3))", [u.id, digest(token), HOURS]);
    await sql("update auth.users set last_sign_in_at = now() where id = $1", [u.id]);
  });
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: env.siteUrl().startsWith("https"), path: "/", maxAge: HOURS * 3600 });
  return true;
}
export async function localSignOut(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await asLocalSystem((sql) => sql("delete from auth.local_sessions where token_hash = $1", [digest(token)]));
  jar.delete(COOKIE);
}
export async function localSetPassword(userId: string, password: string): Promise<void> {
  const hash = await hashPassword(password);
  await asLocalSystem((sql) => sql("update auth.users set encrypted_password = $1 where id = $2", [hash, userId]));
}
/** Returns a one-time password for the Super Admin to pass on, since the local backend sends no email. */
export async function localInvite(email: string, name: string): Promise<string> {
  const password = randomBytes(9).toString("base64url");
  const hash = await hashPassword(password);
  await asLocalSystem((sql) => sql("insert into auth.users(email, encrypted_password, raw_user_meta_data) values ($1,$2,$3::text::jsonb)", [email.toLowerCase(), hash, JSON.stringify({ display_name: name })]));
  return password;
}
