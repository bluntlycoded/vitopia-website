import { env } from "@/lib/env";
import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const site = env.siteUrl();
  // The dashboard's address is not listed: this file is public. Its pages ask search engines to stay out themselves.
  return { rules: { userAgent: "*", allow: "/", disallow: ["/preview", "/api", "/go", "/auth"] }, sitemap: `${site}/sitemap.xml` };
}
