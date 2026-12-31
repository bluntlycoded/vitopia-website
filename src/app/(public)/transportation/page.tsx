import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { AskConvenor, ContactCard } from "@/components/shared/People";
import { contactOf } from "@/lib/content/site";
import { Bus, Car, MapPin, Plane, TrainFront } from "lucide-react";
import "@/themes/maya/travel.css";
export const metadata: Metadata = { title: "Transportation", description: "How to reach VIT-AP University, Amaravati, for VITopia 2027." };
/** Maya shows each way in as a ticket (travel.css): the campus gate where there is a map to open, a dashed stub while there is nothing to announce. The big letters are the station or airport code written in the text, "(VGA)". */
const kindOf = (t: { map_url: string; description: string }) => (t.map_url ? "gate" : /not (yet )?(been )?announced/i.test(t.description) ? "wait" : "ticket");
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const icons = { air: Plane, rail: TrainFront, road: Car, shuttle: Bus, local: MapPin };
  return <><kit.PageHead site={site} title="Transportation" /><div className="page two-up trv">
    {site.transport.map((t) => { const c = contactOf(site, t.contact_id), Icon = icons[t.mode], code = /\(([A-Z]{3})\)/.exec(t.description)?.[1]; return <section key={t.id} className="sheet" data-kind={kindOf(t)}><h2><Icon size={26} aria-hidden /> {t.title}</h2>{code && <b className="trv-code" aria-hidden>{code}</b>}<p>{t.description}</p>{(t.distance_label || t.duration_label) && <p><b>{[t.distance_label, t.duration_label].filter(Boolean).join(", ")}</b></p>}{t.map_url && <a className="btn btn-quiet" href={t.map_url} target="_blank" rel="noopener noreferrer">Open in Google Maps</a>}{c ? <ContactCard c={c} /> : /coordinator/i.test(t.description) && <AskConvenor />}</section>; })}
  </div></>;
}
