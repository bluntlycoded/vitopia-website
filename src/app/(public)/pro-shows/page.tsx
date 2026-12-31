import type { Metadata } from "next";
import { SiteLink } from "@/components/shared/SiteContext";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { RegisterLink } from "@/components/shared/bits";
import { ShowsOpening } from "@/components/openings/ShowsOpening";
import { festivalDays } from "@/components/shared/FestivalDays";
import { ShowPhotos } from "@/components/shared/PastPhotos";
export const metadata: Metadata = { title: "Pro shows", description: "Pro shows at VITopia 2027, the festival of VIT-AP University, Amaravati: the main stage nights, and the artists who have played here." };
export default async function Page() {
  const site = await getSite();
  const { Lineup, Notice } = themeKit(site.theme);
  const { current } = site;
  const upcoming = site.artists.filter((a) => a.edition_id === current?.id);
  const last = site.editions.find((e) => e.id !== current?.id && site.artists.some((a) => a.edition_id === e.id));
  return <><ShowsOpening dates={festivalDays(site)?.main ?? null} /><div className="page">
    {upcoming.length ? <section className="year-block"><h2>{current!.name}</h2><Lineup site={site} artists={upcoming} /><RegisterLink site={site} /></section>
      : <Notice title={`${current?.name ?? "The next"} line-up coming soon`} body="Artists will be announced here." action={<SiteLink className="btn btn-quiet" href="/artists">See past artists</SiteLink>} />}
    {last && <section className="year-block past-show"><h2>Last time, at {last.name}</h2><Lineup site={site} artists={site.artists.filter((a) => a.edition_id === last.id)} /></section>}
    <ShowPhotos site={site} />
  </div></>;
}
