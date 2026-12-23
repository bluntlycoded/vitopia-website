import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { insidePortal, isPortalOnly, portalPath } from "@/lib/portal";

const PREVIEW = /^\/preview\/(rangverse|navarasa|maya)(\/.*)?$/;

/**
 * 1. /preview/<theme>/<path> renders the real page with that theme. The header only *asks* for a
 *    preview; the server grants it after checking the visitor is signed-in staff.
 * 2. Refreshes the Supabase session cookie for staff areas and the sports portal.
 * 3. Keeps the sports portal on the address in PORTAL_URL: that address serves nothing else, and no other address serves it.
 */
export async function proxy(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.delete("x-vitopia-preview"); // never trust one sent by the client
  headers.delete("x-vitopia-path");
  const inside = insidePortal(req.headers.get("host"), req.nextUrl.pathname), portal = inside !== null;
  const m = portal ? null : PREVIEW.exec(req.nextUrl.pathname);
  const rest = m?.[2] ?? "/";
  if (m && /^\/(admin|api|go|auth)(\/|$)/.test(rest)) return NextResponse.redirect(new URL(rest, req.url));
  if (m) headers.set("x-vitopia-preview", m[1]!);
  const target = req.nextUrl.clone();
  if (m) target.pathname = rest;
  const moved = portal || isPortalOnly(target.pathname);
  if (moved) target.pathname = portal ? portalPath(inside) : "/page-not-found";
  headers.set("x-vitopia-path", target.pathname); // which page this is, for the layout (the home page brings its own header)
  const respond = () => {
    const res = m || moved ? NextResponse.rewrite(target, { request: { headers } }) : NextResponse.next({ request: { headers } });
    if (m) { res.headers.set("X-Robots-Tag", "noindex"); res.headers.set("Cache-Control", "no-store"); }
    if (portal) { res.headers.set("X-Robots-Tag", "noindex, nofollow"); res.headers.set("Referrer-Policy", "no-referrer"); }
    return res;
  };
  let res = respond();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (process.env.VITOPIA_BACKEND === "supabase" && url && key && (m || portal || req.nextUrl.pathname.startsWith("/admin"))) {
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
export const config = { matcher: ["/((?!_next/static|_next/image|brand/|favicon.ico|icon|media/).*)"] };
