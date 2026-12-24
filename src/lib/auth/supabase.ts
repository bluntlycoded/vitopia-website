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
export async function supabaseUserId(): Promise<string | null> {
  const { data } = await (await supabaseServer()).auth.getUser(); // verified with the Auth server, not just decoded
  return data.user?.id ?? null;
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
/** Creates the account with a first password for the Super Admin to pass on. Uses the secret key, so it must only ever be called after authorise("users"). */
export async function supabaseInvite(email: string, name: string): Promise<string> {
  const secret = env.supabaseSecret();
  if (!secret) throw refuse("Accounts cannot be added yet: SUPABASE_SECRET_KEY is not set on the server.");
  const admin = createClient(env.supabaseUrl(), secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const password = randomBytes(12).toString("base64url");
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { display_name: name } });
  if (error) throw refuse(error.code === "email_exists" ? "That email address already has an account. If it is in the list below, change its role there." : error.message);
  return password;
}
