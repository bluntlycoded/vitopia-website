import { file } from "@/lib/files";
import type { Metadata } from "next";
import Image from "next/image";
import { CONVENORS, convenorPhoto } from "@/content/patrons";
import { getSite, mediaOf } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { KeepPhotos } from "@/components/shared/KeepPhotos";
import { latestWith } from "@/components/shared/People";
import { SiteLink } from "@/components/shared/SiteContext";
export const metadata: Metadata = { title: "Organising team", description: "The people behind VITopia 2027 at VIT-AP University, Amaravati." };
interface Person { key: string; name: string; role: string; bio?: string; photo?: string }
/**
 * Who stands where follows from the role in the dashboard, in this order. The other faculty coordinators are hidden for now, as the organisers asked: they stay in the dashboard.
 */
const SECTIONS = ["Chief patron", "Patrons", "Co-patrons", "Convenor", "Co-convenors", "Team"] as const;
function sectionOf(group: string, role: string): (typeof SECTIONS)[number] | null {
  if (/co-?\s*convenor/i.test(role)) return "Co-convenors";
  if (/convenor/i.test(role)) return "Convenor";
  if (!/^team/i.test(group)) return null;
  if (/vice[\s-]*president/i.test(role)) return "Patrons";
  if (/vice[\s-]*chancellor|registrar/i.test(role)) return "Co-patrons";
  return /chancellor/i.test(role) ? "Chief patron" : "Team";
}
/** Shown until there is a photograph. */
const initials = (name: string) => { const w = name.replace(/^(Dr|Mr|Mrs|Ms|Prof)\.?\s*/i, "").split(/[\s.]+/).filter(Boolean); return `${w[0]?.[0] ?? ""}${w.length > 1 ? w.at(-1)![0] : ""}`.toUpperCase(); };
const People = ({ list, first = false }: { list: Person[]; /** The first ones on the page: their photographs are its main picture. */ first?: boolean }) => <ul className="people" data-few={list.length === 1 || undefined}>{list.map((m) => <li key={m.key}>
  <div className="face">{m.photo ? <Image src={m.photo} alt={m.name} width={512} height={512} sizes="(max-width: 640px) 45vw, 340px" preload={first} /> : <span className="who" aria-hidden>{initials(m.name)}</span>}</div><b>{m.name}</b>{m.role && <span>{m.role}</span>}{m.bio && <p>{m.bio}</p>}</li>)}</ul>;

/** The convenors, as the organisers asked: their names, without photographs. */
const Names = ({ list }: { list: Person[] }) => <ul className="people people-names">{list.map((m) => <li key={m.key}><b>{m.name}</b></li>)}</ul>;

export default async function Page({ searchParams }: { searchParams: Promise<{ show?: string | string[] }> }) {
  const site = await getSite(), students = (await searchParams).show === "students";
  const kit = themeKit(site.theme);
  const { edition, rows } = latestWith(site.team, site.editions);
  const person = (r: (typeof rows)[number]): Person => ({ key: r.id, name: r.name, role: /^co-?\s*convenor\b/i.test(r.role) ? "Co-convenor" : r.role, bio: r.bio, photo: mediaOf(site, r.image_id)?.url ?? file(convenorPhoto(r.name)) });
  const now = edition?.id === site.current?.id, noConvenors = now && !rows.some((r) => /convenor/i.test(r.role));
  const lists = SECTIONS.map((title) => {
    const list = rows.filter((r) => !/student/i.test(r.group_name) && sectionOf(r.group_name, r.role) === title).map(person);
    if (noConvenors) list.push(...CONVENORS.filter((c) => sectionOf("", c.role) === title).map((c) => ({ key: c.name, ...c })));
    return [title, list] as const;
  }).filter(([, list]) => list.length);
  const team = rows.filter((r) => /student/i.test(r.group_name)).map(person);
  return <><kit.PageHead site={site} title="Organising team" rasa="hasya" /><KeepPhotos className="page team-page">
    <nav className="team-pick" aria-label="Which team">{([["/team", "Patrons and convenors", !students], ["/team?show=students", "Student coordinators", students]] as const).map(([href, label, on]) => <SiteLink key={href} href={href} className={`btn${on ? "" : " btn-quiet"}`} aria-current={on ? "page" : undefined} scroll={false}>{label}</SiteLink>)}</nav>
    {edition && edition.id !== site.current?.id && <p className="archive-note">This is the {edition.name} team. The {site.current?.name} team has not been announced yet.</p>}
    {students ? <section className="crew"><h2>Student coordinators</h2>{team.length ? <People list={team} /> : <p>Names will be listed here once they are confirmed.</p>}</section>
      : lists.map(([title, list], i) => <section key={title} className="crew"><h2>{title}</h2>{/convenor/i.test(title) ? <Names list={list} /> : <People list={list} first={i === 0} />}</section>)}
  </KeepPhotos></>;
}
