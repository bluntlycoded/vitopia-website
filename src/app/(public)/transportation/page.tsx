import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { AskConvenor, ContactCard } from "@/components/shared/People";
import { contactOf } from "@/lib/content/site";
import { Bus, Car, MapPin, Plane, TrainFront } from "lucide-react";
export const metadata: Metadata = { title: "Transportation", description: "How to reach VIT-AP University, Amaravati." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const icons = { air: Plane, rail: TrainFront, road: Car, shuttle: Bus, local: MapPin };
  return <><kit.PageHead site={site} title="Transportation" /><div className="page two-up">
    {site.transport.map((t) => { const c = contactOf(site, t.contact_id), Icon = icons[t.mode]; return <section key={t.id} className="sheet"><h2><Icon size={26} aria-hidden /> {t.title}</h2><p>{t.description}</p>{(t.distance_label || t.duration_label) && <p><b>{[t.distance_label, t.duration_label].filter(Boolean).join(", ")}</b></p>}{t.map_url && <a className="btn btn-quiet" href={t.map_url} target="_blank" rel="noopener">Open in Google Maps</a>}{c ? <ContactCard c={c} /> : /coordinator/i.test(t.description) && <AskConvenor />}</section>; })}
  </div></>;
}
