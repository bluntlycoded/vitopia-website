import type { ReactNode } from "react";
import { SiteProvider, type SiteInfo } from "@/components/shared/SiteContext";
import { getSite } from "@/lib/content/site";
import "@/components/shared/shared.css";
import "@/themes/maya/styles.css";
import "@/themes/maya/light.css";
import "@/themes/maya/buttons.css";
import "@/themes/maya/phone.css";

export const dynamic = "force-dynamic";

/** The home page on its own, for the frame the site lays over itself on "/" (src/themes/vx/Stage.tsx). */
export default async function FrameLayout({ children }: { children: ReactNode }) {
  const site = await getSite();
  const info: SiteInfo = { theme: site.theme, version: site.themeVersion, content: site.contentVersion, live: site.live, base: site.base, preview: site.preview, config: site.config, smoothScroll: site.general.smoothScroll, realtime: null };
  return <SiteProvider value={info}>{children}</SiteProvider>;
}
