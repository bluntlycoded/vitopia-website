import type { Category, FestEvent, Grouping, ScheduleItem } from "@/types/content";
import { formatIst, istDay } from "@/lib/time";

export interface EventFilters { q?: string; category?: string; division?: string; type?: string }
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 80);
export const readFilters = (sp: Record<string, string | string[] | undefined>): EventFilters => ({
  q: first(sp.q), category: first(sp.category), division: first(sp.division), type: first(sp.type),
});
const fold = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** One searched word against an event: "men" is not found inside "women", and "100m" or "tabletennis" finds a title written with a space. */
const found = (w: string, hay: string, title: string) => (/^(men|man)$/.test(w) ? /\bmen\b/.test(hay) : hay.includes(w) || title.includes(w));

/**
 * The events on show. Sports and each kind of cultural event switch years on their own: each keeps its latest earlier
 * edition until the current one has an event of that kind. `editions` runs from the newest to the oldest.
 */
export function eventsOnShow(events: FestEvent[], categories: Category[], editions: { id: string }[], currentId: string | undefined): FestEvent[] {
  const kind = new Map(categories.map((c) => [c.id, c.grouping])), order = [currentId, ...editions.map((e) => e.id)], shown = new Map<Grouping, string | undefined>();
  for (const g of new Set(kind.values())) shown.set(g, order.find((id) => id && events.some((e) => e.edition_id === id && kind.get(e.category_id) === g)));
  return events.filter((e) => { const g = kind.get(e.category_id); return !!g && shown.get(g) === e.edition_id; });
}

export function filterEvents(events: FestEvent[], categories: Category[], grouping: Grouping | null, f: EventFilters): FestEvent[] {
  const cats = new Map(categories.map((c) => [c.id, c]));
  const words = fold(f.q ?? "").split(/\s+/).map((w) => w.replace(/['\u2019]s?$/, "")).filter(Boolean);
  return events.filter((e) => {
    const c = cats.get(e.category_id);
    if (!c || (grouping && c.grouping !== grouping)) return false;
    if (f.category && c.slug !== f.category) return false;
    if (f.division && e.division !== f.division && e.division !== "open") return false;
    if (f.type && e.participation !== f.type && e.participation !== "both") return false;
    const hay = fold([e.title, e.summary, c.name, e.venue].join(" "));
    const title = fold(e.title).replace(/[\s()]+/g, "");
    return words.every((w) => found(w, hay, title));
  });
}
export interface ScheduleDay { day: string; first: string; items: ScheduleItem[] }
/** The days an item is listed under. One whose times are not set yet is listed on every day it runs; one with a clock time only on the day it starts. */
const daysOf = (i: ScheduleItem) => { const from = istDay(i.starts_at), to = i.time_tba && i.ends_at ? istDay(i.ends_at) : from, out = [from]; while (out.at(-1)! < to && out.length < 31) out.push(new Date(+new Date(out.at(-1)! + "T00:00:00Z") + 864e5).toISOString().slice(0, 10)); return out; };
export function groupByDay(items: ScheduleItem[]): ScheduleDay[] {
  const days = new Map<string, ScheduleItem[]>();
  for (const i of [...items].sort((a, b) => a.starts_at.localeCompare(b.starts_at))) {
    for (const d of daysOf(i)) days.set(d, [...(days.get(d) ?? []), i]);
  }
  return [...days].sort(([a], [b]) => a.localeCompare(b)).map(([day, list]) => ({ day, first: list.find((i) => istDay(i.starts_at) === day)?.starts_at ?? `${day}T00:00:00Z`, items: list }));
}
/** "2 to 9 Feb" for something listed on several days, otherwise nothing. */
export function runsFor(i: ScheduleItem): string {
  const from = istDay(i.starts_at), to = i.ends_at ? istDay(i.ends_at) : from; if (to === from) return "";
  const two = new Date(+new Date(from + "T00:00:00Z") + 864e5).toISOString().slice(0, 10) === to;
  return from.slice(0, 7) === to.slice(0, 7) ? `${Number(from.slice(8))} ${two ? "and" : "to"} ${formatIst(i.ends_at!, "dayMonth")}` : `${formatIst(i.starts_at, "dayMonth")} to ${formatIst(i.ends_at!, "dayMonth")}`;
}
/** What stands in the time column: the clock time, or the days it runs and that the time is still to come. */
export function slotTime(i: ScheduleItem, now = new Date()): string {
  if (!i.time_tba) return formatIst(i.starts_at, "time");
  const time = istDay(i.ends_at ?? i.starts_at) < istDay(now.toISOString()) ? "time not listed" : "time to be announced", range = runsFor(i);
  return range ? `${range}, ${time}` : time[0]!.toUpperCase() + time.slice(1);
}
/** What is on now and what follows, for live festival mode. */
export function nowAndNext(items: ScheduleItem[], now = new Date()): { now: ScheduleItem[]; next: ScheduleItem[] } {
  const t = now.getTime(), HOUR = 3_600_000;
  const timed = items.filter((i) => !i.time_tba).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const end = (i: ScheduleItem) => (i.ends_at ? +new Date(i.ends_at) : +new Date(i.starts_at) + HOUR);
  return { now: timed.filter((i) => +new Date(i.starts_at) <= t && end(i) > t), next: timed.filter((i) => +new Date(i.starts_at) > t).slice(0, 3) };
}
