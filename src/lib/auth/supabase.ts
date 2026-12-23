import "server-only";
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
/** Uses the secret key, so it must only ever be called after authorise("users"). */
export async function supabaseInvite(email: string, name: string): Promise<void> {
  const secret = env.supabaseSecret();
  if (!secret) throw new Error("Set SUPABASE_SECRET_KEY on the server to invite people.");
  const admin = createClient(env.supabaseUrl(), secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await admin.auth.admin.inviteUserByEmail(email, { data: { display_name: name }, redirectTo: `${env.siteUrl()}/auth/confirm?next=/admin/password` });
  if (error) throw new Error(error.message);
}
