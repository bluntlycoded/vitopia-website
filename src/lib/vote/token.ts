import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";
import { isCampusEmail } from "@/lib/auth/campus-email";

/* ---------- our own signed cookies ---------- */
const keyFor = (secret: string, use: string) => Buffer.from(hkdfSync("sha256", secret, "vitopia-shirt-vote", use, 32));
const mac = (secret: string, use: string, body: string) => createHmac("sha256", keyFor(secret, use)).update(body).digest();
/** value.expiry.signature. The use ("voter", "nonce") is part of the key, so one kind can never pass for another. */
export function seal(secret: string, use: string, value: unknown, seconds: number, now = Date.now()): string {
  const body = Buffer.from(JSON.stringify([value, Math.floor(now / 1000) + seconds])).toString("base64url");
  return `${body}.${mac(secret, use, body).toString("base64url")}`;
}
export function unseal<T>(secret: string, use: string, token: string | undefined, now = Date.now()): T | null {
  if (!token || token.length > 2000) return null;
  const [body, sig, more] = token.split(".");
  if (!body || !sig || more !== undefined) return null;
  const a = Buffer.from(sig, "base64url"), b = mac(secret, use, body);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try { const [value, until] = JSON.parse(Buffer.from(body, "base64url").toString()) as [T, number]; return until * 1000 > now ? value : null; } catch { return null; }
}

/** The order in which one voter meets the designs. The server works it out afresh when the vote comes in, so nobody can pick an order that favours a design. */
export const orderFor = (secret: string, who: string, kind: string, ids: string[]) => ids.map((id) => [mac(secret, "order", JSON.stringify([who, kind, id])).toString("hex"), id] as const).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]);

/* ---------- Google's signed answer ---------- */
export interface Voter { id: string; email: string }
export type Refusal = "google" | "domain";
type Jwk = JsonWebKey & { kid?: string };
const part = (s: string) => JSON.parse(Buffer.from(s, "base64url").toString()) as Record<string, unknown>;
/** Checks everything Google says to check: signature, issuer, audience, expiry and nonce, then that a campus Google account is behind it.
 *  With "anyone" (sports players) any account passes whose address Google itself looks after: Gmail, or one run by a university. */
export async function readGoogle(jwt: string, want: { client: string; nonce: string; key: (kid: string) => Promise<Jwk | undefined>; now?: number; anyone?: boolean; /** Hears the address when Google vouches for it but it is not one we take. */ refused?: (email: string) => void }): Promise<Voter | Refusal> {
  try {
    const now = (want.now ?? Date.now()) / 1000, pieces = jwt.split(".");
    if (jwt.length > 8000 || pieces.length !== 3) return "google";
    const [h, p, s] = pieces as [string, string, string], head = part(h), c = part(p);
    if (head.alg !== "RS256" || typeof head.kid !== "string") return "google"; // never let the token choose a weaker check
    const jwk = await want.key(head.kid);
    if (!jwk || jwk.kty !== "RSA") return "google";
    const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, Buffer.from(s, "base64url"), Buffer.from(`${h}.${p}`)))) return "google";
    if (c.iss !== "https://accounts.google.com" && c.iss !== "accounts.google.com") return "google";
    if (c.aud !== want.client || (c.azp !== undefined && c.azp !== want.client) || c.nonce !== want.nonce || !want.nonce) return "google";
    if (typeof c.exp !== "number" || c.exp < now - 30 || typeof c.iat !== "number" || c.iat > now + 60 || c.iat < now - 900) return "google";
    if (typeof c.sub !== "string" || !c.sub || typeof c.email !== "string") return "google";
    // hd is only there for accounts an organisation runs, so a private Google account opened with a campus address does not pass
    const run = typeof c.hd === "string" && !!c.hd;
    if (c.email_verified !== true || !(want.anyone ? run || /^[^@\s]+@gmail\.com$/i.test(c.email) : run && isCampusEmail(c.email))) { want.refused?.(c.email); return "domain"; }
    return { id: c.sub, email: c.email.trim().toLowerCase() };
  } catch { return "google"; }
}
