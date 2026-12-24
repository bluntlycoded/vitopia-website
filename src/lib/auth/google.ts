import "server-only";
import { backend, env } from "@/lib/env";
import { isCampusEmail } from "./campus-email";

let known: { at: number; on: boolean } | undefined;
/** Whether Google is switched on in Supabase (Authentication, Sign In / Providers). The button follows that switch, checked every few minutes. The local copy shows the button as a preview. */
export async function googleReady(): Promise<boolean> {
  if (backend() === "local") return true;
  if (known && Date.now() - known.at < 180_000) return known.on;
  try {
    const r = await fetch(`${env.supabaseUrl()}/auth/v1/settings`, { headers: { apikey: env.supabaseKey() }, cache: "no-store", signal: AbortSignal.timeout(3000) });
    known = { at: Date.now(), on: ((await r.json()) as { external?: { google?: boolean } }).external?.google === true };
  } catch { return known?.on ?? false; }
  return known.on;
}
/** Google's own page, where the person picks their account. */
export async function googleAddress(): Promise<string | null> {
  const { supabaseServer } = await import("./supabase");
  const { data, error } = await (await supabaseServer()).auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${env.siteUrl()}/auth/google/done`, queryParams: { prompt: "select_account" } } });
  if (error) console.error("Google sign-in:", error.message);
  return error ? null : data.url;
}
export type GoogleRefusal = "google" | "domain" | "unknown";
/** Finishes the sign-in. Anyone outside the campus domains, or without a role given by a Super Admin, is signed out again at once. */
export async function googleFinish(code: string): Promise<GoogleRefusal | null> {
  const { supabaseServer } = await import("./supabase");
  const { auth } = await supabaseServer();
  const { data, error } = await auth.exchangeCodeForSession(code);
  if (error || !data.user) { console.error("Google sign-in:", error?.message); return "google"; }
  const out = async (why: GoogleRefusal) => { await auth.signOut({ scope: "local" }); return why; };
  if (!isCampusEmail(data.user.email)) return out("domain");
  const { asUser } = await import("@/lib/database/client");
  const [p] = await asUser(data.user.id, (sql) => sql<{ ok: boolean }>("select (role_id is not null and is_active) as ok from public.profiles where id = $1", [data.user.id]));
  return p?.ok ? null : out("unknown");
}
