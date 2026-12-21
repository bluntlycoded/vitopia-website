export const PORTAL_HOST = "events.vitap.ac.in";
export const PORTAL_HOME = `https://${PORTAL_HOST}/`;

/** Accepts only https links on the official Events Portal. Returns the normalised URL or null. */
export function parsePortalUrl(input: string | null | undefined): string | null {
  if (!input) return null;
  const raw = input.trim();
  if (/[\s\\]/.test(raw)) return null;
  let url: URL;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== "https:" || url.hostname !== PORTAL_HOST || url.port || url.username || url.password) return null;
  return url.toString();
}
/** Links staff can type into content: https, mailto-free, or a path on this site. */
export function isSafeLink(input: string): boolean {
  if (input === "") return true;
  if (/^\/(?![/\\])/.test(input)) return true;
  try { return new URL(input).protocol === "https:"; } catch { return false; }
}
