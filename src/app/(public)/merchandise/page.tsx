import type { Metadata } from "next";
import { MerchShelf, MerchTeaser } from "@/components/shared/Merch";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";

export const metadata: Metadata = { title: "Merchandise", description: "Official VITopia merchandise." };
export default async function Page() {
  const site = await getSite(), kit = themeKit(site.theme), items = site.merch.filter((m) => m.edition_id === site.current?.id);
  return <><kit.PageHead site={site} title="Merchandise" rasa="hasya" lead={items.length ? "Wear it home." : undefined} /><div className="page">
    {items.length ? <MerchShelf site={site} items={items} /> : <MerchTeaser edition={site.current?.name} />}
  </div></>;
}
