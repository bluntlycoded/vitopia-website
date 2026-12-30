import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import type { Artist, Edition } from "@/types/content";
import { themeKit } from "@/themes/registry";
import { YearPicker } from "@/components/shared/YearPicker";
export const metadata: Metadata = { title: "Artists", description: "Everyone who has played VITopia, year by year." };
export default async function Page() {
  const site = await getSite();
  const { PageHead, Lineup, Notice } = themeKit(site.theme);
  const { current } = site;
  // an edition without a line-up of its own shows the names from its highlights, as its page does ("Akash Gupta, comedy show"); its sports guests are not performers
  const fromHighlights = (e: Edition): Artist[] => e.highlights.split(/\r?\n/).map((h) => h.trim()).filter((h) => h && !/\bsports?\b|\brally\b/i.test(h)).map((h, i) => { const [name, ...role] = h.split(/,\s*/), slug = `${e.slug}-${i + 1}`; return { id: slug, slug, name: name!, role: role.join(", "), edition_id: e.id, day_number: null, is_headliner: false, is_revealed: true, reveal_at: null, image_id: null } as unknown as Artist; });
  const years = site.editions.map((e) => { const own = site.artists.filter((a) => a.edition_id === e.id); return { e, artists: own.length || e.id === current?.id ? own : fromHighlights(e) }; }).filter((y) => y.artists.length).sort((a, b) => b.e.year - a.e.year);
  return <><PageHead site={site} title="Artists" rasa="adbhuta" /><div className="page">
    {current && !years.some((y) => y.e.id === current.id) && <section className="year-block" id={current.slug}><h2>{current.name}</h2><Notice title="Line-up coming soon" body="Artists will be announced here." /></section>}
    <YearPicker years={years.map(({ e, artists }) => ({ id: e.slug, year: e.year, name: e.name, body: <Lineup site={site} artists={artists} /> }))} />
  </div></>;
}
