import type { Metadata } from "next";
import { EventListing } from "@/components/shared/EventListing";
export const metadata: Metadata = { title: "VITopia Carnival", description: "VITopia Carnival: One Spectrum. Endless Experiences. The informal events of VITopia 2027 at VIT-AP University, Amaravati." };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <EventListing params={await searchParams} grouping={"cultural_non_prime"} title="VITopia Carnival" lead={<b className="tagline">One Spectrum. Endless Experiences</b>} rasa="hasya" />;
}
