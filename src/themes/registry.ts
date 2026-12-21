import "server-only";
import type { ThemeSlug } from "@/lib/theme/definitions";
import type { ThemeKit } from "./types";
import { rangverse } from "./rangverse";
import { navarasa } from "./navarasa";
import { maya } from "./maya";

// These kits are server components: importing all three adds markup templates to the server, not JavaScript to the browser.
const REGISTRY: Record<ThemeSlug, ThemeKit> = { rangverse, navarasa, maya };
export const themeKit = (slug: ThemeSlug): ThemeKit => REGISTRY[slug];
