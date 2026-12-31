import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { editionOf, getSite, isPast } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
type Props = { params: Promise<{ slug: string }> };
const find = async (p: Props["params"]) => { const [{ slug }, site] = await Promise.all([p, getSite()]); return { site, event: site.events.find((e) => e.slug === slug) }; };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { site, event } = await find(params), edition = event && editionOf(site, event.edition_id)?.name;
  if (event) {
    const past = isPast(site, event.edition_id), what = `${event.title} at ${edition ?? site.general.siteName}, the festival of VIT-AP University, Amaravati.`;
    return { title: past && edition ? { absolute: `${event.title} | ${edition}` } : event.title, description: event.summary ? `${what} ${event.summary}` : what, alternates: { canonical: `/events/${event.slug}` }, ...(past && { robots: { index: false, follow: true } }) /* last year's events would stand beside this year's in the results */ };
  }
  return { title: "Event not found", alternates: { canonical: null } };
}
export default async function Page({ params }: Props) {
  const { site, event } = await find(params);
  if (!event) notFound();
  const { EventDetail } = themeKit(site.theme);
  return <EventDetail site={site} event={event} />;
}
