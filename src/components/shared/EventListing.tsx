import type { ReactNode } from "react";
import { filterEvents, readFilters } from "@/lib/content/queries";
import { getSite, programmeEvents, showingArchive } from "@/lib/content/site";
import type { Grouping, Rasa } from "@/types/content";
import { themeKit } from "@/themes/registry";
import { EventFilters } from "./EventFilters";
import { SiteLink } from "./SiteContext";

export async function EventListing({ params, grouping, title, lead, rasa, extra }: { params: Record<string, string | string[] | undefined>; grouping: Grouping | null; title: string; lead?: string; rasa: Rasa; extra?: ReactNode }) {
  const site = await getSite();
  const { PageHead, EventGrid, Notice } = themeKit(site.theme);
  const all = programmeEvents(site);
  const inGroup = filterEvents(all, site.categories, grouping, {});
  const events = filterEvents(all, site.categories, grouping, readFilters(params));
  const cats = site.categories.filter((c) => inGroup.some((e) => e.category_id === c.id)).map((c) => ({ value: c.slug, label: c.name }));
  return <>
    <PageHead site={site} title={title} lead={lead} rasa={rasa} />
    <div className="page">{extra}
      {inGroup.length > 0 && showingArchive(site) && <p className="archive-note">These are the {site.programme?.name} events. The {site.current?.name} events will be listed here once they are confirmed.</p>}
      {inGroup.length === 0 ? <Notice title="Not announced yet" body={`${title} for ${site.current?.name ?? "the next edition"} will be listed here once they are confirmed.`} action={<SiteLink className="btn" href="/events">See all events</SiteLink>} />
        : <EventFilters categories={cats} divisions={grouping === "sports" || grouping === null} count={events.length}>
          {events.length ? <EventGrid site={site} events={events} /> : <Notice title="No event matches those filters" body="Try a shorter search, or clear the filters." />}
        </EventFilters>}
    </div></>;
}
