import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { ContactCard } from "@/components/shared/People";
import { Photo } from "@/components/shared/bits";
import { contactOf, editionOf, mediaOf } from "@/lib/content/site";
export const metadata: Metadata = { title: "Accommodation", description: "Where to stay during VITopia." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  return <><kit.PageHead site={site} title="Accommodation" lead="Where outstation participants stay." /><div className="page two-up">
    {site.stays.map((s) => { const c = contactOf(site, s.contact_id), img = mediaOf(site, s.image_id); return <section key={s.id} className="sheet">{img && <Photo media={img} sizes="50vw" />}<h2>{s.title}</h2>{s.audience && <p className="quiet">{s.audience}</p>}<p>{s.description}</p>{s.price_label && <p><b>{s.price_label}</b></p>}{c && <><h3>Who to write to</h3><ContactCard c={c} />{editionOf(site, c.edition_id)?.id !== site.current?.id && <p className="quiet">Coordinator for {editionOf(site, c.edition_id)?.name}</p>}</>}</section>; })}
    {!site.stays.length && <kit.Notice title="Details are on their way" body="Accommodation is announced with registration." />}
  </div></>;
}
