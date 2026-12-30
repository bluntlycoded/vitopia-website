import type { Metadata } from "next";
import { EventListing } from "@/components/shared/EventListing";
import { FestivalDays } from "@/components/shared/FestivalDays";
import { getSite } from "@/lib/content/site";
export const metadata: Metadata = { title: "Sports", description: "Team sports, racquet sports, track and field, power lifting, martial arts and yoga at VITopia." };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <EventListing params={await searchParams} grouping={"sports"} title="Sports" rasa="veera" extra={<FestivalDays site={await getSite()} className="days-note" />} />;
}
