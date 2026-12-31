import type { Metadata } from "next";
import { EventListing } from "@/components/shared/EventListing";
import { festivalDays } from "@/components/shared/FestivalDays";
import { SportsOpening } from "@/components/openings/SportsOpening";
import { getSite } from "@/lib/content/site";
export const metadata: Metadata = { title: "Sports events", description: "Every sport at VITopia 2027, VIT-AP University, Amaravati: team sports, racquet sports, track and field, power lifting, martial arts, yoga and more." };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const site = await getSite();
  return <EventListing params={await searchParams} grouping={"sports"} title="Sports" rasa="veera" head={<SportsOpening dates={festivalDays(site)?.sports ?? null} />} />;
}
