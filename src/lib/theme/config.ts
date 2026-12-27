import { z } from "zod";
import { COLOR_TOKENS, EFFECTS, FONT_KEYS, THEMES, type ColorToken, type ThemeSlug } from "./definitions";

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a six-digit hex colour, like #FF006E");
const imageUrl = z.string().max(500).refine((v) => v === "" || v.startsWith("/media/") || v.startsWith("https://"), "Choose an image from the media library");
const effects = z.object(Object.fromEntries(EFFECTS.map((e) => [e, z.boolean().default(true)])) as Record<(typeof EFFECTS)[number], z.ZodDefault<z.ZodBoolean>>);

/** Everything an admin can change about a theme. Missing keys mean "use the theme's own default". */
export const themeConfigSchema = z.object({
  animationIntensity: z.number().min(0).max(1).default(1),
  particleDensity: z.number().min(0).max(1).default(0.7),
  performanceMode: z.enum(["auto", "high", "low"]).default("auto"),
  headingFont: z.enum(["default", ...FONT_KEYS]).default("default"),
  bodyFont: z.enum(["default", ...FONT_KEYS]).default("default"),
  headingScale: z.number().min(0.8).max(1.2).default(1),
  colors: z.partialRecord(z.enum(COLOR_TOKENS), hex).default({}),
  backgroundMode: z.enum(["scene", "gradient", "image"]).default("scene"),
  backgroundImage: imageUrl.default(""),
  heroAssets: z.array(z.object({ url: imageUrl, alt: z.string().max(200).default("") })).max(3).default([]),
  effects: effects.prefault({}),
});
export type ThemeConfig = z.infer<typeof themeConfigSchema>;
export const defaultThemeConfig = (): ThemeConfig => themeConfigSchema.parse({});

/** Stored settings may predate a schema change. A bad value must never take the public site down. */
export function readThemeConfig(raw: unknown): ThemeConfig {
  const r = themeConfigSchema.safeParse(raw ?? {});
  return r.success ? r.data : defaultThemeConfig();
}

const channel = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function luminance(color: string): number {
  const n = parseInt(color.slice(1), 16);
  return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
/** Near-black or white, whichever reads better on the given colour. */
export const readableOn = (color: string) => (contrast(color, "#14081F") >= contrast(color, "#FFFFFF") ? "#14081F" : "#FFFFFF");

export function resolveColors(slug: ThemeSlug, config: ThemeConfig): Record<ColorToken, string> {
  return { ...THEMES[slug].colors, ...config.colors };
}
/** CSS custom properties for the <html> element. Values are schema-checked, so they are safe to inline. */
export function themeTokens(slug: ThemeSlug, config: ThemeConfig): Record<string, string> {
  const def = THEMES[slug];
  const colors = resolveColors(slug, config);
  const font = (k: string, fallback: string) => `var(--font-${k === "default" ? fallback : k})`;
  const vars: Record<string, string> = {};
  for (const t of COLOR_TOKENS) { vars[`--${t}`] = colors[t]; vars[`--on-${t}`] = readableOn(colors[t]); }
  vars["--font-heading"] = font(config.headingFont, def.heading);
  vars["--font-title"] = font(config.headingFont, def.title ?? def.heading); // a heading font chosen in the dashboard is for the titles too
  vars["--font-body"] = font(config.bodyFont, def.body);
  vars["--heading-scale"] = String(config.headingScale);
  vars["--motion"] = String(config.animationIntensity);
  return vars;
}
