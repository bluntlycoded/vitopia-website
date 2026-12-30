import type { Metadata } from "next";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { latestWith } from "@/components/shared/People";
import { Photo } from "@/components/shared/bits";
import { mediaOf } from "@/lib/content/site";
export const metadata: Metadata = { title: "Organising team", description: "The people behind VITopia." };
/** Always these three, in this order. The convenors and co-convenors are faculty. */
const SECTIONS = ["Team", "Faculty Coordinators", "Student Coordinators"] as const;
const sectionOf = (group: string): (typeof SECTIONS)[number] => (/student/i.test(group) ? "Student Coordinators" : /^team/i.test(group) ? "Team" : "Faculty Coordinators");
/** Hidden for now, as the organisers asked: take the name out of here to show the section again. Its people stay in the dashboard. */
const HIDDEN: readonly string[] = ["Faculty Coordinators"];
/** Shown until there is a photograph. */
const initials = (name: string) => { const w = name.replace(/^(Dr|Mr|Mrs|Ms|Prof)\.?\s*/i, "").split(/[\s.]+/).filter(Boolean); return `${w[0]?.[0] ?? ""}${w.length > 1 ? w.at(-1)![0] : ""}`.toUpperCase(); };
export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const { edition, rows } = latestWith(site.team, site.editions);
  return <><kit.PageHead site={site} title="Organising team" rasa="hasya" /><div className="page team-page">
    {edition && edition.id !== site.current?.id && <p className="archive-note">This is the {edition.name} team. The {site.current?.name} team has not been announced yet.</p>}
    {SECTIONS.filter((g) => !HIDDEN.includes(g)).map((g) => [g, rows.filter((r) => sectionOf(r.group_name) === g)] as const).map(([g, list]) => <section key={g} className="sheet"><h2>{g}</h2>{!list.length && <p>Names will be listed here once they are confirmed.</p>}{!!list.length && <ul className="people" data-one-first={list.length % 3 === 1 || undefined}>{list.map((m) => { const img = mediaOf(site, m.image_id); return <li key={m.id}>{img ? <Photo media={img} sizes="(max-width: 640px) 45vw, 260px" /> : <span className="who" aria-hidden>{initials(m.name)}</span>}<b>{m.name}</b>{m.role && <span>{m.role}</span>}{m.bio && <p>{m.bio}</p>}</li>; })}</ul>}</section>)}
  </div></>;
}
