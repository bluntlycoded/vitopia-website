import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { insideAdmin, isAdminOnly } from "@/lib/admin/address";
import { insidePortal, isPortalOnly, portalPath } from "@/lib/portal";
import { bodyLimit, csp, testAddress, type Zone } from "@/lib/csp";
import { isServed } from "@/lib/public-pages";
import { askedHost } from "@/lib/origin";
import { insideVote, isVoteOnly, voteHeaders, votePath } from "@/lib/vote/address";

const PREVIEW = /^\/preview\/(rangverse|navarasa|maya)(\/.*)?$/;

/**
 * 1. /preview/<theme>/<path> renders the real page with that theme. The header only *asks* for a
 *    preview; the server grants it after checking the visitor is signed-in staff.
 * 2. Refreshes the Supabase session cookie for staff areas and the sports portal.
 * 0. The T-shirt vote (VOTE_URL) is answered first and shares nothing with the rest: that address serves nothing else.
 * 4. Serves the dashboard at its private address (src/lib/admin/address.ts) and nowhere else.
 * 5. Refuses oversized requests before anything reads them, and sends each page its security headers with a fresh script code (src/lib/csp.ts).
 * 3. Keeps the sports portal on the address in PORTAL_URL: that address serves nothing else, and no other address serves it.
 */
export async function proxy(req: NextRequest) {
  const host = askedHost(req.headers);
  if (req.method !== "GET" && req.method !== "HEAD") {
    const size = req.headers.get("content-length");
    if (size === null ? req.headers.has("transfer-encoding") : !(Number(size) <= bodyLimit(req.nextUrl.pathname))) return new NextResponse(null, { status: size === null ? 411 : 413 });
  }
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))), db = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const headers = new Headers(req.headers);
  /** The page reads the code from its own request; Next.js puts it on its own scripts. */
  const zone = (z: Zone) => { const rule = csp(z, { nonce, dev: process.env.NODE_ENV !== "production", supabase: db ? new URL(db).hostname : null }); headers.set("x-nonce", nonce); headers.set("Content-Security-Policy", rule); return rule; };
  headers.delete("x-vitopia-preview"); // never trust one sent by the client
  headers.delete("x-vitopia-path");
  const voting = insideVote(host, req.nextUrl.pathname);
  if (voting !== null) {
    const to = req.nextUrl.clone(); to.pathname = votePath(voting); headers.set("x-vitopia-path", to.pathname);
    const rule = zone("vote"), res = NextResponse.rewrite(to, { request: { headers } });
    res.headers.set("Content-Security-Policy", rule);
    for (const [k, v] of Object.entries(voteHeaders)) res.headers.set(k, v);
    return res;
  }
  const inside = insidePortal(host, req.nextUrl.pathname), portal = inside !== null;
  const desk = portal ? null : insideAdmin(req.nextUrl.pathname);
  const m = portal ? null : PREVIEW.exec(req.nextUrl.pathname);
  const rest = m?.[2] ?? "/";
  if (m && /^\/(vitapadmins|api|go|auth)(\/|$)/.test(rest)) return NextResponse.redirect(new URL(rest, req.url));
  if (m) headers.set("x-vitopia-preview", m[1]!);
  const target = req.nextUrl.clone();
  if (m) target.pathname = rest;
  const moved = portal || desk !== null || isPortalOnly(target.pathname) || isVoteOnly(target.pathname) || isAdminOnly(target.pathname);
  // private addresses and made-up ones get the same page, reached in the same way, so the answer does not tell which is which
  if (moved || !isServed(target.pathname)) target.pathname = portal ? portalPath(inside) : desk ?? "/page-not-found";
  headers.set("x-vitopia-path", target.pathname); // which page this is, for the layout (the home page brings its own header)
  const rule = zone(portal || desk !== null ? "desk" : "public");
  const respond = () => {
    const res = m || target.pathname !== req.nextUrl.pathname ? NextResponse.rewrite(target, { request: { headers } }) : NextResponse.next({ request: { headers } });
    res.headers.set("Content-Security-Policy", rule);
    if (testAddress(host)) res.headers.set("X-Robots-Tag", "noindex, nofollow");
    if (m) { res.headers.set("X-Robots-Tag", "noindex"); res.headers.set("Cache-Control", "no-store"); }
    if (portal) { res.headers.set("X-Robots-Tag", "noindex, nofollow"); res.headers.set("Referrer-Policy", "no-referrer"); }
    return res;
  };
  let res = respond();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (process.env.VITOPIA_BACKEND === "supabase" && url && key && (m || portal || desk !== null)) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => req.cookies.set(name, value));
          headers.set("cookie", req.cookies.toString());
          res = respond();
          list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    });
    await supabase.auth.getUser();
  }
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|brand/|favicon.ico|icon|media/|vote/|Rules-Regulations\\.pdf$).*)"] };
