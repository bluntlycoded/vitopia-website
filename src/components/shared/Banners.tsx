import { nowAndNext } from "@/lib/content/queries";
import type { Site } from "@/lib/content/site";
import { formatIst } from "@/lib/time";
import { SiteLink } from "./SiteContext";

export function Announcements({ site }: { site: Site }) {
  const now = new Date();
  const list = site.announcements.filter((a) => (!a.starts_at || new Date(a.starts_at) <= now) && (!a.ends_at || new Date(a.ends_at) > now)).slice(0, 2);
  if (!list.length) return null;
  return <section className="announce" aria-label="Announcements">{list.map((a) => (
    <p key={a.id} data-tone={a.tone}><b>{a.title}</b> {a.body} {a.link_url && <SiteLink href={a.link_url}>{a.link_label || "Read more"}</SiteLink>}</p>
  ))}</section>;
}
export function LiveStrip({ site }: { site: Site }) {
  if (!site.live) return null;
  const { now, next } = nowAndNext(site.schedule.filter((s) => s.edition_id === site.current?.id));
  return <section className="live-strip" aria-label="Live festival">
    <b className="live-dot">Live now</b>
    <div>{now.length ? now.map((i) => <span key={i.id}>{i.title}{i.venue && `, ${i.venue}`}</span>) : <span>Between sessions</span>}</div>
    {next[0] && <div className="live-next">Next at {formatIst(next[0].starts_at, "time")}: {next[0].title}</div>}
    <SiteLink href="/schedule">Full schedule</SiteLink>
  </section>;
}
