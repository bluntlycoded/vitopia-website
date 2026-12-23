import { createHash, randomBytes } from "node:crypto";

// DigiLocker Requester API v1.12: OAuth 2.0 authorization code with PKCE. Only identity details are used;
// no document or Aadhaar number is requested, and the access token is dropped as soon as the reply is read.
export interface DigiLockerApp { id: string; secret: string; base: string }
export interface Identity { ref: string; name: string; dob: string; gender: "male" | "female" | "other" }

export const newAttempt = () => ({ state: randomBytes(24).toString("base64url"), verifier: randomBytes(48).toString("base64url") });
export function authorizeUrl(app: DigiLockerApp, redirectUri: string, a: { state: string; verifier: string }): string {
  const u = new URL(`${app.base}/oauth2/1/authorize`);
  u.search = new URLSearchParams({ response_type: "code", client_id: app.id, redirect_uri: redirectUri, state: a.state, code_challenge: createHash("sha256").update(a.verifier).digest("base64url"), code_challenge_method: "S256", purpose: "verification" }).toString();
  return u.toString();
}
/** Reads DigiLocker's reply. Anything missing or malformed counts as not verified. */
export function readIdentity(j: Record<string, unknown>): Identity | null {
  const d = /^(\d{2})(\d{2})(\d{4})$/.exec(String(j.dob ?? "")), gender = ({ M: "male", F: "female", T: "other" } as const)[String(j.gender ?? "")], name = String(j.name ?? "").trim();
  if (!d || !gender || name.length < 2 || !j.digilockerid) return null;
  const dob = `${d[3]}-${d[2]}-${d[1]}`;
  if (new Date(`${dob}T00:00:00Z`).toISOString().slice(0, 10) !== dob) return null;
  return { ref: createHash("sha256").update(`vitopia-sports:${j.digilockerid}`).digest("hex"), name, dob, gender };
}
export async function identify(app: DigiLockerApp, redirectUri: string, code: string, verifier: string): Promise<Identity | null> {
  const r = await fetch(`${app.base}/oauth2/1/token`, { method: "POST", cache: "no-store", signal: AbortSignal.timeout(15_000), headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, grant_type: "authorization_code", client_id: app.id, client_secret: app.secret, redirect_uri: redirectUri, code_verifier: verifier }) });
  if (!r.ok) return null;
  try { return readIdentity(await r.json() as Record<string, unknown>); } catch { return null; }
}
