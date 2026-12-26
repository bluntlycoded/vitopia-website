import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";

/* The six-digit codes of authenticator apps (RFC 6238: SHA-1, 30 seconds, 6 digits, which is what every app supports). */
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32(b: Buffer): string {
  let bits = 0, n = 0, out = "";
  for (const x of b) { n = (n << 8) | x; bits += 8; while (bits >= 5) { bits -= 5; out += LETTERS[(n >>> bits) & 31]; } n &= (1 << bits) - 1; }
  return bits ? out + LETTERS[(n << (5 - bits)) & 31] : out;
}
export function unbase32(s: string): Buffer {
  let bits = 0, n = 0; const out: number[] = [];
  for (const c of s) { n = (n << 5) | LETTERS.indexOf(c); bits += 5; if (bits >= 8) { bits -= 8; out.push((n >>> bits) & 255); } n &= (1 << bits) - 1; }
  return Buffer.from(out);
}
export const newSecret = () => base32(randomBytes(20));
export const stepAt = (ms: number) => Math.floor(ms / 30_000);
export function codeFor(secret: string, step: number): string {
  const t = Buffer.alloc(8); t.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", unbase32(secret)).update(t).digest(), at = h[19]! & 15;
  return String((h.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
/** The half minute this code belongs to, or null. One either side is allowed, for a clock that is a little off. */
export function checkCode(secret: string, code: string, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  let found: number | null = null;
  for (const d of [-1, 0, 1]) { const s = stepAt(now) + d; if (timingSafeEqual(Buffer.from(codeFor(secret, s)), Buffer.from(code))) found = s; }
  return found;
}

/* ---------- how the secret is stored: AES-256-GCM, tied to the person it belongs to ---------- */
const keyOf = (master: string) => Buffer.from(hkdfSync("sha256", master, "vitopia", "second-step", 32));
export function lock(master: string, userId: string, secret: string): string {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", keyOf(master), iv).setAAD(Buffer.from(userId));
  const body = Buffer.concat([c.update(secret, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}
export function open(master: string, userId: string, stored: string): string {
  const b = Buffer.from(stored, "base64url"), d = createDecipheriv("aes-256-gcm", keyOf(master), b.subarray(0, 12), { authTagLength: 16 }).setAAD(Buffer.from(userId));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
}
/** Ten recovery codes of 50 random bits each, such as ABCDE-FGHJK. */
export const recoveryCodes = () => Array.from({ length: 10 }, () => { const s = base32(randomBytes(7)).slice(0, 10); return `${s.slice(0, 5)}-${s.slice(5)}`; });
export const hashRecovery = (master: string, userId: string, code: string) => createHmac("sha256", keyOf(master)).update(`${userId}:${code.toUpperCase().replace(/[^A-Z2-7]/g, "")}`).digest("hex");
