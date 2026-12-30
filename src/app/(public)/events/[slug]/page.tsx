import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { editionOf, getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
type Props = { params: Promise<{ slug: string }> };
const find = async (p: Props["params"]) => { const [{ slug }, site] = await Promise.all([p, getSite()]); return { site, event: site.events.find((e) => e.slug === slug) }; };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { site, event } = await find(params), edition = event && editionOf(site, event.edition_id)?.name;
  return event ? { title: edition ? `${event.title} — ${edition}` : event.title, description: event.summary || undefined, alternates: { canonical: `/events/${event.slug}` } } : { title: "Event not found", alternates: { canonical: null } };
}
export default async function Page({ params }: Props) {
  const { site, event } = await find(params);
  if (!event) notFound();
  const { EventDetail } = themeKit(site.theme);
  return <EventDetail site={site} event={event} />;
}
