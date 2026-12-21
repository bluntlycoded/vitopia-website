import type { Metadata } from "next";
import { EventListing } from "@/components/shared/EventListing";
export const metadata: Metadata = { title: "Cultural prime events", description: "Dance, music, fashion, comedy and street theatre battles at VITopia." };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <EventListing params={await searchParams} grouping={"cultural_prime"} title="Cultural prime events" rasa="shringara" lead="The headline battles: dance, music, fashion, comedy and street theatre." />;
}
