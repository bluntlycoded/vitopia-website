import { z } from "zod";
import { MENU_PAGES } from "@/lib/navigation";
import { isSafeLink } from "@/lib/validation/portal-url";

const link = z.string().trim().max(500).refine(isSafeLink, "Use an https:// link or a path on this site");
export const homepageSchema = z.object({
  heroTitle: z.string().trim().min(1).max(40).default("VITopia"),
  heroLead: z.string().trim().max(300).default(""),
  primaryLabel: z.string().trim().min(1).max(40).default("See the events"),
  aboutTitle: z.string().trim().max(120).default("About VITopia"),
  aboutBody: z.string().trim().max(2000).default(""),
  showCountdown: z.boolean().default(true), showSports: z.boolean().default(true), showCulturals: z.boolean().default(true),
  showArtists: z.boolean().default(true), showEditions: z.boolean().default(true), showGallery: z.boolean().default(true), showMerch: z.boolean().default(true),
  /** The sponsors on the home page and on their own page, which says "Will be announced soon" until then. A new name for the older showSponsors, which only knew the front page, so that sponsors stay hidden until somebody shows them. */
  sponsorsShown: z.boolean().default(false),
});
export const generalSchema = z.object({
  siteName: z.string().trim().min(1).max(60).default("VITopia"),
  seoDescription: z.string().trim().max(300).default("The annual international sports and cultural festival of VIT-AP University, Amaravati."),
  liveMode: z.enum(["auto", "on", "off"]).default("auto"),
  smoothScroll: z.boolean().default(true),
  instagram: link.default(""), facebook: link.default(""), linkedin: link.default(""), x: link.default(""), youtube: link.default(""),
  universityUrl: link.default("https://vitap.ac.in/"), mapUrl: link.default(""), rulebookUrl: link.default(""), campusMapImage: link.default(""),
});
/** Which pages the menus name. A page that is new, or was never switched, is in them. */
export const menuSchema = z.object(Object.fromEntries(MENU_PAGES.map((p) => [p.key, z.boolean().default(true)])));
export type Homepage = z.infer<typeof homepageSchema>;
export type General = z.infer<typeof generalSchema>;
export const SETTINGS = { homepage: homepageSchema, general: generalSchema, menu: menuSchema } as const;
