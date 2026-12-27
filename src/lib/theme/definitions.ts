/** Facts about each theme that both the server, the browser and the admin need. No components here. */
export const THEME_SLUGS = ["rangverse", "navarasa", "maya"] as const;
export type ThemeSlug = (typeof THEME_SLUGS)[number];
export const DEFAULT_THEME: ThemeSlug = "rangverse";
export const isThemeSlug = (v: unknown): v is ThemeSlug => THEME_SLUGS.includes(v as ThemeSlug);

export const COLOR_TOKENS = ["bg", "surface", "ink", "muted", "primary", "secondary", "accent", "highlight"] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number];
export const COLOR_LABELS: Record<ColorToken, string> = {
  bg: "Background", surface: "Panels", ink: "Text", muted: "Quiet text", primary: "Primary", secondary: "Secondary", accent: "Accent", highlight: "Highlight",
};
export const FONT_KEYS = ["shrikhand", "anek", "rozha", "mukta", "forum", "hind", "yatra", "laila", "lilita", "roboto"] as const;
export type FontKey = (typeof FONT_KEYS)[number];
export const FONT_LABELS: Record<FontKey, string> = {
  shrikhand: "Shrikhand", anek: "Anek Latin", rozha: "Rozha One", mukta: "Mukta", forum: "Forum", hind: "Hind", yatra: "Yatra One", laila: "Laila", lilita: "Lilita One", roboto: "Roboto Condensed",
};
export const EFFECTS = ["scene", "particles", "cursor", "transitions", "scroll", "loader", "texture"] as const;
export type Effect = (typeof EFFECTS)[number];
export const EFFECT_LABELS: Record<Effect, string> = {
  scene: "3D and shader scene", particles: "Floating particles", cursor: "Cursor trail", transitions: "Page transitions",
  scroll: "Scroll animation", loader: "Opening animation", texture: "Patterns and textures",
};
export interface ThemeDefinition {
  slug: ThemeSlug; name: string; colors: Record<ColorToken, string>; heading: FontKey; body: FontKey; /** The big title of a page, where it differs from the other headings. */ title?: FontKey; scheme: "light" | "dark";
}
export const THEMES: Record<ThemeSlug, ThemeDefinition> = {
  rangverse: {
    slug: "rangverse", name: "Rangverse", scheme: "dark", heading: "shrikhand", body: "anek",
    colors: { bg: "#16052D", surface: "#FFF5E1", ink: "#FFF5E1", muted: "#D9C3E8", primary: "#FF006E", secondary: "#3957FF", accent: "#FF8C00", highlight: "#FFE600" },
  },
  navarasa: {
    slug: "navarasa", name: "Navarasa", scheme: "dark", heading: "rozha", body: "mukta",
    colors: { bg: "#1B0F14", surface: "#F3E6CF", ink: "#FBF1DF", muted: "#DCC7AE", primary: "#E7A93B", secondary: "#B3121D", accent: "#1E7A5A", highlight: "#F6D27A" },
  },
  maya: {
    slug: "maya", name: "Maya", scheme: "dark", heading: "lilita", body: "roboto", title: "yatra",
    colors: { bg: "#090B25", surface: "#141742", ink: "#F1ECFF", muted: "#B4B4DC", primary: "#EBC36B", secondary: "#642BFF", accent: "#00E5D4", highlight: "#D946EF" },
  },
};
