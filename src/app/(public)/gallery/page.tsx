import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { KeepPhotos } from "@/components/shared/KeepPhotos";
import { PastGallery } from "@/components/shared/PastPhotos";
export const metadata: Metadata = { title: "Gallery", description: "Photographs from past editions of VITopia: sports, culturals and pro shows at VIT-AP University, Amaravati." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const years = site.editions.map((e) => ({ e, items: site.gallery.filter((g) => g.edition_id === e.id) })).filter((y) => y.items.length);
  return <><kit.PageHead site={site} title="Gallery" rasa="bibhatsa" /><KeepPhotos className="page bubbles">
    {years.length ? years.map(({ e, items }) => <section key={e.id} className="year-block"><h2>{e.name}</h2><kit.Gallery site={site} items={items} /></section>)
      : <section className="year-block"><h2>VITopia 2026</h2><PastGallery /></section>}
  </KeepPhotos></>;
}
