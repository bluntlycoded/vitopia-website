import type { ReactNode } from "react";
import { Person } from "@/components/shared/Attire";
import { Announcements, LiveStrip } from "@/components/shared/Banners";
import { CategoryLink, EventBody, EventFacts, Photo, RegisterLink, Copyright, UniversityLogo, VitopiaLogo, editionDates, tentativeDates, entryLabel, related, whenLabel } from "@/components/shared/bits";
import { Countdown } from "@/components/shared/Countdown";
import { BookmarkButton, ShareButton } from "@/components/shared/EventActions";
import { Figure, figureFor } from "@/components/shared/Figures";
import { MerchShelf } from "@/components/shared/Merch";
import { MenuDialog } from "@/components/shared/MenuDialog";
import { NavLink, SiteLink } from "@/components/shared/SiteContext";
import { categoryOf, mediaOf, programmeEvents, registrationFor, type Site } from "@/lib/content/site";
import { menus } from "@/lib/navigation";
import { slotTime } from "@/lib/content/queries";
import { formatIst } from "@/lib/time";
import type { Artist, FestEvent, Rasa } from "@/types/content";
import type { ThemeKit } from "../types";
import { Socials } from "../rangverse";
import { SYMBOLS } from "./face";
import { RasaMask } from "./RasaMask";
import { RASAS, rasa } from "./rasas";
import { RasaWheel } from "./RasaWheel";
import { Stage } from "./Stage";

export const Emblem = ({ id }: { id: Rasa }) => <span className="nr-emblem" style={{ background: rasa(id).cloth, color: rasa(id).ink }} aria-hidden><svg viewBox="0 0 48 48"><path d={SYMBOLS[id]} fillRule="evenodd" fill="currentColor" stroke="currentColor" strokeWidth=".6" /></svg></span>;
/** Strung marigolds and mango leaves, the toran over a doorway. */
const Toran = () => <svg className="nr-toran" aria-hidden focusable="false" width="100%" height="46"><defs><pattern id="nr-toran" width="64" height="46" patternUnits="userSpaceOnUse"><path d="M0 4 Q32 22 64 4" fill="none" stroke="#C67A12" strokeWidth="3" />{[0, 16, 32, 48, 64].map((x, i) => <circle key={x} cx={x} cy={[5, 11, 14, 11, 5][i]} r="6.5" fill={i % 2 ? "#F6D27A" : "#E98A15"} />)}<path d="M8 12 q-6 14 0 26 q6 -12 0 -26Z M56 12 q-6 14 0 26 q6 -12 0 -26Z M32 20 q-6 12 0 24 q6 -12 0 -24Z" fill="#2B7A4B" /></pattern></defs><rect width="100%" height="46" fill="url(#nr-toran)" /></svg>;
const Divider = () => <svg className="nr-divider" viewBox="0 0 320 24" aria-hidden focusable="false"><path d="M0 12 H118 M202 12 H320" stroke="currentColor" strokeWidth="1.5" /><path d="M160 1 q9 11 0 22 q-9 -11 0 -22Z M136 12 q11 -9 20 0 q-9 9 -20 0Z M184 12 q-11 -9 -20 0 q9 9 20 0Z" fill="currentColor" /><circle cx="126" cy="12" r="3" fill="currentColor" /><circle cx="194" cy="12" r="3" fill="currentColor" /></svg>;

const Shell: ThemeKit["Shell"] = ({ site, children }) => (
  <Stage>
    <header className="nr-top">
      <nav aria-label="Main">{menus(site.hiddenPages).main.slice(0, 3).map((n) => <NavLink key={n.href} href={n.href}>{n.label}</NavLink>)}</nav>
      <div className="nr-arch"><SiteLink href="/" aria-label="VITopia home"><VitopiaLogo priority /></SiteLink><UniversityLogo site={site} /></div>
      <nav aria-label="Main, continued">{menus(site.hiddenPages).main.slice(3).map((n) => <NavLink key={n.href} href={n.href}>{n.label}</NavLink>)}</nav>
      {menus(site.hiddenPages).on({ href: "/registration" }) && <SiteLink href="/registration" className="btn nr-reg">Register</SiteLink>}
      <MenuDialog decoration={<div className="nr-menu-curtain" aria-hidden><i /><i /></div>}>
        <ul className="menu-main">{menus(site.hiddenPages).menu.map((n) => <li key={n.href}><NavLink href={n.href}><Emblem id={n.rasa} />{n.label}</NavLink></li>)}</ul>
        {menus(site.hiddenPages).more.map((g) => <section key={g.title}><h2>{g.title}</h2><ul>{g.items.map((n) => <li key={n.href}><NavLink href={n.href}>{n.label}</NavLink></li>)}</ul></section>)}
      </MenuDialog>
    </header>
    <Announcements site={site} /><LiveStrip site={site} />
    <main id="main">{children}</main>
    <footer className="nr-foot"><Toran />
      <div className="nr-foot-in"><div className="nr-foot-brand"><VitopiaLogo /><UniversityLogo site={site} /><p>Amaravati, Andhra Pradesh, India</p></div>
        {menus(site.hiddenPages).more.map((g) => <nav key={g.title} aria-label={g.title}><h2>{g.title}</h2>{g.items.map((n) => <SiteLink key={n.href} href={n.href}>{n.label}</SiteLink>)}</nav>)}<Socials site={site} /><Copyright site={site} /></div>
    </footer>
  </Stage>
);

