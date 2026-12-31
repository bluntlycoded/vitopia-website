import type { Metadata } from "next";
import { EventListing } from "@/components/shared/EventListing";
export const metadata: Metadata = { title: "All events", description: "All the events of VITopia 2027 in one list: sports and cultural stage events at VIT-AP University, Amaravati." };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <EventListing params={await searchParams} grouping={null} title="All events" rasa="veera" />;
}
