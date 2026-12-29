import { asPublic } from "@/lib/database/client";
import { SQL } from "@/lib/database/query";
export const dynamic = "force-dynamic";
/** What VITopia Radio says, newest first. The home page asks for it every minute, with the minute in the address, so one answer serves everyone for a while. */
export async function GET() {
  try {
    const rows = await asPublic((sql) => sql<{ id: string; title: string; body: string; published_at: string | Date }>(SQL`select id, title, body, published_at from public.radio_updates where status = 'published' order by published_at desc limit 20`));
    return Response.json(rows.map((r) => ({ id: r.id, time: new Date(r.published_at).toISOString(), title: r.title, text: r.body })), { headers: { "Cache-Control": "public, max-age=0, s-maxage=20" } });
  } catch (e) {
    console.error("Radio updates:", e);
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } }); // the page keeps what it already has
  }
}
