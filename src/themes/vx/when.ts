import type { Site } from "@/lib/content/site";

/**
 * While Maya is the active theme, visitors get the home page kept in vendor/vitopia-home (src/themes/vx/Home.tsx).
 * Theme previews and the other themes keep their own home pages.
 */
export const isVxHome = (site: Site) => !site.preview && site.theme === "maya";
