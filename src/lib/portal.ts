/**
 * Sports registration lives in its own portal, on its own address, and nowhere on the public website.
 * PORTAL_URL is that address. Without it there is no portal at all, except on a developer's computer.
 */
export function portalUrl(): string | null {
  const v = process.env.PORTAL_URL?.trim();
  if (v) { try { return new URL(v).origin; } catch { return null; } }
  if (process.env.VITOPIA_BACKEND?.trim() !== "local") return null;
  const port = new URL(process.env.SITE_URL?.trim() || "http://localhost:3000").port;
  return `http://sports.localhost${port && `:${port}`}`;
}
export function isPortalHost(host: string | null): boolean {
  const u = portalUrl();
  return !!u && !!host && new URL(u).host === host.toLowerCase();
}
/** Where a portal address lives inside the app. Null means it does not belong to the portal. */
export const portalPath = (path: string) => (/^\/api\/digilocker(\/|$)/.test(path) ? path : `/portal${path === "/" ? "" : path}`);
export const isPortalOnly = (path: string) => /^\/(portal|api\/digilocker)(\/|$)/.test(path);
