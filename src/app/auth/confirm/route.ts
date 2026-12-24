import { NextResponse, type NextRequest } from "next/server";
import { closeGoogleSession } from "@/lib/auth/google-session";
import { backend, env } from "@/lib/env";

const TYPES = ["invite", "recovery", "email"] as const;
/** Landing point for Supabase invitation and password-reset emails. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const type = TYPES.find((t) => t === p.get("type")), token_hash = p.get("token_hash"), code = p.get("code");
  if (backend() === "supabase") {
    const { supabaseServer } = await import("@/lib/auth/supabase");
    const { auth } = await supabaseServer();
    const { error } = token_hash && type ? await auth.verifyOtp({ type, token_hash }) : code ? await auth.exchangeCodeForSession(code) : { error: true };
    if (!error) await closeGoogleSession();
    if (!error) return NextResponse.redirect(new URL("/vitapadmins/password", env.siteUrl()));
  }
  return new NextResponse("That link has expired or was already used. Ask a Super Admin for a new one.", { status: 410, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
