import { Intro } from "@/components/shared/Intro";
import { env } from "@/lib/env";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { isVxHome } from "@/themes/vx/when";
export default async function Page() {
  const site = await getSite();
  const { general, current } = site;
  const ld = current?.dates_confirmed && current.starts_at ? { "@context": "https://schema.org", "@type": "Festival", name: current.name, startDate: current.starts_at, endDate: current.ends_at ?? current.starts_at, description: general.seoDescription, url: env.siteUrl(), image: `${env.siteUrl()}/art/night_2k.webp`, eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode", organizer: { "@type": "CollegeOrUniversity", name: "VIT-AP University", url: "https://vitap.ac.in" }, location: { "@type": "Place", name: "VIT-AP University", address: { "@type": "PostalAddress", addressLocality: "Amaravati", addressRegion: "Andhra Pradesh", addressCountry: "IN" } } } : null;
  // The name Google puts above the results, in place of the university's
  const name = (current?.name ?? "VITOPIA").toUpperCase(), home = { "@context": "https://schema.org", "@type": "WebSite", name, alternateName: [...new Set(["VITOPIA", general.siteName])].filter((n) => n && n !== name), url: `${env.siteUrl().replace(/\/$/, "")}/` };
  const details = <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld ? [home, ld] : home).replace(/</g, "\\u003c") }} />;
  // the home page itself runs in the frame laid over the site (src/themes/vx/Stage.tsx); this marks the page so the site steps back
  if (isVxHome(site)) return <div className="vx-mark"><h1 className="sr-only">{site.current?.name ?? site.general.siteName}</h1><p className="sr-only">{site.general.seoDescription}</p>{details}</div>;
  const { Home } = themeKit(site.theme);
  return <>{site.config.effects.loader && !site.preview && <Intro />}<Home site={site} />{details}</>;
}
