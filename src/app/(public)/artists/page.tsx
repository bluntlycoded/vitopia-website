import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import type { Artist, Edition } from "@/types/content";
import { themeKit } from "@/themes/registry";
export const metadata: Metadata = { title: "Artists", description: "Everyone who has played VITopia, year by year, on the main stage of VIT-AP University, Amaravati." };
export default async function Page() {
  const site = await getSite();
  const { PageHead, Lineup, Notice } = themeKit(site.theme);
  // an edition without a line-up of its own shows the names from its highlights, as its page does ("Akash Gupta, comedy show"); its sports guests are not performers
  const fromHighlights = (e: Edition): Artist[] => e.highlights.split(/\r?\n/).map((h) => h.trim()).filter((h) => h && !/\bsports?\b|\brally\b/i.test(h)).map((h, i) => { const [name, ...role] = h.split(/,\s*/), slug = `${e.slug}-${i + 1}`; return { id: slug, slug, name: name!, role: role.join(", "), edition_id: e.id, day_number: null, is_headliner: false, is_revealed: true, reveal_at: null, image_id: null } as unknown as Artist; });
  const years = site.editions.map((e) => { const own = site.artists.filter((a) => a.edition_id === e.id); return { e, artists: own.length || e.id === site.current?.id ? own : fromHighlights(e) }; }).filter((y) => y.artists.length || y.e.id === site.current?.id);
  return <><PageHead site={site} title="Artists" rasa="adbhuta" /><div className="page">
    {years.map(({ e, artists }) => <section key={e.id} className="year-block" id={e.slug}><h2>{e.name}</h2>{artists.length ? <Lineup site={site} artists={artists} /> : <Notice title="Line-up coming soon" body="Artists will be announced here." />}</section>)}
  </div></>;
}
