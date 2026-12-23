/**
 * Sports registration is a portal of its own that the public website never links to.
 * PORTAL_URL is its full address. Both of these work:
 *   https://sports.example.edu            an address of its own
 *   https://example.edu/some-private-name  a page address on the main website
 * Without PORTAL_URL there is no portal at all, except on a developer's computer.
 */
export function portalUrl(): string | null {
  const v = process.env.PORTAL_URL?.trim();
  if (v) {
    try { const u = new URL(v), path = u.pathname.replace(/\/+$/, ""); return /^https?:$/.test(u.protocol) && /^(\/[\w-]+)*$/.test(path) ? u.origin + path : null; } catch { return null; }
  }
  if (process.env.VITOPIA_BACKEND?.trim() !== "local") return null;
  return `${new URL(process.env.SITE_URL?.trim() || "http://localhost:3000").origin}/sportsportal`;
}
const base = () => { const u = portalUrl(); return u ? new URL(u).pathname.replace(/\/$/, "") : ""; };
/** The address of one of the portal's own pages, for links inside the portal. */
export const at = (path: string) => (path === "/" ? base() || "/" : base() + path);
/** The part of the address after the portal's own, or null when the request is not for the portal. */
export function insidePortal(host: string | null, path: string): string | null {
  const u = portalUrl();
  if (!u || !host || new URL(u).host !== host.toLowerCase()) return null;
  const b = base();
  if (path !== b && !path.startsWith(b + "/")) return null;
  return path.slice(b.length) || "/";
}
/** Where a portal page lives inside the app. */
export const portalPath = (path: string) => (/^\/api\/digilocker(\/|$)/.test(path) ? path : `/portal${path === "/" ? "" : path}`);
export const isPortalOnly = (path: string) => /^\/(portal|api\/digilocker)(\/|$)/.test(path);
