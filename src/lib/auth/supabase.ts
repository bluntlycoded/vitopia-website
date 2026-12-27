import "server-only";
import { randomBytes } from "node:crypto";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

export async function supabaseServer() {
  const jar = await cookies();
  return createServerClient(env.supabaseUrl(), env.supabaseKey(), {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try { list.forEach(({ name, value, options }) => jar.set(name, value, options)); }
        catch { /* Server Components cannot set cookies; src/proxy.ts refreshes the session instead. */ }
      },
    },
  });
}
/** Who is signed in, and when they last proved it. Verified with the Auth server, not just decoded. */
export async function supabaseSession(): Promise<{ id: string; since: number } | null> {
  const { auth } = await supabaseServer(), { data } = await auth.getUser();
  if (!data.user) return null;
  let since = Date.parse(data.user.last_sign_in_at ?? "") || 0;
  // the token just verified also says when this browser signed in, which another sign-in elsewhere does not move
  try { const t = (await auth.getSession()).data.session!.access_token, { amr } = JSON.parse(Buffer.from(t.split(".")[1]!, "base64url").toString()) as { amr?: { timestamp?: number }[] }; since = Math.max(...amr!.map((a) => a.timestamp ?? 0)) * 1000 || since; } catch { /* the account's own time stands */ }
  return { id: data.user.id, since };
}
/** Checks a password without touching the browser's own session. */
export async function supabasePasswordIs(email: string, password: string): Promise<boolean> {
  const { auth } = createClient(env.supabaseUrl(), env.supabaseKey(), { auth: { persistSession: false, autoRefreshToken: false } });
  const ok = !(await auth.signInWithPassword({ email, password })).error;
  if (ok) await auth.signOut({ scope: "local" });
  return ok;
}
/** Emails a one-time code. The project's email template must contain {{ .Token }}. */
export async function supabaseSendCode(email: string): Promise<boolean> {
  const { error } = await (await supabaseServer()).auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
  if (error) console.error("Sign-in code not sent:", error.message);
  return !error;
}
export async function supabaseVerifyCode(email: string, token: string): Promise<boolean> {
  return !(await (await supabaseServer()).auth.verifyOtp({ email, token, type: "email" })).error;
}
/** The dashboard shows errors with this code as they are written. */
const refuse = (message: string) => Object.assign(new Error(message), { code: "22023" });
/** For code that has already checked who is asking. The secret key never leaves the server. */
export function supabaseAdmin() {
  const secret = env.supabaseSecret();
  if (!secret) throw refuse("This cannot be done yet: SUPABASE_SECRET_KEY is not set on the server.");
  return createClient(env.supabaseUrl(), secret, { auth: { persistSession: false, autoRefreshToken: false } });
}
/** A sports player signing in with Google for the first time. No password and no role. */
export async function supabaseAddPlayer(email: string): Promise<void> {
  const { error } = await supabaseAdmin().auth.admin.createUser({ email, email_confirm: true });
  if (error && error.code !== "email_exists") throw new Error(error.message);
}
/** A new first password for someone who already signs in as a player. It also replaces any password set on that account before, whoever set it. */
export async function supabaseFirstPassword(userId: string, email: string): Promise<string> {
  const { auth } = supabaseAdmin(), { data } = await auth.admin.getUserById(userId);
  if (data.user?.email?.toLowerCase() !== email.toLowerCase()) throw refuse("That account could not be checked. Try again.");
  const password = randomBytes(12).toString("base64url"), { error } = await auth.admin.updateUserById(userId, { password, email_confirm: true });
  if (error) throw refuse(error.message);
  return password;
}
/** Deletes an account for good. Uses the secret key, so it must only ever be called after authorise("users"). */
export async function supabaseDelete(userId: string, email: string): Promise<void> {
  const { auth } = supabaseAdmin(), { data } = await auth.admin.getUserById(userId);
  if (data.user?.email?.toLowerCase() !== email.toLowerCase()) throw refuse("That account could not be checked. Try again.");
  const { error } = await auth.admin.deleteUser(userId); if (error) throw refuse(error.message);
}
/** Creates the account with a first password for the Super Admin to pass on. Uses the secret key, so it must only ever be called after authorise("users"). */
export async function supabaseInvite(email: string, name: string): Promise<string> {
  const admin = supabaseAdmin();
  const password = randomBytes(12).toString("base64url");
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: name } });
  if (error) throw refuse(error.code === "email_exists" ? "That email address already has an account. If it is in the list below, change its role there." : error.message);
  return password;
}
