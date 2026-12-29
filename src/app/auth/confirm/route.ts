import { NextResponse, type NextRequest } from "next/server";
import { closeGoogleSession } from "@/lib/auth/google-session";
import { endStep } from "@/lib/auth/second-step";
import { asGoogleDesk } from "@/lib/database/client";
import { backend, env } from "@/lib/env";
import { SQL } from "@/lib/database/query";

const TYPES = ["invite", "recovery", "email"] as const;
/** Landing point for Supabase invitation and password-reset emails. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const type = TYPES.find((t) => t === p.get("type")), token_hash = p.get("token_hash"), code = p.get("code");
  if (backend() === "supabase") {
    const { supabaseServer } = await import("@/lib/auth/supabase");
    const { auth } = await supabaseServer();
    const { error } = token_hash && type ? await auth.verifyOtp({ type, token_hash }) : code ? await auth.exchangeCodeForSession(code) : { error: true };
    if (!error) {
      await closeGoogleSession(); await endStep();
      const id = (await auth.getUser()).data.user?.id; // the link is for choosing a password, so that is the one thing it opens
      if (id) await asGoogleDesk((sql) => sql(SQL`select app.must_choose_password($1)`, [id]));
    }
    if (!error) return NextResponse.redirect(new URL("/vitapadmins/password", env.siteUrl()));
  }
  return new NextResponse("This link does not work any more. Ask the person who sent it for a new one.", { status: 410, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
