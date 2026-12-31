import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { CONVENOR_MAIL, ContactCard, groupBy, latestWith } from "@/components/shared/People";
export const metadata: Metadata = { title: "Contact", description: "Who to write to about VITopia 2027 at VIT-AP University, Amaravati." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const { edition, rows } = latestWith(site.contacts, site.editions);
  // until the coordinators are listed: the convenor from the team in the dashboard, as on the home page
  const convenor = site.team.find((t) => t.edition_id === site.current?.id && /^convenor$/i.test(t.role.trim())), mail = CONVENOR_MAIL;
  return <><kit.PageHead site={site} title="Contact" /><div className="page">
    {edition && edition.id !== site.current?.id && <p className="archive-note">These are the {edition.name} coordinators. This list changes once the {site.current?.name} team is confirmed.</p>}
    {groupBy(rows, (r) => r.group_name).map(([g, list]) => <section key={g} className="sheet"><h2>{g}</h2><div className="contacts">{list.map((c) => <ContactCard key={c.id} c={c} />)}</div></section>)}
    {!rows.length && <kit.Notice title="Write to the convenor" body={<>{convenor && `${convenor.name}, Convenor, ${site.current?.name}: `}<a href={`mailto:${mail}`}>{mail}</a>. The event coordinators will be listed here once the team is confirmed.</>} />}
  </div></>;
}
