import { env } from "@/lib/env";
import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const site = env.siteUrl();
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/preview", "/api", "/go", "/auth"] }, sitemap: `${site}/sitemap.xml` };
}
