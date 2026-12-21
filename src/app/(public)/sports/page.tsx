import type { Metadata } from "next";
import { EventListing } from "@/components/shared/EventListing";
export const metadata: Metadata = { title: "Sports", description: "Team sports, racquet sports, track and field, and power lifting at VITopia." };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <EventListing params={await searchParams} grouping={"sports"} title="Sports" rasa="veera" lead="Bring a squad or turn up on your own. Pitch, court, track and platform." />;
}
