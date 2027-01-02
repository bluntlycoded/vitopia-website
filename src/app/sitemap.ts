import { env } from "@/lib/env";
import type { MetadataRoute } from "next";
import { getSite, isPast } from "@/lib/content/site";
import { MENU_PAGES } from "@/lib/navigation";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const root = env.siteUrl();
  const site = await getSite(), own = ["/itinerary"]; // each visitor's own saved list: nothing there to find
  return [...["/", ...MENU_PAGES.map((n) => n.href).filter((h) => !site.hiddenPages.includes(h) && !own.includes(h)), "/privacy"].map((p) => ({ url: root + p })), ...site.editions.filter((e) => e.id !== site.current?.id).map((e) => ({ url: `${root}/editions/${e.slug}` })), ...site.events.filter((e) => !isPast(site, e.edition_id)).map((e) => ({ url: `${root}/events/${e.slug}` }))];
}
