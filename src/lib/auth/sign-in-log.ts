import "server-only";
import { asGoogleDesk } from "@/lib/database/client";
import { SQL } from "@/lib/database/query";

// The same tries also go to the server's own log (lib/security-log), which no dashboard account can clear.
export type Outcome = "in" | "no_access" | "wrong" | "blocked" | "refused";
/** Notes a try to sign in as staff. A log that cannot be written never keeps anyone out. */
export async function recordSignIn(door: "dashboard" | "sports", how: "password" | "google", typed: string, outcome: Exclude<Outcome, "no_access">): Promise<void> {
  try { await asGoogleDesk((sql) => sql(SQL`select app.record_sign_in($1, $2, $3, $4)`, [door, how, typed.slice(0, 200), outcome])); }
  catch (e) { console.error("Sign-in log:", e instanceof Error ? e.message : "failed"); }
}
