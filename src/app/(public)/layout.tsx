import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import { EffectsRuntime } from "@/components/effects/EffectsRuntime";
import { Offline } from "@/components/shared/Offline";
import { SiteProvider, type SiteInfo } from "@/components/shared/SiteContext";
import { ThemeWatcher, ViewBeacon } from "@/components/shared/ThemeWatcher";
import { getSite } from "@/lib/content/site";
import { backend } from "@/lib/env";
import { resolveColors, themeTokens } from "@/lib/theme/config";
import { THEMES } from "@/lib/theme/definitions";
import { MODE_BOOT } from "@/lib/theme/mode";
import { themeKit } from "@/themes/registry";
import { headers } from "next/headers";
import { isVxHome } from "@/themes/vx/when";
import { SongDock, VxStage } from "@/themes/vx/Stage";
import "@/components/shared/shared.css";
import "@/themes/rangverse/styles.css";
import "@/themes/navarasa/styles.css";
import "@/themes/maya/styles.css";
import "@/themes/maya/light.css";
import "@/themes/vx/stage.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { general, preview } = await getSite(), path = (await headers()).get("x-vitopia-path");
  // absolute: the root layout would add the site's name a second time. The canonical address joins the copies of a page (other domains, filtered lists) into one
  return { title: { absolute: `${general.siteName}, VIT-AP University`, template: `%s | ${general.siteName}` }, ...(path && { alternates: { canonical: path } }), description: general.seoDescription, openGraph: { siteName: general.siteName, type: "website", locale: "en_IN" }, twitter: { card: "summary_large_image" }, ...(preview && { robots: { index: false } }) };
}
export async function generateViewport(): Promise<Viewport> {
  const s = await getSite();
  return { themeColor: resolveColors(s.theme, s.config).bg, width: "device-width", initialScale: 1 };
}
/** The first visit opens on the drone show's dawn sky: it covers the page from the first moment, until the home page's frame shows the same sky itself (OPENING in themes/vx/Home.tsx). */
const COVER = `try{if(!sessionStorage.getItem("vx:intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){const r=document.documentElement;r.dataset.vxCover="";r.style.setProperty("--hover",-(Date.now()%2400)+"ms")}}catch{}`;

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const site = await getSite();
  const { theme, config } = site;
  const kit = themeKit(theme);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const info: SiteInfo = { theme, version: site.themeVersion, content: site.contentVersion, live: site.live, base: site.base, preview: site.preview, config, smoothScroll: site.general.smoothScroll, realtime: backend() === "supabase" && url && key ? { url, key } : null };
  const vx = isVxHome(site), h = await headers(), atHome = h.get("x-vitopia-path") === "/", nonce = h.get("x-nonce") ?? undefined;
  const image = config.backgroundMode === "image" && config.backgroundImage ? `url("${encodeURI(config.backgroundImage)}")` : "none";
  return (
    <SiteProvider value={info}>
      <style>{`html{background:${resolveColors(theme, config).bg}}`}</style>
      {theme === "maya" && MODE_BOOT && <script nonce={nonce} dangerouslySetInnerHTML={{ __html: MODE_BOOT }} suppressHydrationWarning />}
      {vx && atHome && <><script nonce={nonce} dangerouslySetInnerHTML={{ __html: COVER }} suppressHydrationWarning /><div className="vx-cover" aria-hidden /><link rel="preload" as="image" href="/art/drone-wide.webp" media="(min-aspect-ratio: 27/20)" fetchPriority="high" /><link rel="preload" as="image" href="/art/drone-tall.webp" media="not all and (min-aspect-ratio: 27/20)" fetchPriority="high" /></>}
      <div data-theme={theme} data-texture={config.effects.texture || undefined} data-background={config.backgroundMode} className="site" style={{ ...themeTokens(theme, config), "--bg-image": image } as CSSProperties}>
        <a className="skip" href="#main">Skip to content</a>
        {site.preview && <p className="preview-flag" role="status">Preview of {THEMES[theme].name}. Visitors do not see this.</p>}
        <kit.Shell site={site}>{children}</kit.Shell>
        {vx && <><VxStage start={atHome} /><SongDock /></>}
        <EffectsRuntime /><Offline /><ThemeWatcher /><ViewBeacon />
      </div>
    </SiteProvider>
  );
}
