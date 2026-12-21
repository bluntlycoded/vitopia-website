import type { Metadata } from "next";
import { EventListing } from "@/components/shared/EventListing";
export const metadata: Metadata = { title: "All events", description: "Every sports and cultural event at VITopia." };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <EventListing params={await searchParams} grouping={null} title="All events" rasa="veera" lead="Search everything on the programme, then save what you want to see." />;
}
