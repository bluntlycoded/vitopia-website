import "server-only";
import { createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
/*
 * Each page that is opened carries a pass for the page counter. It says nothing about the visitor: random letters, an end time and a signature.
 * A pass counts a limited number of views, so whoever wants to push the numbers up has to open real pages for it, over and over.
 */
const HOURS = 12;
export const VIEWS_PER_PASS = 80;
const sign = (secret: string, body: string) => createHmac("sha256", Buffer.from(hkdfSync("sha256", secret, "vitopia", "page-counter", 32))).update(body).digest("base64url").slice(0, 32);
export function viewPass(now = Date.now()): string | null {
  const secret = env.authSecret(); if (!secret) return null;
  const body = `${randomBytes(9).toString("base64url")}.${(Math.floor(now / 1000) + HOURS * 3600).toString(36)}`;
  return `${body}.${sign(secret, body)}`;
}
/** What the pass is counted under, or null when it is not one of ours or is over. */
export function readViewPass(pass: string, now = Date.now()): string | null {
  const secret = env.authSecret(), [id, end, sig, more] = pass.split(".");
  if (!secret || !id || !end || !sig || more !== undefined) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(secret, `${id}.${end}`)), left = parseInt(end, 36) - now / 1000;
  return a.length === b.length && timingSafeEqual(a, b) && left > 0 && left <= HOURS * 3600 ? id : null;
}
