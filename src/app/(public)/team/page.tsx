import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { groupBy, latestWith } from "@/components/shared/People";
import { Photo } from "@/components/shared/bits";
import { mediaOf } from "@/lib/content/site";
export const metadata: Metadata = { title: "Organising team", description: "The people behind VITopia." };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const { edition, rows } = latestWith(site.team, site.editions);
  return <><kit.PageHead site={site} title="Organising team" rasa="hasya" /><div className="page">
    {edition && edition.id !== site.current?.id && <p className="archive-note">This is the {edition.name} team. The {site.current?.name} team has not been announced yet.</p>}
    {groupBy(rows, (r) => r.group_name).map(([g, list]) => <section key={g} className="sheet"><h2>{g}</h2><ul className="team">{list.map((m) => { const img = mediaOf(site, m.image_id); return <li key={m.id}>{img && <Photo media={img} sizes="200px" />}<b>{m.name}</b><span>{m.role}</span>{m.bio && <p>{m.bio}</p>}</li>; })}</ul></section>)}
    {!rows.length && <kit.Notice title="Team coming soon" body="Names will be listed here." />}
  </div></>;
}
