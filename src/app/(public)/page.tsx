import { Intro } from "@/components/shared/Intro";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
export default async function Page() {
  const site = await getSite();
  const { Home } = themeKit(site.theme);
  const { general, current } = site;
  const ld = current?.dates_confirmed && current.starts_at ? { "@context": "https://schema.org", "@type": "Festival", name: current.name, startDate: current.starts_at, endDate: current.ends_at ?? current.starts_at, description: general.seoDescription, location: { "@type": "Place", name: "VIT-AP University", address: { "@type": "PostalAddress", addressLocality: "Amaravati", addressRegion: "Andhra Pradesh", addressCountry: "IN" } } } : null;
  return <>{site.config.effects.loader && !site.preview && <Intro />}<Home site={site} />{ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}</>;
}
