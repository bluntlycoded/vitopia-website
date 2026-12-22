import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const PREVIEW = /^\/preview\/(rangverse|navarasa|maya)(\/.*)?$/;

/**
 * 1. /preview/<theme>/<path> renders the real page with that theme. The header only *asks* for a
 *    preview; the server grants it after checking the visitor is signed-in staff.
 * 2. Refreshes the Supabase session cookie for staff areas.
 */
export async function proxy(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.delete("x-vitopia-preview"); // never trust one sent by the client
  headers.delete("x-vitopia-path");
  const m = PREVIEW.exec(req.nextUrl.pathname);
  const rest = m?.[2] ?? "/";
  if (m && /^\/(admin|api|go|auth)(\/|$)/.test(rest)) return NextResponse.redirect(new URL(rest, req.url));
  if (m) headers.set("x-vitopia-preview", m[1]!);
  const target = req.nextUrl.clone();
  if (m) target.pathname = rest;
  headers.set("x-vitopia-path", target.pathname); // which page this is, for the layout (the home page brings its own header)
  const respond = () => {
    const res = m ? NextResponse.rewrite(target, { request: { headers } }) : NextResponse.next({ request: { headers } });
    if (m) { res.headers.set("X-Robots-Tag", "noindex"); res.headers.set("Cache-Control", "no-store"); }
    return res;
  };
  let res = respond();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (process.env.VITOPIA_BACKEND === "supabase" && url && key && (m || req.nextUrl.pathname.startsWith("/admin"))) {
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
