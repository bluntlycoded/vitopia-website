import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { getSite } from "@/lib/content/site";
import { VxCampus, isVxHome } from "@/themes/vx/Home";

export const metadata: Metadata = { title: "The campus in 3D", robots: { index: false, follow: true } };
// its light and dark switch sets this colour
export const viewport: Viewport = { themeColor: "#243143", width: "device-width", initialScale: 1 };

/** Their 3D campus, shown in a frame on /campus-map. */
export default async function Page() {
  const site = await getSite();
  if (site.closed || !isVxHome(site)) redirect("/campus-map");
  return <VxCampus site={site} />;
}
