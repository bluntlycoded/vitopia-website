import { closeSession, ownPage } from "@/lib/vote/server";
export const dynamic = "force-dynamic";
export async function POST(req: Request) { if (!ownPage(req)) return new Response(null, { status: 403 }); await closeSession(); return new Response(null, { status: 204 }); }
