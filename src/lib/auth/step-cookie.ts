import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

/* The cookie that proves the second step of signing in. It holds a random token; the database keeps only its hash, beside the person it belongs to. */
const secure = () => env.siteUrl().startsWith("https:"), NAME = () => (secure() ? "__Host-vitopia-step" : "vitopia-step"), HOURS = 12;
export const digest = (t: string) => createHash("sha256").update(t).digest("hex");
export async function stepHash(): Promise<string | null> {
  const t = (await cookies()).get(NAME())?.value;
  return t && t.length < 100 ? digest(t) : null;
}
export const setStep = async (token: string) => { (await cookies()).set(NAME(), token, { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: HOURS * 3600 }); };
export const clearStep = async () => { (await cookies()).set(NAME(), "", { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: 0 }); };
