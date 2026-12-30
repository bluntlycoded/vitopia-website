import type { ReactNode } from "react";
import { SceneSlot } from "@/components/effects/SceneSlot";
import { Person, type PersonName } from "@/components/shared/Attire";
import { Announcements, LiveStrip } from "@/components/shared/Banners";
import { CategoryLink, EventBody, EventFacts, Photo, RegisterLink, Copyright, UniversityLogo, VitopiaLogo, editionDates, tentativeDates, entryLabel, related, whenLabel } from "@/components/shared/bits";
import { Countdown } from "@/components/shared/Countdown";
import { BookmarkButton, ShareButton } from "@/components/shared/EventActions";
import { FIGURE_FOR, Figure, figureFor } from "@/components/shared/Figures";
import { MerchShelf } from "@/components/shared/Merch";
import { MenuDialog } from "@/components/shared/MenuDialog";
import { NavLink, SiteLink } from "@/components/shared/SiteContext";
import { categoryOf, editionOf, mediaOf, programmeEvents, registrationFor, type Site } from "@/lib/content/site";
import { menus } from "@/lib/navigation";
import { resolveColors } from "@/lib/theme/config";
import { slotTime } from "@/lib/content/queries";
import { formatIst } from "@/lib/time";
import type { Artist } from "@/types/content";
import type { ThemeKit } from "../types";
import { BrushWordmark, KalamkariSun, PaintEdge, VineBorder } from "./art";

const paint = (site: Site) => { const c = resolveColors("rangverse", site.config); return [c.bg, c.primary, c.secondary, c.accent, c.highlight]; };

