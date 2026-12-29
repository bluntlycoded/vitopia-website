import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { asGoogleDesk } from "@/lib/database/client";
import { env } from "@/lib/env";
import { SQL } from "@/lib/database/query";

const secure = () => env.siteUrl().startsWith("https:"), COOKIE = () => (secure() ? "__Host-vitopia-google" : "vitopia-google"), HOURS = 8;
const digest = (t: string) => createHash("sha256").update(t).digest("hex");

/** Signs in an existing account. Call it only for an address Google has just vouched for. */
export async function openGoogleSession(email: string, staff: boolean, campus: boolean): Promise<"ok" | "new" | "unknown" | "domain"> {
  const token = randomBytes(32).toString("base64url");
  const [a] = await asGoogleDesk((sql) => sql<{ r: "ok" | "new" | "unknown" | "domain" }>(SQL`select app.google_open($1, $2, $3, $4) as r`, [email, digest(token), staff, campus]));
  if (a!.r === "ok") (await cookies()).set(COOKIE(), token, { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: HOURS * 3600 });
  return a!.r;
}
export async function googleUserId(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE())?.value;
  if (!token || token.length > 100) return null;
  return (await asGoogleDesk((sql) => sql<{ id: string | null }>(SQL`select app.google_session($1) as id`, [digest(token)])))[0]?.id ?? null;
}
/** For the authenticator app: whoever Google has vouched for needs no setup code from a Super Admin. Null when this browser did not sign in with Google, or the database does not have this step yet. */
export async function googleSetupCode(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE())?.value;
  if (!token || token.length > 100) return null;
  try { return (await asGoogleDesk((sql) => sql<{ c: string | null }>(SQL`select app.google_setup_code($1) as c`, [digest(token)])))[0]?.c ?? null; }
  catch (e) { if ((e as { code?: string }).code === "42883") return null; throw e; } // no such function
}
export async function closeGoogleSession(): Promise<void> {
  const jar = await cookies(), token = jar.get(COOKIE())?.value;
  if (!token) return;
  await asGoogleDesk((sql) => sql(SQL`select app.google_close($1)`, [digest(token)]));
  jar.set(COOKIE(), "", { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: 0 }); // a __Host- cookie is only cleared with the same settings
}
