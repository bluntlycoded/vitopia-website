import type { ReactNode } from "react";
import { filterEvents, readFilters } from "@/lib/content/queries";
import { categoryOf, editionOf, getSite, programmeEvents } from "@/lib/content/site";
import type { Grouping, Rasa } from "@/types/content";
import { themeKit } from "@/themes/registry";
import { EventFilters } from "./EventFilters";
import { SiteLink } from "./SiteContext";

/** Who may enter the prime events, as the organisers asked to have it said (30 December 2026). */
export const OPEN_TO_ALL = "Registration is for both internal and external participants.";
/** The two halves of the culturals, each on its own address, with a way across at the top of both. */
const HALVES: { grouping: Grouping; href: string; label: string; about: string }[] = [
  { grouping: "cultural_prime", href: "/culturals", label: "Prime", about: "The headline competitions" },
  { grouping: "cultural_non_prime", href: "/non-prime", label: "VITopia Carnival", about: "The informal events around them" },
];

export async function EventListing({ params, grouping, title, lead, rasa, extra, after }: { params: Record<string, string | string[] | undefined>; grouping: Grouping | null; title: string; lead?: string; rasa: Rasa; extra?: ReactNode; after?: ReactNode }) {
  const site = await getSite();
  const { PageHead, EventGrid, Notice } = themeKit(site.theme);
  const all = programmeEvents(site);
  const inGroup = filterEvents(all, site.categories, grouping, {});
  const cats = site.categories.filter((c) => inGroup.some((e) => e.category_id === c.id)).map((c) => ({ value: c.slug, label: c.name }));
  // an old or mistyped address may name a choice that is not in the boxes: it is left out, as the boxes show
  const asked = readFilters(params), known = (v: string | undefined, list: string[]) => (v && list.includes(v) ? v : undefined);
  // the ones from an earlier edition, and what to call them when this year's stand beside them
  const old = inGroup.filter((e) => e.edition_id !== site.current?.id), from = [...new Set(old.map((e) => editionOf(site, e.edition_id)?.name))].join(" and ");
  const kinds = [...new Set(old.map((e) => (categoryOf(site, e).grouping === "sports" ? "sports" : "cultural")))].join(" and ");
  const events = filterEvents(all, site.categories, grouping, { q: asked.q, category: known(asked.category, cats.map((c) => c.value)), division: known(asked.division, ["men", "women"]), type: known(asked.type, ["solo", "team"]) });
  const halves = HALVES.some((h) => h.grouping === grouping), name = halves ? `${HALVES.find((h) => h.grouping === grouping)!.label} events` : title;
  return <>
    <PageHead site={site} title={title} lead={lead} rasa={rasa} />
    <div className="page">{extra}
      {halves && <nav className="halves" aria-label="Prime events and the VITopia Carnival">{HALVES.map((h) => { const n = filterEvents(all, site.categories, h.grouping, {}).length;
        return <SiteLink key={h.href} href={h.href} aria-current={h.grouping === grouping ? "page" : undefined}><b>{h.label}</b><span>{h.about}</span><small>{n ? `${n} ${n === 1 ? "event" : "events"}` : "Will be announced soon"}</small></SiteLink>; })}</nav>}
      {grouping === "cultural_prime" && <p className="open-to-all"><b>Prime events:</b> {OPEN_TO_ALL.replace("Registration", "registration")}</p>}
      {old.length > 0 && <p className="archive-note">{old.length === inGroup.length ? `These are the ${from} events.` : `The ${kinds} events here are from ${from}.`} The {site.current?.name} events will be listed here once they are confirmed.</p>}
      {inGroup.length === 0 ? <Notice title="Will be announced soon" body={`${name} for ${site.current?.name ?? "the next edition"} will be listed here once they are confirmed.`} action={<SiteLink className="btn" href="/events">See all events</SiteLink>} />
        : <EventFilters categories={cats} divisions={grouping === "sports" || grouping === null} count={events.length}>
          {events.length ? <EventGrid site={site} events={events} /> : <Notice title="No event matches those filters" body="Try a shorter search, or clear the filters." />}
        </EventFilters>}
      {after}
    </div></>;
}
