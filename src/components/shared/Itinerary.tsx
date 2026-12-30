"use client";
import { CalendarPlus, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useItinerary } from "@/hooks/useItinerary";
import { ShareButton } from "./EventActions";
import { SiteLink } from "./SiteContext";

export interface ItineraryEvent { slug: string; title: string; category: string; when: string; venue: string; starts_at: string | null; ends_at: string | null; edition: string }
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, "");
const esc = (s: string) => s.replace(/([\\,;])/g, "\\$1").replace(/\n/g, "\\n");

function calendar(events: ItineraryEvent[]) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//VITopia//Itinerary//EN", ...events.filter((e) => e.starts_at).flatMap((e) => [
    "BEGIN:VEVENT", `UID:${e.slug}@vitopia`, `DTSTAMP:${stamp(new Date().toISOString())}`, `DTSTART:${stamp(e.starts_at!)}`,
    `DTEND:${stamp(e.ends_at ?? new Date(+new Date(e.starts_at!) + 3_600_000).toISOString())}`, `SUMMARY:${esc(e.title)}`, `LOCATION:${esc(e.venue)}`, "END:VEVENT"]), "END:VCALENDAR"];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "vitopia-itinerary.ics" });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/** Between two parts that stand on lines of their own: unseen, but there when the words are read out or copied. */
const dot = <span className="sr-only"> · </span>;
export function Itinerary({ events }: { events: ItineraryEvent[] }) {
  const { saved, ready, toggle, addAll, clear } = useItinerary();
  const shared = (useSearchParams().get("events") ?? "").split(",").filter((s) => events.some((e) => e.slug === s)).slice(0, 60);
  const extra = shared.filter((s) => !saved.includes(s));
  const mine = events.filter((e) => saved.includes(e.slug)).sort((a, b) => (a.starts_at ?? "9").localeCompare(b.starts_at ?? "9"));
  const timed = mine.some((e) => e.starts_at);
  const row = (e: ItineraryEvent, remove: boolean) => (
    <li key={e.slug}><SiteLink href={`/events/${e.slug}`}><b>{e.title}</b>{dot}<span>{[e.category, e.edition].join(", ")}</span></SiteLink>{dot}<span className="when">{e.when || "Time to be announced"}{e.venue && <>{dot}<br />{e.venue}</>}</span>
      {remove && <button type="button" className="icon-btn" aria-label={`Remove ${e.title}`} onClick={() => toggle(e.slug)}><Trash2 size={18} aria-hidden /></button>}</li>
  );
  return (
    <div className="itinerary">
      {extra.length > 0 && <section className="sheet"><h2>Shared with you</h2><ul className="agenda">{events.filter((e) => extra.includes(e.slug)).map((e) => row(e, false))}</ul>
        <button type="button" className="btn" onClick={() => addAll(extra)}>Add {extra.length === 1 ? "it" : `all ${extra.length}`} to my itinerary</button></section>}
      {!ready ? <section className="sheet" aria-busy="true"><h2>Your saved events</h2><p className="sr-only" role="status">Loading your saved events</p><div className="wait-lines" aria-hidden><i /><i /></div></section> : <section className="sheet"><h2>{mine.length ? `${mine.length} saved ${mine.length === 1 ? "event" : "events"}` : "Nothing saved yet"}</h2>
        {mine.length ? <><ul className="agenda">{mine.map((e) => row(e, true))}</ul>
          <div className="actions"><ShareButton title="My VITopia itinerary" path={`/itinerary?events=${mine.map((e) => e.slug).join(",")}`} />
            {timed && <button type="button" className="btn btn-quiet" onClick={() => calendar(mine)}><CalendarPlus size={18} aria-hidden /> Add to calendar</button>}
            <button type="button" className="btn btn-quiet" onClick={clear}>Clear all</button></div></>
          : <><p>Press the bookmark on any event to add it here. Your list stays on this device.</p><SiteLink className="btn" href="/events">Browse events</SiteLink></>}
      </section>}
    </div>
  );
}
