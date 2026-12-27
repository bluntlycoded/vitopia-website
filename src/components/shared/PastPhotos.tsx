import { categoryOf, mediaOf, type Site } from "@/lib/content/site";
import type { FestEvent } from "@/types/content";
import { splitTitle } from "@/themes/maya/cards";
import { Photo } from "./bits";
import { Figure, figureFor } from "./Figures";
import { SiteLink } from "./SiteContext";

/** Photographs of one event from every year. They are linked to it in the dashboard's Gallery; one linked to "Cricket (Men)" of any year
    stands on every Cricket page. Until there are some, the prints hold the event's own figure and say so: no picture of something else. */
export function EventPhotos({ site, event }: { site: Site; event: FestEvent }) {
  const same = (t: string) => splitTitle(t).name.toLowerCase(), name = splitTitle(event.title).name, ids = new Set(site.events.filter((e) => same(e.title) === name.toLowerCase()).map((e) => e.id));
  const list = site.gallery.filter((g) => g.event_id && ids.has(g.event_id));
  return <Prints site={site} title={`${name} in past years`} items={list} empty={<><ul className="pp-row" aria-hidden>{[0, 1, 2].map((i) => <li key={i}><span className="pp-soon"><Figure name={figureFor(event.title, categoryOf(site, event).slug)} /></span></li>)}</ul><p>Photos will be added here.</p></>} />;
}
/** Photographs of the pro shows; until there are some, stills of the shows in VIT-AP's own VITopia 2026 aftermovie (served by YouTube). */
export function ShowPhotos({ site }: { site: Site }) {
  const list = site.gallery.filter((g) => g.artist_id), film = "tbxojmIu_8g";
  return <Prints site={site} title="Pro shows in pictures" items={list} empty={<><ul className="pp-row">{([[3, "A singer on the main stage with the band behind"], [2, "A performer on stage in warm light"]] as const).map(([n, alt]) => <li key={n}><figure>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <span className="pp-pic"><img src={`https://i.ytimg.com/vi/${film}/sd${n}.jpg`} alt={alt} loading="lazy" className="still" /></span><figcaption>From the VITopia 2026 aftermovie</figcaption></figure></li>)}</ul>
    <p><a href={`https://www.youtube.com/watch?v=${film}`} target="_blank" rel="noopener">Watch the aftermovie</a></p></>} />;
}
function Prints({ site, title, items, empty }: { site: Site; title: string; items: Site["gallery"]; empty: React.ReactNode }) {
  const year = (id: string) => site.editions.find((e) => e.id === id)?.year, shown = items.filter((g) => mediaOf(site, g.media_id)).sort((a, b) => (year(b.edition_id) ?? 0) - (year(a.edition_id) ?? 0)).slice(0, 12);
  return <section className="pp"><h2>{title}</h2>{shown.length ? <><ul className="pp-row">{shown.map((g) => { const m = mediaOf(site, g.media_id)!; return <li key={g.id}><figure><span className="pp-pic"><Photo media={m} sizes="280px" /></span><figcaption>{[g.caption, year(g.edition_id), m.credit && `Photo: ${m.credit}`].filter(Boolean).join(", ")}</figcaption></figure></li>; })}</ul><p><SiteLink href="/gallery">See the whole gallery</SiteLink></p></> : empty}</section>;
}
