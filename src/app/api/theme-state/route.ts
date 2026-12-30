import { getSiteState } from "@/lib/content/site";

export const dynamic = "force-dynamic";
/** Polled by open tabs so they notice a theme change even when realtime is unavailable. */
export async function GET() {
  try {
    const s = await getSiteState();
    return Response.json({ theme: s.theme, version: s.themeVersion, content: s.contentVersion, closed: s.closed }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
