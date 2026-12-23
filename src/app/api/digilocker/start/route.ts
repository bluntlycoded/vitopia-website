import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth/session";
import { authorizeUrl, newAttempt } from "@/lib/digilocker";
import { env } from "@/lib/env";
import { portalUrl } from "@/lib/portal";
const BASE = () => portalUrl()!; // the proxy answers these addresses only on the portal
/** Sends a signed-in member to DigiLocker. Does nothing until the university has its own credentials. */
export async function GET() {
  const app = env.digilocker(), user = await getUser();
  if (!app || !user) return NextResponse.redirect(new URL("/me", BASE()));
  const a = newAttempt();
  (await cookies()).set("vitopia_dl", JSON.stringify({ ...a, user: user.id }), { httpOnly: true, sameSite: "lax", secure: BASE().startsWith("https"), path: "/api/digilocker", maxAge: 600 });
  return NextResponse.redirect(authorizeUrl(app, `${BASE()}/api/digilocker/callback`, a));
}
