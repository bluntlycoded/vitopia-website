import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth/session";
import { asGoogleDesk } from "@/lib/database/client";
import { identify } from "@/lib/digilocker";
import { env } from "@/lib/env";
import { at, portalUrl } from "@/lib/portal";
import { SQL } from "@/lib/database/query";
const BASE = () => portalUrl()!; // the proxy answers these addresses only on the portal
export async function GET(req: NextRequest) {
  const back = (result: string) => NextResponse.redirect(`${BASE()}/me?digilocker=${result}`);
  const app = env.digilocker(), user = await getUser(), jar = await cookies(), q = req.nextUrl.searchParams;
  let a: { state?: string; verifier?: string; user?: string } = {};
  try { a = JSON.parse(jar.get("vitopia_dl")?.value ?? "{}"); } catch { /* treated as missing */ }
  jar.delete({ name: "vitopia_dl", path: at("/api/digilocker") });
  const code = q.get("code");
  if (!app || !user || !code || !a.state || !a.verifier || a.state !== q.get("state") || a.user !== user.id) return back("failed");
  try {
    const who = await identify(app, `${BASE()}/api/digilocker/callback`, code, a.verifier);
    if (!who) return back("failed");
    await asGoogleDesk((sql) => sql(SQL`select app.record_digilocker($1,$2,$3::date,$4)`, [who.ref, who.name, who.dob, who.gender]), user.id);
    return back("done");
  } catch (e) {
    if ((e as { code?: string }).code === "22023") return back("mismatch");
    console.error("DigiLocker check failed:", (e as Error).message);
    return back("failed");
  }
}