const Shell: ThemeKit["Shell"] = ({ site, children }) => (
  <>
    <header className="rv-bar">
      <div className="rv-patch"><SiteLink href="/" aria-label="VITopia home"><VitopiaLogo priority /></SiteLink><UniversityLogo site={site} className="rv-uni" /></div>
      <nav aria-label="Main">{menus(site.hiddenPages).main.map((n) => <NavLink key={n.href} href={n.href}>{n.label}</NavLink>)}</nav>
      {menus(site.hiddenPages).on({ href: "/registration" }) && <SiteLink href="/registration" className="btn rv-reg">Register</SiteLink>}
      <MenuDialog>
        <ul className="menu-main">{menus(site.hiddenPages).menu.map((n) => <li key={n.href}><NavLink href={n.href}>{n.label}</NavLink></li>)}</ul>
        {menus(site.hiddenPages).more.map((g) => <section key={g.title}><h2>{g.title}</h2><ul>{g.items.map((n) => <li key={n.href}><NavLink href={n.href}>{n.label}</NavLink></li>)}</ul></section>)}
      </MenuDialog>
    </header>
    <Announcements site={site} /><LiveStrip site={site} />
    <main id="main">{children}</main>
    <footer className="rv-foot">
      <PaintEdge /><VineBorder />
      <div className="rv-foot-in">
        <div className="rv-foot-brand"><VitopiaLogo /><UniversityLogo site={site} /><p>Amaravati, Andhra Pradesh, India</p></div>
        {menus(site.hiddenPages).more.map((g) => <nav key={g.title} aria-label={g.title}><h2>{g.title}</h2>{g.items.map((n) => <SiteLink key={n.href} href={n.href}>{n.label}</SiteLink>)}</nav>)}
        <Socials site={site} /><Copyright site={site} />
      </div>
    </footer>
  </>
);
export function Socials({ site, icons }: { site: Site; icons?: Record<string, ReactNode> }) {
  const links = ([["Instagram", site.general.instagram], ["Facebook", site.general.facebook], ["LinkedIn", site.general.linkedin], ["X", site.general.x], ["YouTube", site.general.youtube || "https://www.youtube.com/@VITAP"]] as const).filter(([, u]) => u);
  return links.length ? <nav aria-label="Social media"><h2>Follow</h2>{links.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer">{icons ? <>{icons[n]}<span>{n}</span></> : n}</a>)}</nav> : null;
}

const Home: ThemeKit["Home"] = ({ site }) => {
  const { homepage: h, current } = site;
  const events = programmeEvents(site), dates = editionDates(site), planned = tentativeDates(site.current);
  const group = (g: string) => site.categories.filter((c) => c.grouping === g).map((c) => ({ c, events: events.filter((e) => e.category_id === c.id) })).filter((x) => x.events.length);
  const sports = group("sports"), culturals = group("cultural_prime");
  const artists = site.artists.filter((a) => a.edition_id === (site.artists.some((x) => x.edition_id === current?.id) ? current?.id : site.programme?.id));
  const heroPhotos = site.config.heroAssets;
  const people: PersonName[] = ["pochampally", "drummer", "dancer", "halfsaree", "kasavu"];
  return (
    <>
      <section className="rv-hero">
        <SceneSlot colors={paint(site)} />
        <div className="rv-lights" aria-hidden><i /><i /><i /><i /></div>
        <div className="rv-sunwrap" data-depth="26"><KalamkariSun /></div>
        <div className="rv-hero-type" data-depth="-14"><BrushWordmark title={h.heroTitle} /></div>
        <div className="rv-crowd" aria-hidden>
          {heroPhotos.length ? heroPhotos.map((a, i) => <Photo key={a.url} media={{ id: a.url, url: a.url, alt: "", credit: "", width: 900, height: 1200 }} sizes="40vw" className={`cut cut-${i}`} />)
            : <><div className="f f1" data-depth="-34"><Figure name="runner" /></div><div className="f f2" data-depth="-20"><Person name="dancer" /></div><div className="f f3" data-depth="-26"><Figure name="singer" /></div><div className="f f4" data-depth="-16"><Person name="drummer" /></div></>}
        </div>
        <div className="rv-hero-foot">
          <p>{h.heroLead}</p>
          <div className="actions"><SiteLink className="btn" href="/events">{h.primaryLabel}</SiteLink><SiteLink className="btn btn-paper" href="/pro-shows">Meet the artists</SiteLink></div>
        </div>
        <PaintEdge />
      </section>

      <section className="rv-ticket-sec" aria-labelledby="about-h">
        <div className="rv-about"><h2 id="about-h">{h.aboutTitle}</h2><p>{h.aboutBody}</p><SiteLink href="/about">More about VITopia</SiteLink></div>
        {h.showCountdown && current && <div className="rv-ticket"><div><span>Admit everyone</span><strong>{current.name}</strong>
          {dates ? <><p>{dates}</p><Countdown to={current.starts_at!} label={current.name} /></> : planned ? <p>Tentatively {planned}. This ticket fills itself in once the dates are confirmed.</p> : <p>Dates to be announced. This ticket fills itself in when they are.</p>}</div><i aria-hidden /></div>}
        <div className="rv-parade" aria-hidden>{people.map((p) => <Person key={p} name={p} />)}</div>
      </section>

      {h.showSports && sports.length > 0 && <section className="rv-sports" aria-labelledby="sports-h">
        <PaintEdge className="top" />
        <div className="rv-sports-art" aria-hidden><Figure name="batter" /><Figure name="racquet" /><Figure name="lifter" /></div>
        <h2 id="sports-h" data-slide="12">Pick a side</h2>
        {sports.map(({ c, events: list }) => <div key={c.id} className="rv-wall"><h3><SiteLink href={`/sports?category=${c.slug}`}>{c.name}</SiteLink></h3>
          <p>{[...new Map(list.map((e) => [e.title.replace(/ \((Wo)?[Mm]en\)$/, ""), e])).entries()].map(([t, e]) => <SiteLink key={e.id} href={`/events/${e.slug}`}>{t}</SiteLink>)}</p></div>)}
      </section>}

      {h.showCulturals && culturals.length > 0 && <section className="rv-cult" aria-labelledby="cult-h">
        <PaintEdge className="top" /><h2 id="cult-h" data-slide="12">Take the stage</h2>
        <div className="rv-posters">{culturals.map(({ c, events: list }, i) => (
          <SiteLink key={c.id} href={`/culturals?category=${c.slug}`} className={`rv-poster p${i}`}><Figure name={FIGURE_FOR[c.slug] ?? "actor"} /><h3>{c.name}</h3><p>{c.description}</p><span>{list.length} {list.length === 1 ? "event" : "events"}</span></SiteLink>))}</div>
      </section>}

      {h.showArtists && artists.length > 0 && <section className="rv-line" aria-labelledby="line-h">
        <PaintEdge className="top" /><div className="rv-lights" aria-hidden><i /><i /><i /><i /></div>
        <h2 id="line-h">{artists[0]!.edition_id === current?.id ? "The line-up" : `Who played in ${editionOf(site, artists[0]!.edition_id)?.year}`}</h2>
        <Lineup site={site} artists={artists} /><SiteLink className="btn btn-paper" href="/artists">All artists, every year</SiteLink>
      </section>}

      {h.showEditions && <section className="rv-years" aria-labelledby="years-h"><h2 id="years-h">Every year has a story</h2><Editions site={site} editions={site.editions.filter((e) => e.id !== current?.id)} /></section>}
      {h.showGallery && site.gallery.length > 0 && <section className="rv-years"><h2>From the pit</h2><Gallery site={site} items={site.gallery.slice(0, 6)} /></section>}
      {h.showMerch && site.merch.length > 0 && <section className="rv-years"><h2>Wear it home</h2><MerchShelf site={site} items={site.merch.slice(0, 4)} /><SiteLink className="btn" href="/merchandise">All merchandise</SiteLink></section>}
      {h.sponsorsShown && site.sponsors.length > 0 && <section className="rv-years"><h2>Backed by</h2><Sponsors site={site} sponsors={site.sponsors} /></section>}
    </>
  );
};

const PageHead: ThemeKit["PageHead"] = ({ site, title, lead, children }) => (
  <section className="rv-head"><SceneSlot variant="page" colors={paint(site)} /><div className="rv-head-in"><h1>{title}</h1>{lead && <p>{lead}</p>}{children}</div><PaintEdge /></section>
);
const EventGrid: ThemeKit["EventGrid"] = ({ site, events }) => (
  <ul className="rv-grid">{events.map((e) => {
    const c = categoryOf(site, e), img = mediaOf(site, e.image_id), reg = registrationFor(site, e);
    return <li key={e.id} className="rv-card" data-cat={c.slug}>
      <div className="rv-card-art">{img ? <Photo media={img} sizes="(max-width: 640px) 100vw, 30vw" /> : <Figure name={figureFor(e.title, c.slug)} />}</div>
      <div className="rv-card-body"><h3><SiteLink href={`/events/${e.slug}`}>{e.title}</SiteLink></h3><p>{entryLabel(e)}</p><p>{whenLabel(e)}</p>{reg.state !== "closed" && <p className="tag" data-state={reg.state}>{reg.state === "open" ? "Registration open" : reg.label}</p>}</div>
      <BookmarkButton slug={e.slug} title={e.title} />
    </li>;
  })}</ul>
);
const EventDetail: ThemeKit["EventDetail"] = ({ site, event }) => {
  const c = categoryOf(site, event), img = mediaOf(site, event.image_id), reg = registrationFor(site, event), more = related(site, event);
  return <article className="rv-detail" data-cat={c.slug}>
    <div className="rv-detail-art"><SceneSlot variant="page" colors={paint(site)} /><KalamkariSun />{img ? <Photo media={img} sizes="50vw" priority /> : <Figure name={figureFor(event.title, c.slug)} />}</div>
    <div className="rv-detail-body"><CategoryLink site={site} event={event} /><h1>{event.title}</h1><EventFacts site={site} event={event} />
      <div className="reg-box" data-state={reg.state}><RegisterLink site={site} event={event} reg={reg} />{reg.detail && <p>{reg.detail}</p>}</div>
      <div className="actions"><BookmarkButton slug={event.slug} title={event.title} wide /><ShareButton title={event.title} path={`/events/${event.slug}`} /></div>
      <EventBody site={site} event={event} /></div>
    {more.length > 0 && <section className="rv-more"><h2>More in {c.name}</h2><EventGrid site={site} events={more} /></section>}
  </article>;
};
const Lineup: ThemeKit["Lineup"] = ({ site, artists }) => {
  const days = [...new Set(artists.map((a) => a.day_number))].sort((a, b) => (a ?? 99) - (b ?? 99));
  const one = (a: Artist) => { const img = mediaOf(site, a.image_id); return <li key={a.id} className={a.is_headliner ? "head" : ""} id={a.slug}>
    {img && <Photo media={img} sizes="(max-width: 640px) 90vw, 33vw" />}<strong>{a.name}</strong>{a.role && <span>{a.role}</span>}
    {!a.is_revealed && a.reveal_at && <Countdown to={a.reveal_at} label="Reveal" refreshAtZero />}</li>; };
  return <div className="rv-lineup">{days.map((d) => <section key={d ?? 0}>{d && <h3>Day {d}</h3>}<ul>{artists.filter((a) => a.day_number === d).map(one)}</ul></section>)}</div>;
};
const Timetable: ThemeKit["Timetable"] = ({ site, days }) => (
  <div className="rv-times">{days.map((d) => <section key={d.day} id={d.day}><h2><b>{formatIst(d.first, "date").split(" ")[0]}</b>{formatIst(d.first, "dayLong")}</h2>
    <ol>{d.items.map((i) => { const ev = site.events.find((e) => e.id === i.event_id); return <li key={i.id} data-kind={i.kind}><time dateTime={i.starts_at}>{slotTime(i)}</time><div><strong>{ev ? <SiteLink href={`/events/${ev.slug}`}>{i.title}</SiteLink> : i.title}</strong>{i.description && <p>{i.description}</p>}{i.venue && <p>{i.venue}</p>}</div></li>; })}</ol></section>)}</div>
);
const Gallery: ThemeKit["Gallery"] = ({ site, items }) => (
  <ul className="rv-gallery">{items.map((g) => { const m = mediaOf(site, g.media_id); return m && <li key={g.id}><figure><Photo media={m} sizes="(max-width: 640px) 100vw, 40vw" /><figcaption>{[g.caption || m.alt, m.credit && `Photo: ${m.credit}`].filter(Boolean).join(". ")}</figcaption></figure></li>; })}</ul>
);
const Sponsors: ThemeKit["Sponsors"] = ({ site, sponsors }) => (
  <ul className="rv-sponsors">{sponsors.map((s) => { const m = mediaOf(site, s.logo_id); return <li key={s.id} data-tier={s.tier}><a href={s.url || undefined} target="_blank" rel="noopener noreferrer sponsored">{m ? <Photo media={m} sizes="240px" /> : <strong>{s.name}</strong>}<span>{s.tier} partner</span></a></li>; })}</ul>
);
const Editions: ThemeKit["Editions"] = ({ editions }) => (
  <ol className="rv-editions">{editions.map((e) => <li key={e.id}><SiteLink href={`/editions/${e.slug}`}><b>{String(e.year).slice(2)}</b><div><h3>{e.name}</h3><p>{e.summary}</p></div></SiteLink></li>)}</ol>
);
const Notice: ThemeKit["Notice"] = ({ title, body, action }) => (
  <div className="rv-notice"><Figure name="comic" /><div><h2>{title}</h2><p>{body}</p>{action}</div></div>
);
export const rangverse: ThemeKit = { Shell, Home, PageHead, EventGrid, EventDetail, Lineup, Timetable, Gallery, Sponsors, Editions, Notice };
