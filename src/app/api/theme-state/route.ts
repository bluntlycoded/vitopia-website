import { getSiteState } from "@/lib/content/site";

export const dynamic = "force-dynamic";
/** Polled by open tabs so they notice a theme change even when realtime is unavailable. The network keeps the answer for five seconds, so thousands of open tabs are one question to the database. */
export async function GET() {
  try {
    const s = await getSiteState();
    return Response.json({ theme: s.theme, version: s.themeVersion, content: s.contentVersion, closed: s.closed }, { headers: { "Cache-Control": "public, max-age=0, s-maxage=5, stale-while-revalidate=15" } });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
