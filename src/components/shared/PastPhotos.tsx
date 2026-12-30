import { categoryOf, mediaOf, type Site } from "@/lib/content/site";
import type { FestEvent } from "@/types/content";
import { splitTitle } from "@/themes/maya/cards";
import past from "@/content/past2026.json";
import site26 from "@/content/site2026.json";
import { Caption } from "./Caption";
import { Lightbox } from "./Lightbox";
import { Photo } from "./bits";
import { Figure, figureFor } from "./Figures";
import { SiteLink } from "./SiteContext";

/** Moments of the same sport in VIT-AP's own videos of past years, shown by YouTube and never copied here: [video, picture 1 to 3, year]. Only real play; they give way to the dashboard's photographs. */
const STILLS: Record<string, [string, number, number][]> = {
  cricket: [["zAyhgZp-VNs", 3, 2026], ["T7Gf8iot6XA", 2, 2026], ["2vUq2WqluGY", 2, 2025]], football: [["JjM9HwydA9o", 2, 2026], ["JjM9HwydA9o", 3, 2026], ["fe75vr8eYfA", 1, 2024]], kabaddi: [["AE6RTyETqyk", 3, 2026], ["AE6RTyETqyk", 2, 2026], ["V1It5VfQ4Ps", 2, 2025]],
  badminton: [["A36oqr3M5ic", 1, 2026], ["A36oqr3M5ic", 2, 2026]], basketball: [["kjniC8LodEg", 3, 2025]],
};
function Stills({ list, alt }: { list: [string, number, number][]; alt: (year: number) => string }) {
  // two moments of one year are told apart by a number
  const name = (i: number) => { const same = list.filter((x) => x[2] === list[i]![2]); return same.length > 1 ? `VITopia · Clip ${same.indexOf(list[i]!) + 1}` : "VITopia"; };
  return <><ul className="pp-row">{list.map(([v, n, year], i) => <li key={v + n}><figure><a className="pp-pic" href={`https://www.youtube.com/watch?v=${v}`} target="_blank" rel="noopener noreferrer" aria-label={`Watch on YouTube: ${alt(year)}${name(i).slice(7).replace(" ·", ",").toLowerCase()} (opens in a new tab)`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`https://i.ytimg.com/vi/${v}/sd${n}.jpg`} alt={alt(year)} loading="lazy" className="still" /></a><Caption text={name(i)} year={year} /></figure></li>)}</ul><p>Pictures from VIT-AP&apos;s own videos. Open one to watch it.</p></>;
}

/** The pictures the VITopia '26 website showed for this event. */
export const from26 = (name: string) => site26.filter((p) => p.of.includes(name.toLowerCase()));
function Site26({ list }: { list: typeof site26 }) {
  return <><Lightbox><ul className="pp-row">{list.map((p) => <li key={p.f}><figure><a className="pp-pic" href={`/art/site26/${p.f}.webp`} data-shot>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`/art/site26/${p.f}.webp`} alt={p.alt} width={600} height={900} loading="lazy" decoding="async" style={{ objectPosition: "50% 25%" }} /></a><Caption text={p.cap} year={2026} /></figure></li>)}</ul></Lightbox><p>From the VITopia &apos;26 website.</p></>;
}

/** Photographs of one event from every year. They are linked to it in the dashboard's Gallery; one linked to "Cricket (Men)" of any year
    stands on every Cricket page. Until there are some, the prints hold the event's own figure and say so: no picture of something else. */
export function EventPhotos({ site, event }: { site: Site; event: FestEvent }) {
  const same = (t: string) => splitTitle(t).name.toLowerCase(), name = splitTitle(event.title).name, ids = new Set(site.events.filter((e) => same(e.title) === name.toLowerCase()).map((e) => e.id));
  const list = site.gallery.filter((g) => g.event_id && ids.has(g.event_id)), stills = STILLS[name.toLowerCase().split(" ")[0]!], old = from26(name);
  return <Prints site={site} title={`${name} in past years`} items={list} empty={stills || old.length ? <>{!!old.length && <Site26 list={old} />}{stills && <Stills list={stills} alt={(year) => `${name} at VITopia ${year}`} />}</> : <><ul className="pp-row" aria-hidden>{[0, 1, 2].map((i) => <li key={i}><span className="pp-soon"><Figure name={figureFor(event.title, categoryOf(site, event).slug)} /></span></li>)}</ul><p>Photos will be added here.</p></>} />;
}
/** The university photographer's pictures of VITopia 2026, until the dashboard's Gallery has its own. */
function Past26({ kind, count }: { kind: string; count: number }) {
  return <Lightbox><ul className="pp-row">{past.filter((p) => p.kind === kind).slice(0, count).map((p) => <li key={p.f}><figure><a className="pp-pic" href={`/art/past26/${p.f}.webp`} data-shot>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`/art/past26/${p.f}_s.webp`} alt={p.alt} loading="lazy" decoding="async" /></a><Caption text={p.cap} year={2026} /></figure></li>)}</ul></Lightbox>;
}
/** The whole set, for the gallery page. */
export function PastGallery() {
  return <Lightbox><ul className="my-gallery two-up">{past.slice(0, 45).map((p) => <li key={p.f}><figure><a href={`/art/past26/${p.f}.webp`} data-shot>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`/art/past26/${p.f}_s.webp`} srcSet={`/art/past26/${p.f}_s.webp 520w, /art/past26/${p.f}.webp 1440w`} sizes="(max-width: 700px) 60vw, 30vw" alt={p.alt} loading="lazy" decoding="async" /></a><Caption text={p.cap} year={2026} /></figure></li>)}</ul></Lightbox>;
}
/** Vasudaikam, the evening of every state, on the culturals page. */
export const VasudaikamPhotos = () => <section className="pp"><h2>Vasudaikam in 2026</h2><Past26 kind="vasu" count={8} /></section>;
/** Photographs of the pro shows. */
export function ShowPhotos({ site }: { site: Site }) {
  const list = site.gallery.filter((g) => g.artist_id);
  return <Prints site={site} title="Pro shows in pictures" items={list} empty={<><Past26 kind="show" count={12} /><p><SiteLink href="/gallery">See the whole gallery</SiteLink></p></>} />;
}
function Prints({ site, title, items, empty }: { site: Site; title: string; items: Site["gallery"]; empty: React.ReactNode }) {
  const year = (id: string) => site.editions.find((e) => e.id === id)?.year, shown = items.filter((g) => mediaOf(site, g.media_id)).sort((a, b) => (year(b.edition_id) ?? 0) - (year(a.edition_id) ?? 0)).slice(0, 12);
  return <section className="pp"><h2>{title}</h2>{shown.length ? <><ul className="pp-row">{shown.map((g) => { const m = mediaOf(site, g.media_id)!; return <li key={g.id}><figure><span className="pp-pic"><Photo media={m} sizes="280px" /></span><Caption text={g.caption} year={year(g.edition_id)} credit={m.credit} /></figure></li>; })}</ul><p><SiteLink href="/gallery">See the whole gallery</SiteLink></p></> : empty}</section>;
}