function Act({ id, children, flip, mask = true, wide }: { id: Rasa; children: ReactNode; flip?: boolean; mask?: boolean; wide?: boolean }) {
  const r = rasa(id);
  return (
    <section className={`nr-act ${flip ? "flip" : ""} ${wide ? "wide" : ""}`} data-act={id} aria-labelledby={`act-${id}`}>
      {mask && <div className="nr-act-mask" data-slide={flip ? 16 : -16}><RasaMask rasa={id} /></div>}
      <div className="nr-act-body"><p className="nr-deva" lang="sa">{r.deva}</p><h2 id={`act-${id}`}>{r.name}, {r.meaning.toLowerCase()}</h2><p className="nr-line">{r.line}</p>{children}</div>
    </section>
  );
}
const Names = ({ events }: { events: FestEvent[] }) => <ul className="nr-names">{[...new Map(events.map((e) => [e.title.replace(/ \((Wo)?[Mm]en\)$/, ""), e])).entries()].map(([t, e]) => <li key={e.id}><SiteLink href={`/events/${e.slug}`}>{t}</SiteLink></li>)}</ul>;

const Home: ThemeKit["Home"] = ({ site }) => {
  const { homepage: h, current } = site;
  const events = programmeEvents(site), dates = editionDates(site), planned = tentativeDates(site.current);
  const by = (...ids: Rasa[]) => events.filter((e) => ids.includes(categoryOf(site, e).rasa ?? "shanta"));
  const cat = (slug: string) => events.filter((e) => categoryOf(site, e).slug === slug);
  const sports = events.filter((e) => categoryOf(site, e).grouping === "sports" && categoryOf(site, e).rasa !== "raudra");
  const own = site.artists.filter((a) => a.edition_id === current?.id);
  const artists = own.length ? own : site.artists.filter((a) => a.edition_id === site.programme?.id);
  const links: Record<Rasa, { href: string; label: string }> = {
    shringara: { href: "/culturals?category=v-glam", label: "See V-Glam" }, hasya: { href: "/culturals?category=v-stand-up", label: "See stand-up" }, karuna: { href: "/contact", label: "Ask someone" },
    raudra: { href: "/culturals?category=v-step-up", label: "See the dance battles" }, veera: { href: "/sports", label: "See the sports" }, bhayanaka: { href: "/schedule", label: "Open the schedule" },
    bibhatsa: { href: "/gallery", label: "Open the gallery" }, adbhuta: { href: "/pro-shows", label: "See the pro shows" }, shanta: { href: "/accommodation", label: "Plan your stay" },
  };
  return (
    <>
      <section className="nr-hero">
        <Toran />
        <div className="nr-hero-title"><h1>{h.heroTitle}</h1><p>{h.heroLead}</p><p className="nr-date">{current?.name}: {dates ?? (planned && `tentatively ${planned}`) ?? "dates to be announced"}</p></div>
        <RasaWheel links={links} />
        {site.config.heroAssets.length > 0 && <div className="nr-hero-photos">{site.config.heroAssets.map((a) => <Photo key={a.url} media={{ id: a.url, url: a.url, alt: a.alt, credit: "", width: 900, height: 1200 }} sizes="30vw" />)}</div>}
      </section>
      <Act id="shringara" wide><h3>{h.aboutTitle}</h3><p>{h.aboutBody}</p>{h.showCulturals && cat("v-glam").length > 0 && <><Names events={cat("v-glam")} /></>}<div className="nr-couple" aria-hidden><Person name="kanchipuram" /><Person name="pancha" /><Person name="kasavu" /><Person name="halfsaree" /></div></Act>
      <Act id="hasya" flip><p>Stand-up has one rule: be funny. The informal, on-the-spot events run on the same energy.</p>{h.showCulturals && <Names events={cat("v-stand-up")} />}<div className="actions"><SiteLink className="btn" href="/non-prime">VITopia Carnival</SiteLink></div></Act>
      <Act id="karuna"><p>Street plays with something to say, and people whose job is to help you find your room, your bus and your team.</p>{h.showCulturals && <Names events={cat("v-nukkad-natak")} />}<div className="actions"><SiteLink className="btn" href="/accommodation">Accommodation</SiteLink><SiteLink className="btn btn-quiet" href="/transportation">Transportation</SiteLink></div></Act>
      <Act id="raudra" flip><p>Dance battles and the lifting platform. Bring the fury, leave it on the floor.</p>{h.showCulturals && <Names events={by("raudra")} />}</Act>
      {h.showSports && <Act id="veera" wide><Names events={sports} /><div className="actions"><SiteLink className="btn" href="/sports">All sports</SiteLink></div></Act>}
      {h.showCountdown && <Act id="bhayanaka" flip>{dates && current?.starts_at ? <><p>{current.name} opens on {dates}.</p><Countdown to={current.starts_at} label={current.name} /></> : planned ? <p>{current?.name} is tentatively planned for {planned}. The clock starts here once that is confirmed.</p> : <p>{current?.name} has no date yet. The clock starts here the moment it does.</p>}<div className="actions"><SiteLink className="btn" href="/schedule">Open the schedule</SiteLink></div></Act>}
      <Act id="bibhatsa"><p>Scraped knees, melted eyeliner and one unforgettable canteen queue. Somebody photographed it.</p><div className="actions"><SiteLink className="btn" href="/gallery">Open the gallery</SiteLink></div></Act>
      {h.showArtists && artists.length > 0 && <Act id="adbhuta" flip wide><h3>{own.length ? `On stage at ${current?.name}` : `On stage in ${site.programme?.year}`}</h3><Lineup site={site} artists={artists} /></Act>}
      <Act id="shanta" wide><p>Every edition ends the same way. Here is how the last few went.</p>{h.showEditions && <Editions site={site} editions={site.editions.filter((e) => e.id !== current?.id)} />}{h.showMerch && site.merch.length > 0 && <MerchShelf site={site} items={site.merch.slice(0, 4)} />}{h.sponsorsShown && site.sponsors.length > 0 && <Sponsors site={site} sponsors={site.sponsors} />}<div className="actions"><SiteLink className="btn" href="/registration">How to register</SiteLink></div></Act>
    </>
  );
};
const PageHead: ThemeKit["PageHead"] = ({ title, lead, rasa: id = "shanta", children }) => (
  <section className="nr-head"><div><h1>{title}</h1>{lead && <p>{lead}</p>}{children}<p className="nr-head-rasa"><span lang="sa">{rasa(id).deva}</span> {rasa(id).name}, {rasa(id).meaning.toLowerCase()}</p></div><RasaMask rasa={id} /></section>
);
const Row = ({ site, e }: { site: Site; e: FestEvent }) => { const reg = registrationFor(site, e), img = mediaOf(site, e.image_id); return (
  <li className="nr-row">{img && <Photo media={img} sizes="96px" className="nr-thumb" />}<h3><SiteLink href={`/events/${e.slug}`}>{e.title}</SiteLink></h3><span>{entryLabel(e)}</span><span>{whenLabel(e)}</span><span>{reg.state === "open" ? <b>Registration open</b> : reg.state === "sold_out" ? "Sold out" : ""}</span><BookmarkButton slug={e.slug} title={e.title} /></li>); };
