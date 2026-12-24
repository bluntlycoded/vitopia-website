import type { NextConfig } from "next";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : null;
const dev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${supabaseHost ? ` https://${supabaseHost}` : ""}`,
  "font-src 'self' data:",
  `connect-src 'self' blob: data:${supabaseHost ? ` https://${supabaseHost} wss://${supabaseHost}` : ""}${dev ? " ws:" : ""}`,
  "worker-src 'self' blob:",
  "frame-src 'self'",
  "frame-ancestors 'self'", // the Theme Manager embeds previews of this same site
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

// The site plays the VITopia song through YouTube's player on its public pages; the dashboard keeps the stricter policy.
const homeCsp = csp
  .replace("script-src 'self'", "script-src 'self' https://www.youtube.com https://s.ytimg.com")
  .replace("frame-src 'self'", "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com")
  .replace("img-src 'self'", "img-src 'self' https://i.ytimg.com");

const config: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  poweredByHeader: false,
  agentRules: false,
  serverExternalPackages: ["@electric-sql/pglite", "sharp", "postgres"],
  outputFileTracingIncludes: { "/*": ["./supabase/**/*.sql"] },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
    remotePatterns: supabaseHost ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/media/**" }] : [],
  },
  experimental: { serverActions: { bodySizeLimit: "9mb" } },
  // addresses the home page's own menus and older posters use
  async redirects() {
    return [["/stage", "/culturals"], ["/vasudaikam", "/culturals"], ["/campus", "/campus-map"], ["/passes", "/registration"], ["/travel", "/transportation"], ["/home", "/"], ["/index.html", "/"], ["/favicon.ico", "/brand/favicon.png"]].map(([source, destination]) => ({ source: source!, destination: destination!, permanent: false }));
  },
  async headers() {
    const shared = [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
        ...(dev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]),
    ];
    return [
      { source: "/:path*", headers: [{ key: "Content-Security-Policy", value: homeCsp }, ...shared] },
      { source: "/vitapadmins/:path*", headers: [{ key: "Content-Security-Policy", value: csp }] },
      ...["", "/:portal"].flatMap((at) => [
      { source: `${at}/me`, headers: [{ key: "Content-Security-Policy", value: csp }] }, // the sports portal's own pages
      { source: `${at}/staff/:path*`, headers: [{ key: "Content-Security-Policy", value: csp }, { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" }] }, // its ticket scanner uses the camera
      ]),
    ];
  },
};
export default config;
