import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { env } from "@/lib/env";

export type SecurityEvent = "sign_in" | "sign_in_failed" | "sign_in_blocked" | "sign_in_attack" | "second_step_failed" | "second_step_set_up" | "recovery_code_used" | "refused" | "rate_limited" | "password_changed" | "access_changed" | "account_created" | "account_deleted" | "second_step_reset" | "second_step_choice" | "setup_code_given" | "setup_code_wrong" | "picture_still_public" | "vote_blocked" | "vote_deleted" | "log_cleared" | "permanent_record_broken";
/** Someone should look at these soon. They are what the webhook is for. */
const LOUD: readonly SecurityEvent[] = ["sign_in_blocked", "sign_in_attack", "refused", "second_step_set_up", "setup_code_wrong", "picture_still_public", "vote_blocked", "recovery_code_used", "access_changed", "account_created", "account_deleted", "second_step_reset", "second_step_choice", "vote_deleted", "log_cleared", "permanent_record_broken"];
/** An internet address or an email, as a short code that is the same every time and cannot be turned back without AUTH_SECRET. */
export const hidden = (v: string) => createHmac("sha256", env.authSecret() ?? "unset").update(v.toLowerCase()).digest("hex").slice(0, 16);
/** r***@example.org: enough to recognise a colleague, not enough to write to. */
const masked = (email: string) => email.replace(/^(.)[^@]*(?=@)/, "$1***").slice(0, 80);
/**
 * One line of JSON for each security event, on the server's own log: outside the database, where no dashboard account can reach it.
 * With SECURITY_WEBHOOK_URL the ones that matter also go to another service at once. Passwords, codes, cookies and tokens never come here.
 */
export function securityEvent(event: SecurityEvent, about: { who?: string; actor?: string; detail?: string; ip?: string } = {}): void {
  const line = { type: "security", at: new Date().toISOString(), event, ...(about.actor && { actor: masked(about.actor) }), ...(about.who && { who: masked(about.who) }), ...(about.ip && { from: hidden(about.ip) }), ...(about.detail && { detail: about.detail.slice(0, 200) }) };
  console.log(JSON.stringify(line));
  const to = env.securityWebhook();
  if (!to || !LOUD.includes(event)) return;
  const send = async () => { try { await fetch(to, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: `VITopia security: ${event.replaceAll("_", " ")}`, ...line }), signal: AbortSignal.timeout(4000), redirect: "error" }); } catch { console.error("Security webhook did not answer"); } };
  try { after(send); } catch { void send(); }
}
export const eventIp = async () => { const { clientIp } = await import("@/lib/auth/rate-limit"); return clientIp(await headers()); };
