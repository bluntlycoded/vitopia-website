import { FALLBACK } from "@/lib/files";
import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import { EffectsRuntime } from "@/components/effects/EffectsRuntime";
import { ComingSoon } from "@/components/shared/ComingSoon";
import { KeepPictures } from "@/components/shared/KeepPictures";
import { Offline } from "@/components/shared/Offline";
import { SiteProvider, type SiteInfo } from "@/components/shared/SiteContext";
import { ThemeWatcher, ViewBeacon } from "@/components/shared/ThemeWatcher";
import { PageColour } from "@/components/shared/PageColour";
import { viewPass } from "@/lib/view-pass";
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
import "@/themes/maya/buttons.css";
import "@/themes/maya/phone.css";
import "@/themes/maya/dock.css";
import "@/themes/vx/stage.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { general, preview, current } = await getSite(), name = current?.name ?? general.siteName, path = (await headers()).get("x-vitopia-path");
  // absolute: the root layout would add the site's name a second time. The canonical address joins the copies of a page (other domains, filtered lists) into one
  return { title: { absolute: `${name} | VIT-AP University, Amaravati`, template: `%s | ${name}` }, ...(path && { alternates: { canonical: path } }), description: general.seoDescription, openGraph: { siteName: general.siteName, type: "website", locale: "en_IN", ...(path && { url: path }) }, twitter: { card: "summary_large_image" }, robots: preview ? { index: false } : { noimageindex: true } /* the photographs of people stay out of picture searches */ };
}
export async function generateViewport(): Promise<Viewport> {
  const s = await getSite();
  return { themeColor: resolveColors(s.theme, s.config).bg, width: "device-width", initialScale: 1 };
}
/** The first visit opens on the drone show's dawn sky: it covers the page from the first moment, until the home page's frame shows the same sky itself (OPENING in themes/vx/Home.tsx). */
const COVER = `try{if(!sessionStorage.getItem("vx:intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.dataset.vxCover=""}catch{}`;

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const site = await getSite();
  const { theme, config } = site;
  const kit = themeKit(theme);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const info: SiteInfo = { theme, version: site.themeVersion, content: site.contentVersion, live: site.live, base: site.base, preview: site.preview, config, smoothScroll: site.general.smoothScroll, realtime: backend() === "supabase" && url && key ? { url, key } : null, pass: site.preview || site.closed ? null : viewPass(), closed: site.closed };
  const vx = isVxHome(site), h = await headers(), atHome = h.get("x-vitopia-path") === "/", nonce = h.get("x-nonce") ?? undefined;
  if (site.closed) return <SiteProvider value={info}><PageColour colour="#1a0410" nonce={nonce} /><ComingSoon site={site} /><ThemeWatcher /></SiteProvider>;
  const image = config.backgroundMode === "image" && config.backgroundImage ? `url("${encodeURI(config.backgroundImage)}")` : "none";
  return (
    <SiteProvider value={info}>
      {/* first here and on the coming soon screen, so that it stays the same one when an open page goes from one to the other */}
      <PageColour colour={resolveColors(theme, config).bg} nonce={nonce} />
      {FALLBACK && <script nonce={nonce} dangerouslySetInnerHTML={{ __html: FALLBACK }} suppressHydrationWarning />}
      {theme === "maya" && MODE_BOOT && <script nonce={nonce} dangerouslySetInnerHTML={{ __html: MODE_BOOT }} suppressHydrationWarning />}
      {vx && atHome && <><script nonce={nonce} dangerouslySetInnerHTML={{ __html: COVER }} suppressHydrationWarning /><div className="vx-cover" aria-hidden /></>}
      <div data-theme={theme} data-texture={config.effects.texture || undefined} data-background={config.backgroundMode} className="site" style={{ ...themeTokens(theme, config), "--bg-image": image } as CSSProperties}>
        <a className="skip" href="#main">Skip to content</a>
        {site.preview && <p className="preview-flag" role="status">Preview of {THEMES[theme].name}. Visitors do not see this.</p>}
        <kit.Shell site={site}>{children}</kit.Shell>
        {vx && <><VxStage start={atHome} /><SongDock /></>}
        <EffectsRuntime /><KeepPictures /><Offline /><ThemeWatcher /><ViewBeacon />
      </div>
    </SiteProvider>
  );
}
