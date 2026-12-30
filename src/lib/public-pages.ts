/**
 * Every address the public website answers. The proxy sends all others to one and the same "not found" page, whatever they are, so the answer
 * does not tell a private address from a made-up one. The page counter takes only what is listed here. tests/unit/pages.test.ts compares this with the folders.
 */
export const PAGES = ["/", "/about", "/accommodation", "/artists", "/campus-map", "/contact", "/culturals", "/editions", "/events", "/faqs", "/gallery", "/itinerary", "/merchandise", "/non-prime", "/privacy", "/pro-shows", "/registration", "/rule-book", "/schedule", "/sponsors", "/sports", "/team", "/transportation"] as const;
/** Pages with one entry each, named by its short name. */
const ENTRY = /^\/(events|editions)\/([a-z0-9][a-z0-9-]{0,99})$/;
/** Not pages of their own, but answered: the frames of the home page and the map, and what the pages call. */
const SERVED = /^\/(vx-home|vx-campus|api\/(view|theme-state)|auth\/(confirm|google\/done)|go\/register(\/[^/]*)*|radio\/updates\.json|robots\.txt|sitemap\.xml|opengraph-image[\w-]*|\.well-known\/(security|security-policy)\.txt)$/;
/** Folders of public/, whose files are given out as they are. */
export const FILES = ["art", "brand", "campus3d", "song", "vote", "vx"] as const;
const FILE = new RegExp(`^/(${FILES.join("|")}|media|_next)/`), known = new Set<string>(PAGES);
const bare = (path: string) => (path.length > 1 ? path.replace(/\/$/, "") : path);

export type Page = { path: string; entry: { of: "events" | "editions"; slug: string } | null };
/** The page at this address, or null. Whether an entry is published only the database knows. */
export function pageAt(path: string): Page | null {
  if (known.has(path)) return { path, entry: null };
  const m = ENTRY.exec(path);
  return m ? { path, entry: { of: m[1] as "events" | "editions", slug: m[2]! } } : null;
}
export const isServed = (path: string) => { const p = bare(path); return known.has(p) || /^\/(events|editions)\/[^/]+$/.test(p) || SERVED.test(p) || FILE.test(path); };
