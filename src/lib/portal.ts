import { ownAddress } from "./address";
/** Sports registration is a portal of its own that the public website never links to. PORTAL_URL is its full address. */
const portal = ownAddress("PORTAL_URL", "/sportsportal");
export const portalUrl = portal.url, at = portal.at, insidePortal = portal.inside;
/** Where a portal page lives inside the app. */
export const portalPath = (path: string) => (/^\/api\/digilocker(\/|$)/.test(path) ? path : `/portal${path === "/" ? "" : path}`);
export const isPortalOnly = (path: string) => /^\/(portal|api\/digilocker)(\/|$)/.test(path);
