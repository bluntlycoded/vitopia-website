/** Lets a phone keep the dashboard as an app: its own icon, without the browser's bars. It is only a shortcut: signing in, roles and the second step are the same.
 *  Served at the dashboard's private address (src/proxy.ts) and named only on its pages. */
const AT = "/vitapadmins", icon = (name: string, size: number, purpose: string) => ({ src: `/brand/${name}.png`, sizes: `${size}x${size}`, type: "image/png", purpose });
export const dynamic = "force-static";
export const GET = () => new Response(JSON.stringify({
  id: AT, name: "VITopia admin", short_name: "VITopia admin", start_url: AT, scope: AT, display: "standalone", background_color: "#ffffff", theme_color: "#ffffff", lang: "en",
  icons: [icon("admin-app-192", 192, "any"), icon("admin-app-512", 512, "any"), icon("admin-app-round-512", 512, "maskable")],
}), { headers: { "Content-Type": "application/manifest+json" } });
