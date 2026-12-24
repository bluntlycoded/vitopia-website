import { NextResponse } from "next/server";
import { googleAddress, googleReady } from "@/lib/auth/google";
import { backend } from "@/lib/env";
export const dynamic = "force-dynamic";
/** "Sign in with Google" on the dashboard's sign-in page. */
export async function GET() {
  const url = backend() === "supabase" && (await googleReady()) ? await googleAddress() : null;
  return new NextResponse(null, { status: 303, headers: { Location: url ?? `/admin/login?error=${backend() === "local" ? "google-local" : "google"}`, "Cache-Control": "no-store" } });
}
