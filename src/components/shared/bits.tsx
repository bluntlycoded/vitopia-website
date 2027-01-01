import Image from "next/image";
import type { ReactNode } from "react";
import { MapPin, Users, CalendarDays, IndianRupee, Trophy } from "lucide-react";
import type { Edition, FestEvent, Media } from "@/types/content";
import type { Registration } from "@/lib/registration";
import { categoryOf, editionOf, registrationFor, type Site } from "@/lib/content/site";
import { formatIst, formatRange } from "@/lib/time";
import { ruleBook } from "@/lib/rule-book";
import { Pic } from "./Pic";
import { SiteLink } from "./SiteContext";

/** An event title whose number stays with its unit: "85 kg" and "100 m" are never split between two lines. (The heading font has no non-breaking space, so a span does it.) */
export const eventTitle = (title: string): ReactNode => title.split(/(\S*\d (?:kg|km|m)\b)/).map((s, i) => (i % 2 ? <span key={i} className="nobr">{s}</span> : s));
/** Keeps words such as VIT-AP, line-up and non-prime whole at the end of a line. */
export const whole = (text: ReactNode): ReactNode => (typeof text === "string" && text.includes("-") ? text.split(/([^\s-]+(?:-[^\s-]+)+)/).map((s, i) => (i % 2 ? <span key={i} className="nobr">{s}</span> : s)) : text);
export const entryLabel = (e: FestEvent) => (e.participation === "solo" ? "Solo" : e.participation === "team" ? (e.team_size && !/team/i.test(e.team_size) ? `Team, ${e.team_size}` : e.team_size || "Team") : "Solo or team");
export const whenLabel = (e: FestEvent) => e.date_label || (e.starts_at ? `${formatIst(e.starts_at, "day")}, ${formatIst(e.starts_at, "time")}` : "Date to be announced");
/** Planned dates, for wording only: no countdown, search listing or live mode follows from them. */
export const tentativeDates = (e: Edition | null | undefined) => (e?.dates_tentative && !e.dates_confirmed && e.starts_at ? formatRange(e.starts_at, e.ends_at) : null);
export const editionDates = (site: Site) => (site.current?.dates_confirmed && site.current.starts_at ? formatRange(site.current.starts_at, site.current.ends_at) : null);

export function Photo({ media, sizes, priority = false, className }: { media: Media; sizes: string; priority?: boolean; className?: string }) {
  return <Pic src={media.url} alt={media.alt} width={media.width ?? 1200} height={media.height ?? 900} sizes={sizes} preload={priority} className={className} />;
}
/** Plain anchor on purpose: a prefetching Link would hit the click counter. */
export function RegisterLink({ site, event, reg, className = "btn" }: { site: Site; event?: FestEvent; reg?: Registration; className?: string }) {
  const r = reg ?? registrationFor(site, event);
  if (r.state !== "open") return <span className={`${className} btn-off`} data-state={r.state}>{r.label}</span>;
  return <a className={className} href={`/go/register${event ? `/${event.slug}` : ""}${site.preview ? "?preview" : ""}`} rel="nofollow noopener" referrerPolicy="same-origin" target="_blank">Register on the Events Portal<span className="sr-only"> (opens in a new tab)</span></a>;
}
export function EventFacts({ site, event }: { site: Site; event: FestEvent }) {
  const old = editionOf(site, event.edition_id);
  const archive = !!old && old.id !== site.current?.id ? ` (${old.year})` : "";
  const facts: [ReactNode, string, string][] = [
    [<CalendarDays key="i" size={18} aria-hidden />, "When", whenLabel(event)],
    [<Users key="i" size={18} aria-hidden />, "Entry", entryLabel(event)],
    ...(event.venue ? [[<MapPin key="i" size={18} aria-hidden />, "Where", event.venue] as [ReactNode, string, string]] : []),
    ...(event.fee_label ? [[<IndianRupee key="i" size={18} aria-hidden />, `Fee${archive}`, event.fee_label] as [ReactNode, string, string]] : []),
    ...(event.prize_label ? [[<Trophy key="i" size={18} aria-hidden />, `Prize${archive}`, event.prize_label] as [ReactNode, string, string]] : []),
  ];
  return <dl className="facts">{facts.map(([icon, k, v]) => <div key={k}><dt>{icon}{k}</dt><dd>{v}</dd></div>)}</dl>;
}
export function Paragraphs({ text }: { text: string }) {
  return <>{text.split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i}>{p.split("\n").map((l, j) => <span key={j}>{j > 0 && <br />}{l}</span>)}</p>)}</>;
}
/** Only on the sports: it holds their rules. A page of this site while the new rule book is awaited; the document itself, in its own tab, once there is one. */
export function RuleBook({ url }: { url: string }) {
  const to = ruleBook(url); return <p>{to.startsWith("/") ? <SiteLink href={to}>Open the Sports Rule Book</SiteLink> : <a href={to} target="_blank" rel="noopener noreferrer">Open the Sports Rule Book</a>}</p>;
}
export function EventBody({ site, event }: { site: Site; event: FestEvent }) {
  return <>
    {event.summary && <p className="lead">{event.summary}</p>}
    <Paragraphs text={event.description} />
    {event.rules && <><h2>Rules</h2><Paragraphs text={event.rules} /></>}
    {categoryOf(site, event).grouping === "sports" && <RuleBook url={site.general.rulebookUrl} />}
  </>;
}
export const related = (site: Site, event: FestEvent) => site.events.filter((e) => e.category_id === event.category_id && e.edition_id === event.edition_id && e.id !== event.id).slice(0, 3);
export function CategoryLink({ site, event }: { site: Site; event: FestEvent }) {
  const c = categoryOf(site, event);
  const root = c.grouping === "sports" ? "/sports" : c.grouping === "cultural_non_prime" ? "/non-prime" : c.grouping === "pro_show" ? "/pro-shows" : "/culturals";
  return <SiteLink className="crumb" href={`${root}?category=${c.slug}`}>{c.name}</SiteLink>;
}
/** Official marks. The university crest is dark maroon, so it always sits on a light plate. */
export function VitopiaLogo({ className = "", priority = false }: { className?: string; priority?: boolean }) {
  return <Image src="/brand/vitopia-logo-2027-s.webp" alt="VITopia" width={970} height={382} sizes="(max-width: 768px) 150px, 220px" preload={priority} className={`logo-vitopia ${className}`} />;
}
/** The year follows the current edition, so it moves on by itself when the next one is set. */
export const Copyright = ({ site }: { site: Site }) => <div className="copyright"><p>© {site.current?.year ?? site.programme?.year} VITopia, VIT-AP University. All rights reserved. <SiteLink href="/privacy">Privacy</SiteLink></p><p>Developed by VITopia Website Team</p></div>;
export function UniversityLogo({ site, className = "" }: { site: Site; className?: string }) {
  return <a href={site.general.universityUrl} target="_blank" rel="noopener noreferrer" className={`logo-plate ${className}`}><Image src="/brand/vitap-university-s.webp" alt="VIT-AP University" width={1000} height={267} sizes="200px" /></a>;
}
