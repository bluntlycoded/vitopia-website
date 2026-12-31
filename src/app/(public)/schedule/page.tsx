import type { Metadata } from "next";
import { ScheduleFilter } from "@/components/shared/ScheduleFilter";
import { FestivalDays, festivalDays } from "@/components/shared/FestivalDays";
import { groupByDay } from "@/lib/content/queries";
import { getSite } from "@/lib/content/site";
import { formatIst } from "@/lib/time";
import { themeKit } from "@/themes/registry";
export const metadata: Metadata = { title: "Schedule", description: "The VITopia 2027 schedule, day by day: sports, cultural stage events and pro shows at VIT-AP University, Amaravati." };
const KINDS = { sports: "Sports", cultural: "Culturals", pro_show: "Pro shows", ceremony: "Ceremonies", other: "Other" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [site, sp] = [await getSite(), await searchParams];
  const { PageHead, Timetable, Notice } = themeKit(site.theme);
  const withItems = site.editions.filter((e) => site.schedule.some((s) => s.edition_id === e.id));
  const edition = withItems.find((e) => e.slug === sp.edition) ?? withItems[0];
  const items = site.schedule.filter((s) => s.edition_id === edition?.id);
  const days = groupByDay(items), timed = items.some((i) => !i.time_tba);   // until a time is set, nothing on the page speaks of times
  const shown = groupByDay(items.filter((i) => (!sp.kind || i.kind === sp.kind))).filter((d) => !sp.day || d.day === sp.day);
  // the festival's own days and their culturals and pro shows can be picked before anything is timed: they then say that it will come
  const fest = edition?.id === site.current?.id ? festivalDays(site) : null, open = fest?.days.filter((f) => !days.some((d) => d.day === f.day)) ?? [];
  const pills = [...days.map((d) => ({ day: d.day, first: d.first })), ...open].sort((a, b) => a.day.localeCompare(b.day));
  const has = new Set(items.map((i) => i.kind)), kinds = (Object.keys(KINDS) as (keyof typeof KINDS)[]).filter((k) => has.has(k) || (fest && (k === "cultural" || k === "pro_show"))).map((k) => ({ value: k, label: KINDS[k] }));
  const later = fest && open.length > 0 && sp.kind !== "sports" && (!sp.day || open.some((f) => f.day === sp.day)) ? <Notice title={`Main festival days: ${fest.main}`} body={`Detailed ${fest.short} cultural and pro-show timings will be published soon.`} /> : null;
  return <><PageHead site={site} title="Schedule" rasa="bhayanaka" lead={timed ? "All times are in Indian Standard Time." : "Every event by day and venue."} /><div className="page">
    {fest && <FestivalDays site={site} className="days-note" />}
    {edition && edition.id !== site.current?.id && <p className="archive-note">This is the {edition.name} schedule. The {site.current?.name} schedule has not been published yet.</p>}
    {edition ? <ScheduleFilter editions={withItems.map((e) => ({ value: e.slug, label: String(e.year) }))} days={pills.map((d) => ({ value: d.day, label: formatIst(d.first, "day") }))} kinds={kinds}>
      {shown.length > 0 && <Timetable site={site} days={shown} />}{later}{!shown.length && !later && <Notice title="Nothing on that day" body="Pick another day or show everything." />}</ScheduleFilter>
      : <Notice title="Schedule coming soon" body="It will be published here." />}
  </div></>;
}
