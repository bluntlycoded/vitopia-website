import "server-only";
import { headers } from "next/headers";
import { z } from "zod";
import { asPublic } from "@/lib/database/client";
import { backend } from "@/lib/env";
import { closeGoogleSession } from "./google-session";
import { clientIp, rateLimit } from "./rate-limit";
import { recordSignIn } from "./sign-in-log";

/** Password sign-in for organisers, shared by the dashboard and the portal. Returns what went wrong, or null. */
export async function organiserSignIn(form: FormData, door: "dashboard" | "sports"): Promise<string | null> {
  const p = z.object({ email: z.string().trim().min(3).max(200), password: z.string().min(1).max(200) }).safeParse(Object.fromEntries(form));
  if (!p.success) return "Enter your email or username, and your password.";
  const ip = clientIp(await headers());
  if (!rateLimit(`login:${ip}`, 30, 10 * 60_000) || !rateLimit(`login:${p.data.email.toLowerCase()}`, 8, 10 * 60_000)) {
    if (rateLimit(`login-note:${ip}`, 1, 10 * 60_000)) await recordSignIn(door, "password", p.data.email, "blocked"); // once is enough
    return "Too many attempts. Wait ten minutes, then try again.";
  }
  const typed = p.data.email, { password } = p.data;
  // An unknown username still goes through a normal failed sign-in, so the answer looks the same either way.
  const email = typed.includes("@") ? typed : (await asPublic((sql) => sql<{ email: string | null }>("select app.sign_in_email($1) as email", [typed])))[0]?.email ?? "nobody@invalid.example";
  let ok: boolean;
  if (backend() === "local") ok = await (await import("./local")).localSignIn(email, password);
  else { const { supabaseServer } = await import("./supabase"); ok = !(await (await supabaseServer()).auth.signInWithPassword({ email, password })).error; }
  await recordSignIn(door, "password", typed, ok ? "in" : "wrong");
  if (ok) await closeGoogleSession(); // the account just signed in to is the one in use
  return ok ? null : "Those details do not match.";
}
export async function endSession(): Promise<void> {
  await closeGoogleSession();
  if (backend() === "local") await (await import("./local")).localSignOut();
  else { const { supabaseServer } = await import("./supabase"); await (await supabaseServer()).auth.signOut(); }
}
