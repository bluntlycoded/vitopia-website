import { googleAnswer } from "@/lib/auth/google";
import { env } from "@/lib/env";
export const dynamic = "force-dynamic";
/** Google's answer comes here once the vote has moved to an address of its own (src/lib/auth/google.ts). */
export const POST = (req: Request) => googleAnswer(req, env.siteUrl());
export const GET = () => new Response(null, { status: 303, headers: { Location: env.siteUrl(), "Cache-Control": "no-store" } });
