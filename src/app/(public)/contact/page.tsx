import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { ContactCard, groupBy, latestWith } from "@/components/shared/People";
export const metadata: Metadata = { title: "Contact", description: "Who to write to about VITopia." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const { edition, rows } = latestWith(site.contacts, site.editions);
  return <><kit.PageHead site={site} title="Contact" lead="Write to the person who can answer." /><div className="page">
    {edition && edition.id !== site.current?.id && <p className="archive-note">These are the {edition.name} coordinators. This list changes once the {site.current?.name} team is confirmed.</p>}
    {groupBy(rows, (r) => r.group_name).map(([g, list]) => <section key={g} className="sheet"><h2>{g}</h2><div className="contacts">{list.map((c) => <ContactCard key={c.id} c={c} />)}</div></section>)}
    {!rows.length && <kit.Notice title="Contacts will be listed soon" body="The new team is being confirmed." />}
  </div></>;
}
