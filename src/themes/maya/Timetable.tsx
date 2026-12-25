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
export const Timetable: ThemeKit["Timetable"] = ({ site, days }) => <div className="sb">{days.map((d) => {
  const waiting = d.items.every((i) => i.time_tba), note = slotTime({ ...d.items[0]!, starts_at: d.first, ends_at: null });
  return <section key={d.day} id={d.day} className="sb-day">
    <header><h2 aria-label={formatIst(d.first, "dayLong")}><b>{Number(d.day.slice(8))}</b><span>{formatIst(d.first, "weekday")}</span><span>{formatIst(d.first, "month")}</span></h2>
      <p>{d.items.length} {d.items.length === 1 ? "event" : "events"}</p>{waiting && <p className="sb-note">{note}</p>}</header>
    <div className="sb-places">{places(d.items).map((p) => <section key={p.venue} className="sb-place"><h3><MapPin size={17} aria-hidden />{p.venue || "Venue to be announced"}</h3><ul>{p.rows.map((r) => {
      const first = r.items[0]!, about = [...new Set(r.items.map(({ item }) => item.time_tba ? (runsFor(item) || (waiting ? "" : slotTime(item))) : slotTime(item)))].filter(Boolean).join(", ");
      const event = (i: ScheduleItem) => site.events.find((e) => e.id === i.event_id), of = event(first.item), alone = r.items.length === 1 && !first.which;
      const link = (i: ScheduleItem, text: string) => { const e = event(i); return e ? <SiteLink href={`/events/${e.slug}`} data-loader={loaderFor(e.title, categoryOf(site, e).grouping)}>{text}</SiteLink> : <span>{text}</span>; };
      return <li key={r.name + first.item.id}><span className="sb-fig" aria-hidden><Figure name={figureFor(first.item.title, of ? categoryOf(site, of).slug : first.item.kind === "pro_show" ? "pro-shows" : "")} /></span>
        <div><h4>{alone ? link(first.item, r.name) : r.name}</h4>{about && <p>{about}</p>}{alone && first.item.description && <p>{first.item.description}</p>}</div>
        {!alone && <div className="sb-who">{r.items.map(({ item, which }) => <span key={item.id}><span className="sr-only">{r.name}, </span>{link(item, which || "Details")}</span>)}</div>}</li>;
    })}</ul></section>)}</div></section>; })}</div>;
