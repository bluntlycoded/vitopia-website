import type { Site } from "@/lib/content/site";
import { formatIst, formatRange, istDay } from "@/lib/time";

/** The festival's own days (19 to 21 February 2027) and the sports played before them, both from the dashboard: nothing here is written by hand. */
export function festivalDays(site: Site) {
  const e = site.current; if (!e?.starts_at || !e.dates_confirmed) return null;
  const days: { day: string; first: string }[] = [], last = istDay(e.ends_at ?? e.starts_at);
  for (let t = +new Date(e.starts_at); istDay(new Date(t).toISOString()) <= last && days.length < 14; t += 86_400_000) days.push({ day: istDay(new Date(t).toISOString()), first: new Date(t).toISOString() });
  const sports = site.schedule.filter((s) => s.edition_id === e.id && s.kind === "sports"), from = sports.map((s) => s.starts_at).sort()[0], to = sports.map((s) => s.ends_at ?? s.starts_at).sort().at(-1);
  return { days, main: formatRange(e.starts_at, e.ends_at), short: `${Number(days[0]!.day.slice(8))} to ${formatIst(days.at(-1)!.first, "dayMonth")}`, sports: from && to && istDay(from) < days[0]!.day ? formatRange(from, to) : null, from: from ?? null, to: to ?? null };
}
/** One line that tells the two apart, on the pages that speak of dates. */
export function FestivalDays({ site, className }: { site: Site; className?: string }) {
  const f = festivalDays(site); if (!f?.sports) return null;
  return <p className={className}>Pre-festival sports run from <b>{f.sports}</b>. The main festival days, with the culturals and pro shows, are <b>{f.main}</b>.</p>;
}
