/** The dashboard's private address. Its pages live in src/app/admin, which the proxy serves here and nowhere else.
 *  The folder keeps a plain name on purpose: Next.js lists folder names inside its public "not found" page. */
const AT = "/vitapadmins", at = (base: string, path: string) => path === base || path.startsWith(`${base}/`);
/** The page's real path when this is a dashboard address, or null. */
export const insideAdmin = (path: string) => (at(AT, path) ? `/admin${path.slice(AT.length)}` : null);
export const isAdminOnly = (path: string) => at("/admin", path);
