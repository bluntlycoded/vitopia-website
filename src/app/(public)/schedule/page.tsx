import type { Metadata } from "next";
import { ScheduleFilter } from "@/components/shared/ScheduleFilter";
import { groupByDay } from "@/lib/content/queries";
import { getSite } from "@/lib/content/site";
import { formatIst } from "@/lib/time";
import { themeKit } from "@/themes/registry";
export const metadata: Metadata = { title: "Schedule", description: "The VITopia programme, day by day and venue by venue." };
const KINDS = { sports: "Sports", cultural: "Culturals", pro_show: "Pro shows", ceremony: "Ceremonies", other: "Other" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [site, sp] = [await getSite(), await searchParams];
  const { PageHead, Timetable, Notice } = themeKit(site.theme);
  const withItems = site.editions.filter((e) => site.schedule.some((s) => s.edition_id === e.id));
  const edition = withItems.find((e) => e.slug === sp.edition) ?? withItems[0];
  const items = site.schedule.filter((s) => s.edition_id === edition?.id);
  const days = groupByDay(items), timed = items.some((i) => !i.time_tba);   // until a time is set, nothing on the page speaks of times
  const shown = groupByDay(items.filter((i) => (!sp.kind || i.kind === sp.kind))).filter((d) => !sp.day || d.day === sp.day);
  const kinds = [...new Set(items.map((i) => i.kind))].map((k) => ({ value: k, label: KINDS[k] }));
  return <><PageHead site={site} title="Schedule" rasa="bhayanaka" lead={timed ? "All times are in Indian Standard Time." : "Every event by day and venue."} /><div className="page">
    {edition && edition.id !== site.current?.id && <p className="archive-note">This is the {edition.name} schedule. The {site.current?.name} schedule has not been published yet.</p>}
    {edition ? <ScheduleFilter editions={withItems.map((e) => ({ value: e.slug, label: String(e.year) }))} days={days.map((d) => ({ value: d.day, label: formatIst(d.first, "day") }))} kinds={kinds}>
      {shown.length ? <Timetable site={site} days={shown} /> : <Notice title="Nothing on that day" body="Pick another day or show everything." />}</ScheduleFilter>
      : <Notice title="Schedule coming soon" body="It will be published here." />}
  </div></>;
}
