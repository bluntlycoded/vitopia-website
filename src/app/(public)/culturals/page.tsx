import type { Metadata } from "next";
import { getSite, programmeEvents } from "@/lib/content/site";
import { filterEvents } from "@/lib/content/queries";
import { CulturalsOpening } from "@/components/openings/CulturalsOpening";
import { festivalDays } from "@/components/shared/FestivalDays";
import { EventListing } from "@/components/shared/EventListing";
import { VasudaikamPhotos } from "@/components/shared/PastPhotos";
export const metadata: Metadata = { title: "Cultural stage events", description: "Dance, music, fashion, comedy and street theatre at VITopia 2027: the cultural stage events of VIT-AP University, Amaravati." };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const site = await getSite(), days = festivalDays(site), stage = filterEvents(programmeEvents(site), site.categories, "cultural_prime", {});
  const numbers: [string, string][] = [[String(stage.length), "stage events"], [String(new Set(stage.map((e) => e.category_id)).size), "categories"], ...(days ? [[String(days.days.length), "days"] as [string, string]] : [])];
  return <EventListing params={await searchParams} grouping={"cultural_prime"} title="Culturals" head={<CulturalsOpening dates={days?.main ?? null} numbers={numbers} />} note={<><p>Register through the events page</p><dl><div><dt>Internal participants</dt><dd>TBA</dd></div><div><dt>External participants</dt><dd>Fee applies</dd></div></dl></>} rasa="shringara" after={<VasudaikamPhotos />} />;
}
