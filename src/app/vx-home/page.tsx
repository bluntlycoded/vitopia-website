import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { getSite } from "@/lib/content/site";
import { VxHome, isVxHome } from "@/themes/vx/Home";

export const metadata: Metadata = { title: "VITopia 2027", robots: { index: false, follow: true, indexifembedded: true } /* never a result of its own, but its words count for the home page around it */ };
// its light and dark switch sets this colour
export const viewport: Viewport = { themeColor: "#243143", width: "device-width", initialScale: 1 };

export default async function Page() {
  const site = await getSite();
  if (site.closed || !isVxHome(site)) redirect("/");
  return <VxHome site={site} />;
}
