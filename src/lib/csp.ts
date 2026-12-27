/**
 * What a page may load. Each answer gets a fresh code (nonce), and only scripts that carry it run, so a script that someone manages to slip into
 * a page does nothing. On the public site and the dashboard, what those scripts load themselves may run too ('strict-dynamic'), and browsers that know this no longer
 * go by addresses at all; the addresses stay for older ones. Styles still allow inline ones: React and the animations set them on elements all the time.
 */
export type Zone = "public" | "desk" | "vote";
export function csp(zone: Zone, o: { nonce: string; dev: boolean; supabase: string | null }): string {
  const { nonce, dev, supabase: db } = o, scripts = `'self' 'nonce-${nonce}'${zone === "vote" ? "" : " 'strict-dynamic'"}${dev ? " 'unsafe-eval'" : ""}`, ws = dev ? " ws:" : "";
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
  if (zone === "public") { // the VITopia song plays through YouTube's player; the dashboard and the portal do not have it
    rules["script-src"] += " https://www.youtube.com https://s.ytimg.com"; rules["frame-src"] += " https://www.youtube-nocookie.com https://www.youtube.com"; rules["img-src"] += " https://i.ytimg.com";
  }
  return Object.entries({ ...rules, "script-src-attr": "'none'", "style-src": "'self' 'unsafe-inline'", "worker-src": "'self' blob:", "form-action": "'self'", "object-src": "'none'" }).map(([k, v]) => `${k} ${v}`).join("; ");
}
/** For files, which run nothing themselves. 3D workers still have to start from here. */
export const FILE_CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' blob: data:; worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'; object-src 'none'";
/** True for preview, staging and test addresses, which search engines should leave out. The final address is not one, so nothing has to be switched later. */
export const testAddress = (host: string | null) => { const h = (host ?? "").toLowerCase().split(":")[0]!; return h.endsWith(".vercel.app") || /(test|staging|preview|sandbox)/.test(h.split(".").slice(0, -2).join(".")); };
/** The largest request each part takes. Pictures go only to the dashboard; everything else here is a short form. */
export const bodyLimit = (path: string) => (path.startsWith("/vitapadmins") ? 9 * 1024 * 1024 : path === "/api/view" ? 1024 : 64 * 1024);
