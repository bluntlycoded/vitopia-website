import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { SiteLink } from "@/components/shared/SiteContext";
import { Photo } from "@/components/shared/bits";
export const metadata: Metadata = { title: "Campus map", description: "Find your way around the VIT-AP campus." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const { mapUrl, campusMapImage } = site.general;
  return <><kit.PageHead site={site} title="Campus map" rasa="shanta" lead="VIT-AP University, Amaravati, Andhra Pradesh." /><div className="page">
    {campusMapImage ? <section className="sheet"><Photo media={{ id: "map", url: campusMapImage, alt: "Map of the VIT-AP campus showing festival venues", credit: "", width: 1600, height: 1100 }} sizes="90vw" /></section>
      : <kit.Notice title="The venue map is being drawn" body="It will show every stage, court and food stall. Until then, Google Maps takes you to the gate." />}
    <div className="actions">{mapUrl && <a className="btn" href={mapUrl} target="_blank" rel="noopener">Open in Google Maps</a>}<SiteLink className="btn btn-quiet" href="/transportation">How to get here</SiteLink></div>
  </div></>;
}
