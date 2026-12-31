import { env } from "@/lib/env";
/** The website's own addresses, exactly. A neighbour such as another name under the same domain is not one of them. */
const own = () => [process.env.SITE_URL, env.siteUrl()].flatMap((v) => { try { return [new URL((v ?? "").trim()).origin]; } catch { return []; } });
/** True only for a request that a page of this website sent. Browsers always name where a POST comes from, and no page can change that name. */
export function fromOwnPage(req: Request): boolean {
  const from = req.headers.get("origin"), site = req.headers.get("sec-fetch-site");
  return !!from && own().includes(from) && (site === null || site === "same-origin");
}
/**
 * The address the visitor asked for, for deciding which part of the site answers. On Amplify the request reaches us under an address of Amazon's own, and the
 * visitor's is in the other header, which Amplify writes. Elsewhere nobody vouches for that header, so it is not read.
 */
export const askedHost = (h: Headers): string | null => (process.env.VITOPIA_BACKEND?.trim() === "aws" && !env.ownServer() && h.get("x-forwarded-host")?.split(",")[0]!.trim()) || h.get("host");
