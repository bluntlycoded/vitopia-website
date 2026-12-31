import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { SiteLink } from "@/components/shared/SiteContext";
import { Photo } from "@/components/shared/bits";
import { CampusPlace } from "@/themes/vx/CampusPlace";
import { PLACES } from "@/themes/vx/server/pages.mjs";
import { isVxHome } from "@/themes/vx/when";
export const metadata: Metadata = { title: "Campus map", description: "Find your way around the VIT-AP University campus in Amaravati during VITopia 2027." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const { mapUrl, campusMapImage } = site.general;
  return <><kit.PageHead site={site} title="Campus map" rasa="shanta" /><div className="page">
    {isVxHome(site) && <section className="vx-campus"><iframe src="/vx-campus" title="The VIT-AP campus in 3D. Drag to look around, or pick a place to fly there." allow="fullscreen" />
      <CampusPlace places={PLACES} />
      <p>Built in Blender from OpenStreetMap footprints, roads and courts (© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>, ODbL), checked against Google Earth imagery. The stage, crowd and cars are illustrative.</p></section>}
    {campusMapImage ? <section className="sheet"><Photo media={{ id: "map", url: campusMapImage, alt: "Map of the VIT-AP campus showing festival venues", credit: "", width: 1600, height: 1100 }} sizes="90vw" /></section>
      : !isVxHome(site) && <kit.Notice title="Venue map coming soon" body="Use Google Maps to reach the campus gate." />}
    <div className="actions">{mapUrl && <a className="btn" href={mapUrl} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>}<SiteLink className="btn btn-quiet" href="/transportation">How to get here</SiteLink></div>
  </div></>;
}
