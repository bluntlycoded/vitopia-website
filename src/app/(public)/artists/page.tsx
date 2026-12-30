import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
export const metadata: Metadata = { title: "Artists", description: "Everyone who has played VITopia, year by year." };
export default async function Page() {
  const site = await getSite();
  const { PageHead, Lineup, Notice } = themeKit(site.theme);
  const years = site.editions.map((e) => ({ e, artists: site.artists.filter((a) => a.edition_id === e.id) })).filter((y) => y.artists.length || y.e.id === site.current?.id);
  return <><PageHead site={site} title="Artists" rasa="adbhuta" /><div className="page">
    {years.map(({ e, artists }) => <section key={e.id} className="year-block" id={e.slug}><h2>{e.name}</h2>{artists.length ? <Lineup site={site} artists={artists} /> : <Notice title="Line-up coming soon" body="Artists will be announced here." />}</section>)}
  </div></>;
}