const EventGrid: ThemeKit["EventGrid"] = ({ site, events }) => (
  <div className="nr-bill">{site.categories.filter((c) => events.some((e) => e.category_id === c.id)).map((c) => (
    <section key={c.id} className="nr-scroll"><header><Emblem id={c.rasa ?? "shanta"} /><h2>{c.name}</h2><p>{c.description}</p></header><ul>{events.filter((e) => e.category_id === c.id).map((e) => <Row key={e.id} site={site} e={e} />)}</ul></section>))}</div>
);
const EventDetail: ThemeKit["EventDetail"] = ({ site, event }) => {
  const c = categoryOf(site, event), img = mediaOf(site, event.image_id), reg = registrationFor(site, event), more = related(site, event), id = c.rasa ?? "shanta";
  return <article className="nr-detail">
    <div className="nr-niche" style={{ "--c": rasa(id).cloth, "--cs": rasa(id).shade } as React.CSSProperties}>{img ? <Photo media={img} sizes="45vw" priority /> : <Figure name={figureFor(event.title, c.slug)} />}<Emblem id={id} /></div>
    <div className="nr-scroll nr-detail-body"><CategoryLink site={site} event={event} /><h1>{event.title}</h1><Divider /><EventFacts site={site} event={event} />
      <div className="reg-box"><RegisterLink site={site} event={event} reg={reg} />{reg.detail && <p>{reg.detail}</p>}</div><div className="actions"><BookmarkButton slug={event.slug} title={event.title} wide /><ShareButton title={event.title} path={`/events/${event.slug}`} /></div><EventBody site={site} event={event} /></div>
    {more.length > 0 && <div className="nr-more"><EventGrid site={site} events={more} /></div>}
  </article>;
};
const Lineup: ThemeKit["Lineup"] = ({ site, artists }) => {
  const days = [...new Set(artists.map((a) => a.day_number))].sort((a, b) => (a ?? 99) - (b ?? 99));
  const one = (a: Artist) => { const img = mediaOf(site, a.image_id); return <li key={a.id} id={a.slug} className={a.is_headliner ? "head" : ""}>{img && <Photo media={img} sizes="(max-width: 640px) 90vw, 30vw" />}<strong>{a.name}</strong>{a.role && <span>{a.role}</span>}{!a.is_revealed && a.reveal_at && <Countdown to={a.reveal_at} label="Reveal" refreshAtZero />}</li>; };
  return <div className="nr-cast">{days.map((d) => <section key={d ?? 0}>{d && <h3>Day {d}</h3>}<ul>{artists.filter((a) => a.day_number === d).map(one)}</ul></section>)}</div>;
};
const Timetable: ThemeKit["Timetable"] = ({ site, days }) => (
  <div className="nr-acts">{days.map((d) => <section key={d.day} id={d.day} className="nr-scroll"><header><h2>{formatIst(d.first, "dayLong")}</h2><Divider /></header><ol>{d.items.map((i) => { const ev = site.events.find((e) => e.id === i.event_id); return (
    <li key={i.id}><time dateTime={i.starts_at}>{slotTime(i)}</time><Emblem id={i.kind === "sports" ? "veera" : i.kind === "pro_show" ? "adbhuta" : i.kind === "cultural" ? "shringara" : "shanta"} /><div><strong>{ev ? <SiteLink href={`/events/${ev.slug}`}>{i.title}</SiteLink> : i.title}</strong>{i.description && <p>{i.description}</p>}{i.venue && <p>{i.venue}</p>}</div></li>); })}</ol></section>)}</div>
);
const Gallery: ThemeKit["Gallery"] = ({ site, items }) => (
  <ul className="nr-gallery">{items.map((g) => { const m = mediaOf(site, g.media_id); return m && <li key={g.id}><figure><Photo media={m} sizes="(max-width: 640px) 100vw, 33vw" /><figcaption>{[g.caption || m.alt, m.credit && `Photo: ${m.credit}`].filter(Boolean).join(". ")}</figcaption></figure></li>; })}</ul>
);
const Sponsors: ThemeKit["Sponsors"] = ({ site, sponsors }) => (
  <ul className="nr-sponsors">{sponsors.map((s) => { const m = mediaOf(site, s.logo_id); return <li key={s.id} data-tier={s.tier}><a href={s.url || undefined} target="_blank" rel="noopener noreferrer sponsored">{m ? <Photo media={m} sizes="220px" /> : <strong>{s.name}</strong>}<span>{s.tier} partner</span></a></li>; })}</ul>
);
const Editions: ThemeKit["Editions"] = ({ editions }) => (
  <ol className="nr-editions">{editions.map((e, i) => <li key={e.id}><SiteLink href={`/editions/${e.slug}`} style={{ "--c": RASAS[(i * 2 + 1) % 9]!.shade } as React.CSSProperties}><b>{e.year}</b><span className="sr-only">{e.name}</span><p>{e.highlights.split("\n").slice(0, 3).join(", ")}</p></SiteLink></li>)}</ol>
);
const Notice: ThemeKit["Notice"] = ({ title, body, action }) => <div className="nr-scroll nr-notice"><h2>{title}</h2><Divider /><p>{body}</p>{action}</div>;
export const navarasa: ThemeKit = { Shell, Home, PageHead, EventGrid, EventDetail, Lineup, Timetable, Gallery, Sponsors, Editions, Notice };
