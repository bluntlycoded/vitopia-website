import { MapPin } from "lucide-react";
import { Figure, figureFor } from "@/components/shared/Figures";
import { SiteLink } from "@/components/shared/SiteContext";
import { runsFor, slotTime } from "@/lib/content/queries";
import { categoryOf } from "@/lib/content/site";
import { formatIst } from "@/lib/time";
import type { ScheduleItem } from "@/types/content";
import type { ThemeKit } from "../types";
import { splitTitle } from "./cards";
import { loaderFor } from "./sports";

interface Row { name: string; items: { item: ScheduleItem; which: string }[] }
interface Place { venue: string; rows: Row[] }
/** A day by place, and at each place one row for each name: "Volleyball (Men)" and "Volleyball (Women)" are one row with two links. */
function places(items: ScheduleItem[]): Place[] {
  const out: Place[] = [];
  for (const item of items) {
    const { name, which } = splitTitle(item.title), at = item.venue.trim();
    let place = out.find((p) => p.venue === at); if (!place) out.push(place = { venue: at, rows: [] });
    let row = place.rows.find((r) => r.name === name && r.items[0]!.item.kind === item.kind); if (!row) place.rows.push(row = { name, items: [] });
    row.items.push({ item, which });
  }
  return out;
}
/** The spiked wheel around a day's number, the festival's own shape. */
const SPIKES = Array.from({ length: 28 }, (_, i) => { const at = (r: number, a: number) => `${(100 + r * Math.sin(a)).toFixed(1)} ${(100 - r * Math.cos(a)).toFixed(1)}`, a = (i * Math.PI) / 14; return `M${at(82, a - 0.075)}L${at(98, a)}L${at(82, a + 0.075)}Z`; }).join("");
/** The festival's days hung on one line of lights: a wheel with the day's number on the line, and beside it, in the open, what happens, place by place.
    Until any place is known, that is said once, above the days. */
export const Timetable: ThemeKit["Timetable"] = ({ site, days }) => { const known = days.some((d) => d.items.some((i) => i.venue.trim())); return <div className="sb">{!known && <p className="sb-tba"><MapPin size={17} aria-hidden />Venues to be announced</p>}{days.map((d) => {
  return <section key={d.day} id={d.day} className="sb-day">
    <header><div><svg className="sb-wheel" viewBox="0 0 200 200" aria-hidden><path d={SPIKES} /><circle cx="100" cy="100" r="78" /><circle className="in" cx="100" cy="100" r="70" /></svg><h2 aria-label={formatIst(d.first, "dayLong")}><b>{Number(d.day.slice(8))}</b><span>{formatIst(d.first, "weekday")}</span><span>{formatIst(d.first, "month")}</span></h2>
      <p>{d.items.length} {d.items.length === 1 ? "event" : "events"}</p></div></header>
    <div className="sb-places">{places(d.items).map((p) => <section key={p.venue} className="sb-place">{known && <h3><MapPin size={17} aria-hidden />{p.venue || "Venue to be announced"}</h3>}<ul>{p.rows.map((r) => {
      const first = r.items[0]!, about = [...new Set(r.items.map(({ item }) => item.time_tba ? runsFor(item) : slotTime(item)))].filter(Boolean).join(", ");
      const event = (i: ScheduleItem) => site.events.find((e) => e.id === i.event_id), of = event(first.item), alone = r.items.length === 1 && !first.which;
      const link = (i: ScheduleItem, text: string) => { const e = event(i); return e ? <SiteLink href={`/events/${e.slug}`} aria-label={text === r.name ? undefined : `${r.name} (${text})`} data-loader={loaderFor(e.title, categoryOf(site, e).grouping)}>{text}</SiteLink> : <span>{text}</span>; };
      return <li key={r.name + first.item.id} data-kind={first.item.kind}><span className="sb-fig" aria-hidden><Figure name={figureFor(first.item.title, of ? categoryOf(site, of).slug : first.item.kind === "pro_show" ? "pro-shows" : "")} /></span>
        <div><h4>{alone ? link(first.item, r.name) : r.name}</h4>{about && <p>{about}</p>}{alone && first.item.description && <p>{first.item.description}</p>}</div>
        {!alone && <div className="sb-who">{r.items.map(({ item, which }) => <span key={item.id}>{!event(item) && <span className="sr-only">{r.name}, </span>}{link(item, which || "Details")}</span>)}</div>}</li>;
    })}</ul></section>)}</div></section>; })}</div>; };
