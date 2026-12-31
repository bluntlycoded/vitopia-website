import { FILES_HOST } from "./files";
/**
 * What a page may load. Each answer gets a fresh code (nonce), and only scripts that carry it run, so a script that someone manages to slip into
 * a page does nothing. The same goes for style sheets written into a page. Styles on single elements
 * stay allowed (style-src, which older browsers use for both): React and the animations set them all the time.
 */
export type Zone = "public" | "desk" | "vote";
export function csp(zone: Zone, o: { nonce: string; dev: boolean; supabase: string | null }): string {
  const { nonce, dev, supabase: db } = o, scripts = `'self' 'nonce-${nonce}'${dev ? " 'unsafe-eval'" : ""}`, ws = dev ? " ws:" : "";
  const rules: Record<string, string> = zone === "vote" ? {
    // Stricter than the main site: no other site may frame it, and the only outside script is Cloudflare's bot check.
    "default-src": "'none'", "script-src": `${scripts} https://challenges.cloudflare.com`, "img-src": `'self' data: blob:${db ? ` https://${db}` : ""}`, "font-src": "'self'",
    "connect-src": `'self' blob:${ws}`, "frame-src": "https://challenges.cloudflare.com", "frame-ancestors": "'none'", "base-uri": "'none'",
  } : {
    "default-src": "'self'", "script-src": scripts, "img-src": `'self' data: blob:${db ? ` https://${db}` : ""}`, "font-src": "'self' data:",
    "connect-src": `'self' blob: data:${db ? ` https://${db} wss://${db}` : ""}${ws}`, "frame-src": "'self'",
    "frame-ancestors": "'self'", // the Theme Manager shows previews of this same site
    "base-uri": "'self'",
  };
  if (FILES_HOST) for (const k of ["img-src", "connect-src"]) rules[k] = `${rules[k] ?? "'self' blob:"} ${FILES_HOST}`; // the website's own pictures and 3D parts (src/lib/files.ts)
  if (zone === "public") { // the home page's two films play through YouTube's player; the dashboard and the portal do not have them. Only its two script folders: other addresses there hand back whatever they are asked to, as a script
    rules["script-src"] += " https://www.youtube.com/iframe_api https://www.youtube.com/s/player/"; rules["frame-src"] += " https://www.youtube-nocookie.com https://www.youtube.com"; rules["img-src"] += " https://i.ytimg.com";
  }
  return Object.entries({ ...rules, "script-src-attr": "'none'", "style-src": "'self' 'unsafe-inline'", "style-src-elem": `'self' ${dev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`, "worker-src": "'self' blob:", "form-action": "'self'", "object-src": "'none'" }).map(([k, v]) => `${k} ${v}`).join("; ");
}
/** For files, which run nothing themselves. 3D workers still have to start from here. */
const more = FILES_HOST && ` ${FILES_HOST}`;
export const FILE_CSP = `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:${more}; connect-src 'self' blob: data:${more}; worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'; object-src 'none'`;
/** The final address, which search engines should leave out until the festival team says the site may be found. Empty this list then, and publish. */
const NOT_YET = ["vitopia.vitap.ac.in"];
/** True for preview, staging and test addresses, which search engines should leave out, and for the final one until it may be found. */
export const testAddress = (host: string | null) => { const h = (host ?? "").toLowerCase().split(":")[0]!; return NOT_YET.includes(h) || /\.(vercel\.app|amplifyapp\.com)$/.test(h) || /(test|staging|preview|sandbox)/.test(h.split(".").slice(0, -2).join(".")); };
/** The largest request each part takes. Pictures go only to the dashboard; everything else here is a short form. */
export const bodyLimit = (path: string) => (path.startsWith("/vitapadmins") ? 9 * 1024 * 1024 : path === "/api/view" ? 1024 : 64 * 1024);
