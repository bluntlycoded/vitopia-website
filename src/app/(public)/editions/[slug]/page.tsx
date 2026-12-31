import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteLink } from "@/components/shared/SiteContext";
import { getSite, mediaOf, programmeEvents } from "@/lib/content/site";
import { Photo, tentativeDates } from "@/components/shared/bits";
import { olderSite } from "@/lib/env";
import { formatRange } from "@/lib/time";
import { themeKit } from "@/themes/registry";
type Props = { params: Promise<{ slug: string }> };
const find = async (p: Props["params"]) => { const [{ slug }, site] = await Promise.all([p, getSite()]); return { site, e: site.editions.find((x) => x.slug === slug) }; };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { e } = await find(params); return { title: e ? { absolute: `${e.name} | VIT-AP University, Amaravati` } : "Edition not found", description: e?.summary }; }
export default async function Page({ params }: Props) {
  const { site, e } = await find(params);
  if (!e) notFound();
  const kit = themeKit(site.theme), cover = mediaOf(site, e.cover_id);
  const artists = site.artists.filter((a) => a.edition_id === e.id), events = site.events.filter((x) => x.edition_id === e.id), photos = site.gallery.filter((g) => g.edition_id === e.id), listed = programmeEvents(site);
  return <><kit.PageHead site={site} title={e.name} rasa="raudra" lead={e.dates_confirmed && e.starts_at ? formatRange(e.starts_at, e.ends_at) : tentativeDates(e) ? `Tentative dates: ${tentativeDates(e)}` : `The ${e.year} edition, at VIT-AP University, Amaravati`} /><div className="page">
    <section className="sheet">{cover && <Photo media={cover} sizes="90vw" />}<p className="lead">{e.summary}</p>{e.highlights && <><h2>Highlights</h2><ul className="ticks">{e.highlights.split("\n").filter(Boolean).map((h) => <li key={h}>{h}</li>)}</ul></>}{olderSite(e.source_url ?? "") && <p><a href={e.source_url} target="_blank" rel="noopener noreferrer">Visit the {e.year} website</a></p>}</section>
    {artists.length > 0 && <section className="year-block"><h2>Who played</h2><kit.Lineup site={site} artists={artists} /></section>}
    {photos.length > 0 && <section className="year-block"><h2>Photographs</h2><kit.Gallery site={site} items={photos} /></section>}
    {events.length > 0 && <section className="year-block"><h2>Featured events</h2><kit.EventGrid site={site} events={events.filter((x) => x.is_featured).slice(0, 6)} />{listed.some((x) => x.edition_id === e.id) && <SiteLink className="btn" href="/events">{listed.length === events.length ? `All ${events.length} events` : "See all events"}</SiteLink>}</section>}
  </div></>;
}
