import { env } from "@/lib/env";
/** The website's own addresses, exactly. A neighbour such as another name under the same domain is not one of them. */
const own = () => [process.env.SITE_URL, env.siteUrl(), process.env.PUBLIC_ORIGINS].flatMap((v) => (v ?? "").split(",")).flatMap((v) => { try { return [new URL(v.trim()).origin]; } catch { return []; } });
/** True only for a request that a page of this website sent. Browsers always name where a POST comes from, and no page can change that name. */
export function fromOwnPage(req: Request): boolean {
  const from = req.headers.get("origin"), site = req.headers.get("sec-fetch-site");
  return !!from && own().includes(from) && (site === null || site === "same-origin");
}
