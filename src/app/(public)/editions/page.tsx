import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";

export const metadata: Metadata = { title: "Previous editions", description: "Past editions of VITopia, the festival of VIT-AP University, Amaravati, year by year." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  return <><kit.PageHead site={site} title="Previous editions" rasa="raudra" /><div className="page"><kit.Editions site={site} editions={site.editions.filter((e) => e.id !== site.current?.id)} /></div></>;
}
