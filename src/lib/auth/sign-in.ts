import "server-only";
import { headers } from "next/headers";
import { z } from "zod";
import { asGoogleDesk } from "@/lib/database/client";
import { backend } from "@/lib/env";
import { closeGoogleSession } from "./google-session";
import { securityEvent } from "@/lib/security-log";
import { clientIp, DOWN, guard, limit, limitBulk } from "./rate-limit";
import { endStep } from "./second-step";
import { recordSignIn } from "./sign-in-log";
import { SQL } from "@/lib/database/query";

/** Password sign-in for organisers, shared by the dashboard and the portal. Returns what went wrong, or null. */
export async function organiserSignIn(form: FormData, door: "dashboard" | "sports"): Promise<string | null> {
  const p = z.object({ email: z.string().trim().min(3).max(200), password: z.string().min(1).max(200) }).safeParse(Object.fromEntries(form));
  if (!p.success) return "Enter your email or username, and your password.";
  const ip = clientIp(await headers()), name = p.data.email.toLowerCase();
  // Eight tries for one account from one place. The whole campus shares a few addresses, so the limits for an address, or for an account from everywhere, are wider.
  const may = await guard([`login-ip:${ip}`, 80, 600], [`login:${ip}:${name}`, 8, 600], [`login-name:${name}`, 40, 600]);
  if (may === "down") return DOWN;
  if (may === "over") {
    securityEvent("sign_in_blocked", { who: name, ip });
    if (await limit(`login-note:${ip}`, 1, 600)) await recordSignIn(door, "password", p.data.email, "blocked"); // once is enough
    return "Too many attempts. Wait ten minutes, then try again.";
  }
  const typed = p.data.email, { password } = p.data;
  // An unknown username still goes through a normal failed sign-in, so the answer looks the same either way.
  const email = typed.includes("@") ? typed : (await asGoogleDesk((sql) => sql<{ email: string | null }>(SQL`select app.sign_in_email($1) as email`, [typed])))[0]?.email ?? "nobody@invalid.example";
  let ok: boolean;
  if (backend() === "local") ok = await (await import("./local")).localSignIn(email, password);
  else if (backend() === "aws") ok = await (await import("./aws")).awsSignIn(email, password);
  else { const { supabaseServer } = await import("./supabase"); ok = !(await (await supabaseServer()).auth.signInWithPassword({ email, password })).error; }
  await recordSignIn(door, "password", typed, ok ? "in" : "wrong");
  securityEvent(ok ? "sign_in" : "sign_in_failed", { who: typed, ip, detail: door });
  // many wrong passwords from many places stay under each limit of their own; together they are an attack, and someone hears of it once an hour
  if (!ok && !(await limitBulk("wrong-passwords:all", 40, 600, 4)) && (await limit("attack-note:all", 1, 3600))) securityEvent("sign_in_attack", { detail: "over 40 wrong passwords in ten minutes" });
  if (ok) { await closeGoogleSession(); await endStep(); } // the account just signed in to is the one in use, and it starts at its own second step
  return ok ? null : "Those details do not match.";
}
export async function endSession(): Promise<void> {
  await endStep(); await closeGoogleSession();
  if (backend() === "local") await (await import("./local")).localSignOut();
  else if (backend() === "aws") await (await import("./aws")).awsSignOut();
  else { const { supabaseServer } = await import("./supabase"); await (await supabaseServer()).auth.signOut(); }
}
