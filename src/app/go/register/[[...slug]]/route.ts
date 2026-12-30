import { NextResponse } from "next/server";
import { asPublic } from "@/lib/database/client";
import { clientIp, limitBulk } from "@/lib/auth/rate-limit";
import { getSite, registrationFor } from "@/lib/content/site";
import { parsePortalUrl } from "@/lib/validation/portal-url";
import { SQL } from "@/lib/database/query";

export const dynamic = "force-dynamic";
/** The only way out to the Events Portal. State and URL are re-checked here, whatever the page showed. */
export async function GET(req: Request, { params }: { params: Promise<{ slug?: string[] }> }) {
  const slug = (await params).slug?.[0];
  const site = await getSite();
  const event = slug ? site.events.find((e) => e.slug === slug) : undefined;
  // a path, not a full address: the visitor stays on whichever domain they came in on
  const back = (path: string) => new NextResponse(null, { status: 303, headers: { Location: path } });
  if (site.closed) return back("/"); // under maintenance: the coming soon screen
  if (slug && !event) return back("/events");
  const reg = registrationFor(site, event);
  const url = parsePortalUrl(reg.url);
  if (reg.state !== "open" || !url) return back(event ? `/events/${event.slug}` : "/registration");

  const h = req.headers;
  const isPrefetch = h.get("purpose") === "prefetch" || h.get("sec-purpose")?.includes("prefetch") || h.get("next-router-prefetch");
  const preview = new URL(req.url).searchParams.has("preview");
  // Only someone who really goes there counts, not a page elsewhere that loads this address as a picture. Each click is a row, so there is an hourly end to it too:
  // per internet address and for everyone together. Whoever is over it still gets to the portal; only the count stops.
  const goes = ["document", null].includes(h.get("sec-fetch-dest")), ip = clientIp(h);
  if (goes && !isPrefetch && !preview && await limitBulk(`click:${ip}`, 600, 60) && await limitBulk(`click-hour:${ip}`, 5000, 3600) && await limitBulk("click-hour:all", 30_000, 3600)) {
    let from = "";
    try { from = new URL(h.get("referer") ?? "").pathname; } catch { /* no referrer */ }
    const device = /Mobi|Android/i.test(h.get("user-agent") ?? "") ? "mobile" : "desktop";
    // A failed count must not stop someone registering.
    await asPublic((sql) => sql(SQL`select app.record_registration_click($1,$2,$3,$4)`, [event?.id ?? null, from, site.theme, device])).catch((e) => console.error("click not recorded", e));
  }
  return NextResponse.redirect(url, { status: 303, headers: { "Cache-Control": "no-store", "Referrer-Policy": "origin" } });
}
