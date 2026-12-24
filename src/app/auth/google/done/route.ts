import { NextResponse, type NextRequest } from "next/server";
import { googleFinish } from "@/lib/auth/google";
import { backend } from "@/lib/env";
export const dynamic = "force-dynamic";
/** Where Google sends the person back to, through Supabase. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const no = backend() === "supabase" && code ? await googleFinish(code) : req.nextUrl.searchParams.get("error_code") === "signup_disabled" ? "unknown" : "google";
  return new NextResponse(null, { status: 303, headers: { Location: no ? `/admin/login?error=${no}` : "/admin", "Cache-Control": "no-store" } });
}
