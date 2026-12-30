import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { YearPicker } from "@/components/shared/YearPicker";
export const metadata: Metadata = { title: "Artists", description: "Everyone who has played VITopia, year by year." };
export default async function Page() {
  const site = await getSite();
  const { PageHead, Lineup, Notice } = themeKit(site.theme);
  const { current } = site;
  const years = site.editions.map((e) => ({ e, artists: site.artists.filter((a) => a.edition_id === e.id) })).filter((y) => y.artists.length).sort((a, b) => b.e.year - a.e.year);
  return <><PageHead site={site} title="Artists" rasa="adbhuta" /><div className="page">
    {current && !years.some((y) => y.e.id === current.id) && <section className="year-block" id={current.slug}><h2>{current.name}</h2><Notice title="Line-up coming soon" body="Artists will be announced here." /></section>}
    <YearPicker years={years.map(({ e, artists }) => ({ id: e.slug, year: e.year, name: e.name, body: <Lineup site={site} artists={artists} /> }))} />
  </div></>;
}
