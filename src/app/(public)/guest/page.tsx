import type { Metadata } from "next";
import { SiteLink } from "@/components/shared/SiteContext";
import { getSite } from "@/lib/content/site";
import { GuestMore } from "@/themes/maya/GuestMore";
import { GuestReveal } from "@/themes/maya/GuestReveal";
import { themeKit } from "@/themes/registry";

export const metadata: Metadata = { title: "Who is the guest?", description: "The guest of the next VITopia, revealed here." };
export default async function Page() {
  const site = await getSite(), { current } = site, kit = themeKit(site.theme);
  const guests = site.artists.filter((a) => a.edition_id === current?.id && a.is_revealed).sort((a, b) => Number(b.is_headliner) - Number(a.is_headliner)).slice(0, 4).map((a) => a.name);
  // the walk through the gates is drawn with Maya's own styles; the other designs say the same in their usual notice
  if (site.theme === "maya" && site.homepage.showArtists && current) return <><GuestReveal guests={guests} /><GuestMore site={site} open={!guests.length} /></>;
  return <><kit.PageHead site={site} title="Who is the guest?" rasa="adbhuta" /><div className="page">
    <kit.Notice title={guests.length ? guests.join(", ") : "Coming soon"} body={guests.length ? `At ${current?.name}.` : "The name will be revealed here."} action={<SiteLink className="btn btn-quiet" href="/artists">{guests.length ? "Meet the artists" : "See who played before"}</SiteLink>} />
  </div></>;
}
