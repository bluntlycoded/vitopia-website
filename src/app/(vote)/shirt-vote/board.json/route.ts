import { board } from "@/lib/vote/server";
export const dynamic = "force-dynamic";
/** Whether voting is open; never the shirts. The same for everyone, so the network keeps a copy and a rush of visitors hardly reaches us. */
export async function GET() {
  try { return Response.json(await board(), { headers: { "Cache-Control": "public, max-age=0, s-maxage=10, stale-while-revalidate=30" } }); }
  catch (e) { console.error("Shirt vote:", e); return Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
