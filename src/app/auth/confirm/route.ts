import { NextResponse, type NextRequest } from "next/server";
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
    if (!error) return NextResponse.redirect(new URL("/admin/password", env.siteUrl()));
  }
  return NextResponse.redirect(new URL("/admin/login?error=link", env.siteUrl()));
}
