import type { Metadata } from "next";
import { EventListing } from "@/components/shared/EventListing";
export const metadata: Metadata = { title: "Cultural non-prime events", description: "Informal cultural events at VITopia." };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <EventListing params={await searchParams} grouping={"cultural_non_prime"} title="Cultural non-prime events" rasa="hasya" lead="The informal side of the festival, alongside the headline battles." />;
}
