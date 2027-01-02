import type { NextConfig } from "next";
import { fileCsp } from "./src/lib/csp";
import fs from "node:fs";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : null;
const dev = process.env.NODE_ENV !== "production";
const SENSORS = "camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), bluetooth=(), display-capture=()";
const filesHost = (JSON.parse(fs.readFileSync("src/lib/files.json", "utf8")) as { host: string }).host;
/** Pictures are then sent as they are, and the resizer answers "not found". */
const noResizer = process.env.VITOPIA_BACKEND?.trim() === "aws" || Boolean(filesHost);
const config: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  poweredByHeader: false,
  agentRules: false,
  serverExternalPackages: ["@electric-sql/pglite", "sharp", "postgres"],
  outputFileTracingIncludes: { "/*": ["./supabase/**/*.sql"] },
  outputFileTracingExcludes: { "/*": ["./public/brand/*.pdf"] }, // the share picture reads its logos from that folder, which would pack the 35 MB brochure into the server too
  images: {
    unoptimized: noResizer, // Amplify's resizer now and then fails on a size nobody has asked for yet. Only the two logos go through it, and they are small
    // No copies on disk. Switched off or not, the resizer makes a folder for them at its first request; on Amplify it may not, and that error stops the whole server
    ...(noResizer ? { maximumDiskCacheSize: 0 } : {}),
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    localPatterns: ["/brand/**", "/art/**", "/_next/static/**"].map((pathname) => ({ pathname })), // never /media: the resizer keeps copies that anyone can open
    remotePatterns: supabaseHost ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/media/**" }] : [],
  },
  experimental: {
    serverActions: { bodySizeLimit: "9mb" },
    // Hostinger blocks the local connection that the styles step normally uses, so there it runs in threads instead
    ...(process.env.SERVER?.trim() === "own" && { turbopackPluginRuntimeStrategy: "workerThreads" as const }),
  },
  // addresses the home page's own menus and older posters use
  async redirects() {
    return [["/stage", "/culturals"], ["/vasudaikam", "/culturals"], ["/campus", "/campus-map"], ["/passes", "/registration"], ["/travel", "/transportation"], ["/guest", "/pro-shows"], ["/home", "/"], ["/index.html", "/"]].map(([source, destination]) => ({ source: source!, destination: destination!, permanent: false }));
  },
  async headers() {
    const shared = [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Permissions-Policy", value: SENSORS },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
        { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
        ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
    ];
    // Pages get their own content policy from src/proxy.ts, with a fresh script code each time. What stands here is for files.
    return [
      { source: "/:path*", headers: [{ key: "Content-Security-Policy", value: fileCsp(filesHost) }, ...shared] },
      { source: "/:dir(brand|art)/:path*", headers: [{ key: "Cross-Origin-Resource-Policy", value: "cross-origin" }] }, // pictures that link previews elsewhere may show
      // these files carry a code of their contents in their names: a browser that has one never asks again. The pictures and films keep their names, so they
      // are looked at again after a week, those in /brand after a day, while the copy at hand is shown
      { source: "/:dir(vx/assets|song)/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/:dir(art|vote)/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
      { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      { source: "/Rules-Regulations.pdf", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }, // the 2026 rule book, at the address it always had. Left out by search engines like the site itself (testAddress in src/lib/csp.ts)
      { source: "/brand/:file(.*\\.pdf)", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }, // the sponsorship brochure, for the same reason
      ...["", "/:portal"].map((at) => ({ source: `${at}/staff/:path*`, headers: [{ key: "Permissions-Policy", value: SENSORS.replace("camera=()", "camera=(self)") }] })), // the ticket scanner uses the camera
    ];
  },
};
export default config;
