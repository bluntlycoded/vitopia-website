import { CalendarDays, ChevronRight, Users } from "lucide-react";
import { entryLabel, eventTitle, Photo, whenLabel } from "@/components/shared/bits";
import { BookmarkButton } from "@/components/shared/EventActions";
import { SiteLink } from "@/components/shared/SiteContext";
import { categoryOf, mediaOf, registrationFor } from "@/lib/content/site";
import type { ThemeKit } from "../types";
import { CardArt } from "./CardArt";
import { CardOpen } from "./CardOpen";
import { type EventCard, shared, toCards } from "./cards";
import { artFor, loaderFor } from "./sports";
import "./cards.css";

type Site = Parameters<ThemeKit["EventGrid"]>[0]["site"];
function Card({ site, card, level }: { site: Site; card: EventCard; level: "h3" | "h4" }) {
  const { grouping } = categoryOf(site, card.events[0]!.event), Title = level, img = card.events.map((x) => mediaOf(site, x.event.image_id)).find(Boolean), when = shared(card.events.map((x) => whenLabel(x.event))), entry = shared(card.events.map((x) => entryLabel(x.event)));
  const art = (playing: boolean) => img ? <Photo media={img} sizes={playing ? "(max-width: 700px) 94vw, 600px" : "(max-width: 700px) 50vw, 420px"} /> : <><i className="mc-ring" aria-hidden /><CardArt art={artFor(card.name, grouping)} playing={playing} /></>;
  const inside = <>
      {(entry || when) && <div className="mc-facts">{entry && <p><Users size={16} aria-hidden />{entry}</p>}{when && <p><CalendarDays size={16} aria-hidden />{when}</p>}</div>}
      <ul>{card.events.map(({ event: e, which }) => { const reg = registrationFor(site, e).state, more = [!entry && !/^(singles|doubles)/i.test(which) && entryLabel(e), !when && whenLabel(e)].filter(Boolean).join(", "), tag = reg === "open" ? "Registration open" : reg === "sold_out" ? "Sold out" : null;
        return <li key={e.id}><SiteLink href={`/events/${e.slug}`} data-loader={loaderFor(e.title, grouping)} data-title={card.name} aria-label={[which ? `${card.name}, ${which}` : `See details of ${card.name}`, more, tag].filter(Boolean).join(", ")}><span>{which ? <><span className="sr-only">{card.name}, </span>{eventTitle(which)}</> : <>See details<span className="sr-only"> of {card.name}</span></>}{more && <small>{more}</small>}{tag && <b className="my-tag">{tag}</b>}</span><ChevronRight size={18} aria-hidden /></SiteLink><BookmarkButton slug={e.slug} title={e.title} /></li>; })}</ul></>;
  // one event: its link covers the card. Several: the card opens, and each one can still be picked straight from the card
  return <li className="mc"><div className="mc-in"><div className="mc-art">{art(false)}</div>
    <div className={card.events.length > 1 ? "mc-body" : "mc-body mc-one"}><Title>{card.events.length > 1 ? <CardOpen name={card.name} title={eventTitle(card.name)} art={art(true)}>{inside}</CardOpen> : eventTitle(card.name)}</Title>{inside}</div></div></li>;
}
/** Events as cards. When they come from several categories, each category gets its own part of the page and its own colour. */
export const EventCards: ThemeKit["EventGrid"] = ({ site, events }) => {
  const cards = toCards(events), groups = site.categories.map((c) => ({ c, list: cards.filter((x) => x.category === c.id) })).filter((g) => g.list.length), many = groups.length > 1;
  return <div className="mcs">
    {many && <nav className="mc-jump" aria-label="Categories">{groups.map(({ c }) => <a key={c.id} href={`#${c.slug}`} data-cat={c.slug}>{c.name}</a>)}</nav>}
    {groups.map(({ c, list }) => <section key={c.id} id={c.slug} data-cat={c.slug} aria-label={many ? undefined : c.name}>
      {many && <header><h3>{c.name}</h3>{c.description && <p>{c.description}</p>}</header>}
      <ul className="mc-list">{list.map((x) => <Card key={x.name} site={site} card={x} level={many ? "h4" : "h3"} />)}</ul></section>)}
  </div>;
};
