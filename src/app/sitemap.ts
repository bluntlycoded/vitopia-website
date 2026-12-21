import type { MetadataRoute } from "next";
import { getSite } from "@/lib/content/site";
import { NAV_ALL } from "@/lib/navigation";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const root = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const site = await getSite();
  return [...["/", ...NAV_ALL.map((n) => n.href)].map((p) => ({ url: root + p })), ...site.events.map((e) => ({ url: `${root}/events/${e.slug}` }))];
}
