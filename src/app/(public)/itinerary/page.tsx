import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { Suspense } from "react";
import { Itinerary } from "@/components/shared/Itinerary";
import { whenLabel } from "@/components/shared/bits";
import { categoryOf, editionOf } from "@/lib/content/site";
export const metadata: Metadata = { title: "My itinerary", description: "The VITopia events you have saved.", robots: { index: false, follow: true } };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const events = site.events.map((e) => ({ slug: e.slug, title: e.title, category: categoryOf(site, e).name, when: whenLabel(e), venue: e.venue, starts_at: e.starts_at, ends_at: e.ends_at, edition: editionOf(site, e.edition_id)?.name ?? "" }));
  return <><kit.PageHead site={site} title="My itinerary" rasa="shanta" lead="Saved on this device. Share the link to plan with friends." /><div className="page"><Suspense><Itinerary events={events} /></Suspense></div></>;
}
