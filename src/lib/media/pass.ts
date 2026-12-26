import { createHmac, hkdfSync, timingSafeEqual } from "node:crypto";

/*
 * Short-lived links to pictures that are not public, for people signed in to the vote. The link names one file and an end time, and is signed.
 * Everyone gets the same link during the same hour, so the network keeps one copy for the whole campus instead of asking us each time.
 */
const HOUR = 3600;
const sign = (secret: string, name: string, until: number) => createHmac("sha256", Buffer.from(hkdfSync("sha256", secret, "vitopia", "picture-links", 32))).update(`${name}:${until}`).digest("base64url").slice(0, 32);
/** Works for one to two hours. The page asks for new links well before that (components/vote/Vote), so nobody who is still signed in notices. */
export function passFor(secret: string, name: string, now = Date.now()): string {
  const until = (Math.floor(now / 1000 / HOUR) + 2) * HOUR;
  return `${until.toString(36)}.${sign(secret, name, until)}`;
}
/** Seconds left, or 0 when the link is wrong or over. */
export function passLeft(secret: string, name: string, pass: string | null, now = Date.now()): number {
  const [t = "", sig = "", more] = (pass ?? "").split("."), until = parseInt(t, 36);
  if (more !== undefined || !Number.isSafeInteger(until) || until.toString(36) !== t) return 0;
  const a = Buffer.from(sig), b = Buffer.from(sign(secret, name, until)), left = until - Math.floor(now / 1000);
  return a.length === b.length && timingSafeEqual(a, b) && left > 0 && left <= 2 * HOUR ? left : 0;
}
