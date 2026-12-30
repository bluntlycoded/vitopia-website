import type { Metadata } from "next";
import { EventListing } from "@/components/shared/EventListing";
import { VasudaikamPhotos } from "@/components/shared/PastPhotos";
export const metadata: Metadata = { title: "Cultural prime events", description: "Dance, music, fashion, comedy and street theatre battles at VITopia." };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <EventListing params={await searchParams} grouping={"cultural_prime"} title="Culturals" note="Registration is for both internal and external participants." rasa="shringara" after={<VasudaikamPhotos />} />;
}
