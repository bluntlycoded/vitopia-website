import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { SiteLink } from "@/components/shared/SiteContext";
export const metadata: Metadata = { title: "Gallery", description: "Photographs from VITopia." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const years = site.editions.map((e) => ({ e, items: site.gallery.filter((g) => g.edition_id === e.id) })).filter((y) => y.items.length);
  return <><kit.PageHead site={site} title="Gallery" rasa="bibhatsa" lead="Mud, sweat, stage lights and smudged make-up." /><div className="page">
    {years.length ? years.map(({ e, items }) => <section key={e.id} className="year-block"><h2>{e.name}</h2><kit.Gallery site={site} items={items} /></section>)
      : <kit.Notice title="Photographs are on their way" body="We only publish pictures we have permission to use. Until then, look back through the years." action={<SiteLink className="btn" href="/editions">Previous editions</SiteLink>} />}
  </div></>;
}
