import { CalendarDays, Drama, Mic2, Ticket, Trophy } from "lucide-react";
import { Person } from "@/components/shared/Attire";
import { Announcements, LiveStrip } from "@/components/shared/Banners";
import { CategoryLink, EventBody, EventFacts, Photo, RegisterLink, Copyright, UniversityLogo, VitopiaLogo, editionDates, tentativeDates, entryLabel, related, whenLabel } from "@/components/shared/bits";
import { Countdown } from "@/components/shared/Countdown";
import { BookmarkButton, ShareButton } from "@/components/shared/EventActions";
import { FIGURE_FOR, Figure, figureFor } from "@/components/shared/Figures";
import { MerchShelf, MerchTeaser } from "@/components/shared/Merch";
import { MenuDialog } from "@/components/shared/MenuDialog";
import { ModeSwitch } from "@/components/shared/ModeSwitch";
import { LIGHT_MODE } from "@/lib/theme/mode";
import { NavLink, SiteLink } from "@/components/shared/SiteContext";
import { categoryOf, mediaOf, programmeEvents, registrationFor } from "@/lib/content/site";
import { NAV_MAIN, NAV_MORE } from "@/lib/navigation";
import { resolveColors } from "@/lib/theme/config";
import { formatIst } from "@/lib/time";
import type { Artist } from "@/types/content";
import type { ThemeKit } from "../types";
import { Chakra } from "./Chakra";
import { HeroStage } from "./HeroStage";
import { GuestReveal } from "./GuestReveal";
import { SportLoader } from "./SportLoader";
import { Veil } from "./Veil";
import { loaderFor } from "./sports";
import { MayaTitle } from "./Title";
import { Socials } from "../rangverse";
import { Sky } from "../vx/Sky";
import { isVxHome } from "../vx/when";

/** Sound bars standing around a ring, like a song seen from above; data-spin lets scroll turn it. */
const BARS = Array.from({ length: 72 }, (_, i) => 12 + Math.round(20 * Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.26))));
const BeatRing = ({ className = "", spin = 60 }: { className?: string; spin?: number }) => <svg viewBox="-200 -200 400 400" className={`my-ring ${className}`} aria-hidden focusable="false" data-spin={spin}>
  <circle r="112" /><circle r="146" /><circle r="196" strokeDasharray="1.5 7" strokeWidth="3" />{BARS.map((h, i) => <path key={i} d={`M0 -${152}V-${152 + h}`} strokeWidth="4" strokeLinecap="round" transform={`rotate(${i * 5})`} />)}</svg>;
const Star = () => <svg viewBox="0 0 20 20" className="my-star" aria-hidden focusable="false"><path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8Z" /></svg>;

/** The social pages down the right side of every page: the same dial as the main menu, mirrored (placed by src/themes/vx/stage.css). */
const follow = (g: { instagram: string; facebook: string; linkedin: string; youtube: string }) => ([["Instagram", g.instagram], ["Facebook", g.facebook], ["LinkedIn", g.linkedin], ["YouTube", g.youtube || "https://www.youtube.com/@VITAP"]] as const).filter(([, u]) => u);

const Shell: ThemeKit["Shell"] = ({ site, children }) => { const c = resolveColors("maya", site.config); return (
  <><SportLoader /><Veil /><div className="my-sky"><Sky framed={isVxHome(site)} colors={[c.bg, c.primary, c.secondary, c.accent, c.highlight]} /></div>
    <header className="my-top"><div className="my-brand"><SiteLink href="/" aria-label="VITopia home"><VitopiaLogo priority /></SiteLink><UniversityLogo site={site} /></div><SiteLink href="/registration" className="btn my-reg">Register</SiteLink>{LIGHT_MODE && <ModeSwitch dark={c.bg} />}
      <MenuDialog decoration={<BeatRing />}><ul className="menu-main">{NAV_MAIN.map((n) => <li key={n.href}><NavLink href={n.href}>{n.label}</NavLink></li>)}</ul>{NAV_MORE.map((g) => <section key={g.title}><h2>{g.title}</h2><ul>{g.items.map((n) => <li key={n.href}><NavLink href={n.href}>{n.label}</NavLink></li>)}</ul></section>)}</MenuDialog></header>
    <nav className="my-orbit" aria-label="Main">{NAV_MAIN.map((n, i) => <NavLink key={n.href} href={n.href} className={`o${i}`}><i aria-hidden /><span>{n.label}</span></NavLink>)}</nav>
    {isVxHome(site) && <nav className="my-orbit my-orbit-r" aria-label="Follow VITopia">{follow(site.general).map(([n, u], i) => <a key={n} href={u} target="_blank" rel="noopener" className={`o${i + 1}`}><i aria-hidden /><span>{n}</span></a>)}</nav>}
    <nav className="my-dock" aria-label="Quick links">{([["/sports", "Sports", Trophy], ["/culturals", "Culturals", Drama], ["/pro-shows", "Pro shows", Mic2], ["/schedule", "Schedule", CalendarDays], ["/registration", "Register", Ticket]] as const).map(([h, l, I]) => <NavLink key={h} href={h}><I size={20} aria-hidden /><span>{l}</span></NavLink>)}</nav>
    <div className="my-main"><Announcements site={site} /><LiveStrip site={site} /><main id="main">{children}</main>
      <footer className="my-foot"><BeatRing spin={30} /><div className="my-foot-in"><div className="my-foot-brand"><VitopiaLogo /><UniversityLogo site={site} /><p>Amaravati, Andhra Pradesh, India</p></div>{NAV_MORE.map((g) => <nav key={g.title} aria-label={g.title}><h2>{g.title}</h2>{g.items.map((n) => <SiteLink key={n.href} href={n.href}>{n.label}</SiteLink>)}</nav>)}<Socials site={site} /><Copyright site={site} /></div></footer></div></>); };

const Home: ThemeKit["Home"] = ({ site }) => {
  const { homepage: h, current } = site, events = programmeEvents(site), dates = editionDates(site), planned = tentativeDates(site.current);
  const cats = (g: string) => site.categories.filter((c) => c.grouping === g && events.some((e) => e.category_id === c.id));
  const own = site.artists.filter((a) => a.edition_id === current?.id);
  const photos = site.gallery.slice(0, 6), merch = site.merch.filter((m) => m.edition_id === current?.id), sponsors = site.sponsors;
  return <>
    <section className="my-hero"><Chakra /><HeroStage /><div className="my-hero-words">{/^vitopia/i.test(h.heroTitle) && current ? <MayaTitle year={String(current.year).slice(-2)} /> : <h1 className="my-plain">{h.heroTitle}</h1>}<p>{h.heroLead.split(/(VIT-AP)/).map((s, i) => i % 2 ? <span key={i} className="nobr">{s}</span> : s)}</p>{h.showCountdown && dates && current?.starts_at && <div className="my-when"><p>{dates}, from {formatIst(current.starts_at, "time")}</p><Countdown to={current.starts_at} label={current.name} /></div>}<div className="actions"><SiteLink className="btn" href="/events">{h.primaryLabel}</SiteLink><SiteLink className="btn btn-quiet" href="/artists">Meet the artists</SiteLink></div></div>
      {site.config.heroAssets.length > 0 && <div className="my-hero-photos">{site.config.heroAssets.map((a) => <Photo key={a.url} media={{ id: a.url, url: a.url, alt: a.alt, credit: "", width: 900, height: 1200 }} sizes="30vw" />)}</div>}</section>
    <section className="my-about"><div className="my-court" aria-hidden><i /><Person name="kasavu" /><Person name="dancer" /><Person name="pochampally" /></div><div><h2>{h.aboutTitle}</h2><p>{h.aboutBody}</p><SiteLink href="/about">More about VITopia</SiteLink>
      {h.showCountdown && !dates && <div className="my-date"><h3>{current?.name}</h3><p>{(planned && `Tentatively ${planned}. The countdown starts once the dates are confirmed.`) ?? "Dates will be announced here."}</p></div>}</div></section>
    {h.showArtists && current && <GuestReveal guests={own.filter((a) => a.is_revealed).sort((a, b) => Number(b.is_headliner) - Number(a.is_headliner)).slice(0, 4).map((a) => a.name)} />}
    {h.showMerch && <section className="my-line my-merch"><h2>Merchandise</h2>{merch.length ? <><MerchShelf site={site} items={merch.slice(0, 4)} /><SiteLink className="btn btn-quiet" href="/merchandise">All merchandise</SiteLink></> : <MerchTeaser edition={current?.name} link />}</section>}
    {h.showSports && <section className="my-chart"><h2>Sports</h2><div className="my-stars">{cats("sports").map((c) => <div key={c.id}><h3>{c.name}</h3><ul>{[...new Map(events.filter((e) => e.category_id === c.id).map((e) => [e.title.replace(/ \((Wo)?[Mm]en\)$/, ""), e])).entries()].map(([t, e]) => <li key={e.id}><Star /><SiteLink href={`/events/${e.slug}`} data-loader={loaderFor(e.title, "sports")}>{t}</SiteLink></li>)}</ul></div>)}</div><SiteLink className="btn" href="/sports">All sports</SiteLink></section>}
    {h.showCulturals && <section className="my-doors"><h2>Culturals</h2><ul>{cats("cultural_prime").map((c) => <li key={c.id}><SiteLink href={`/culturals?category=${c.slug}`}><span className="my-door" aria-hidden><i /><Figure name={FIGURE_FOR[c.slug] ?? "actor"} /></span><h3>{c.name}</h3><p>{c.description}</p></SiteLink></li>)}</ul><SiteLink className="btn" href="/culturals">All cultural events</SiteLink></section>}
    {h.showSponsors && <section className="my-line my-partners"><h2>Sponsors</h2>{sponsors.length ? <Sponsors site={site} sponsors={sponsors} /> : <><div className="my-seat" aria-hidden><BeatRing spin={90} /><b>Your brand</b></div><p>{current?.name ?? "VITopia"} partners will be announced here.</p></>}<SiteLink className="btn btn-quiet" href="/sponsors">{sponsors.length ? "All sponsors" : "Become a partner"}</SiteLink></section>}
    {h.showGallery && photos.length > 0 && <section className="my-line"><h2>Gallery</h2><Gallery site={site} items={photos} /></section>}
    {h.showEditions && <section className="my-line"><h2>Previous editions</h2><Editions site={site} editions={site.editions.filter((e) => e.id !== current?.id)} /></section>}
  </>;
};
const PageHead: ThemeKit["PageHead"] = ({ title, lead, children }) => <section className="my-head"><BeatRing spin={90} /><div><h1>{title}</h1>{lead && <p>{lead}</p>}{children}</div></section>;
const EventGrid: ThemeKit["EventGrid"] = ({ site, events }) => <ul className="my-grid">{events.map((e) => { const c = categoryOf(site, e), img = mediaOf(site, e.image_id), reg = registrationFor(site, e); return <li key={e.id}><div className="my-orb">{img ? <Photo media={img} sizes="140px" /> : <Figure name={figureFor(e.title, c.slug)} />}</div><div><h3><SiteLink href={`/events/${e.slug}`} data-loader={loaderFor(e.title, c.grouping)}>{e.title}</SiteLink></h3><p>{c.name}, {entryLabel(e).replace(/^\w/, (x) => x.toLowerCase())}</p>{whenLabel(e) && <p>{whenLabel(e)}</p>}{(reg.state === "open" || reg.state === "sold_out") && <b className="my-tag">{reg.state === "open" ? "Registration open" : "Sold out"}</b>}</div><BookmarkButton slug={e.slug} title={e.title} /></li>; })}</ul>;
const EventDetail: ThemeKit["EventDetail"] = ({ site, event }) => { const c = categoryOf(site, event), img = mediaOf(site, event.image_id), reg = registrationFor(site, event), more = related(site, event);
  return <article className="my-detail"><div className="my-gate"><BeatRing spin={120} /><div>{img ? <Photo media={img} sizes="40vw" priority /> : <Figure name={figureFor(event.title, c.slug)} />}</div></div>
    <div className="my-glass"><CategoryLink site={site} event={event} /><h1>{event.title}</h1><EventFacts site={site} event={event} /><div className="reg-box"><RegisterLink site={site} event={event} reg={reg} />{reg.detail && <p>{reg.detail}</p>}</div><div className="actions"><BookmarkButton slug={event.slug} title={event.title} wide /><ShareButton title={event.title} path={`/events/${event.slug}`} /></div><EventBody site={site} event={event} /></div>
    {more.length > 0 && <div className="my-more"><h2>More events</h2><EventGrid site={site} events={more} /></div>}</article>; };
const Lineup: ThemeKit["Lineup"] = ({ site, artists }) => { const days = [...new Set(artists.map((a) => a.day_number))].sort((a, b) => (a ?? 99) - (b ?? 99));
  const one = (a: Artist) => { const img = mediaOf(site, a.image_id); return <li key={a.id} id={a.slug} className={a.is_headliner ? "head" : ""}>{img && <Photo media={img} sizes="260px" />}<strong>{a.name}</strong>{a.role && <span>{a.role}</span>}{!a.is_revealed && a.reveal_at && <Countdown to={a.reveal_at} label="Reveal" refreshAtZero />}</li>; };
  return <div className="my-voices">{days.map((d) => <section key={d ?? 0}>{d && <h3><Star />Day {d}</h3>}<ul>{artists.filter((a) => a.day_number === d).sort((a, b) => Number(b.is_headliner) - Number(a.is_headliner)).map(one)}</ul></section>)}</div>; };
const Timetable: ThemeKit["Timetable"] = ({ site, days }) => <div className="my-path">{days.map((d) => <section key={d.day} id={d.day}><h2>{formatIst(d.first, "dayLong")}</h2><ol>{d.items.map((i) => { const ev = site.events.find((e) => e.id === i.event_id); return <li key={i.id}><Star /><div className="my-glass"><time dateTime={i.starts_at}>{i.time_tba ? "Time not listed" : formatIst(i.starts_at, "time")}</time><strong>{ev ? <SiteLink href={`/events/${ev.slug}`} data-loader={loaderFor(ev.title, categoryOf(site, ev).grouping)}>{i.title}</SiteLink> : i.title}</strong>{i.description && <p>{i.description}</p>}{i.venue && <p>{i.venue}</p>}</div></li>; })}</ol></section>)}</div>;
const Gallery: ThemeKit["Gallery"] = ({ site, items }) => <ul className="my-gallery">{items.map((g) => { const m = mediaOf(site, g.media_id); return m && <li key={g.id}><figure><Photo media={m} sizes="(max-width: 640px) 100vw, 40vw" /><figcaption>{[g.caption || m.alt, m.credit && `Photo: ${m.credit}`].filter(Boolean).join(". ")}</figcaption></figure></li>; })}</ul>;
const TIERS = ["title", "platinum", "gold", "silver", "partner", "media"];
const Sponsors: ThemeKit["Sponsors"] = ({ site, sponsors }) => <ul className="my-sponsors">{[...sponsors].sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier)).map((s) => { const m = mediaOf(site, s.logo_id); return <li key={s.id} data-tier={s.tier}><a href={s.url || undefined} target="_blank" rel="noopener sponsored"><span className="my-medal"><BeatRing spin={60} /><span>{m ? <Photo media={m} sizes="260px" /> : <strong>{s.name}</strong>}</span></span><span>{s.tier === "partner" ? "Partner" : `${s.tier} ${s.tier === "title" ? "sponsor" : "partner"}`}</span></a></li>; })}</ul>;
const Editions: ThemeKit["Editions"] = ({ editions }) => <ol className="my-editions">{editions.map((e) => <li key={e.id}><SiteLink href={`/editions/${e.slug}`}><b>{e.year}</b><span className="sr-only">{e.name}</span><p>{e.highlights.split(/\r?\n/).slice(0, 2).join(", ")}</p></SiteLink></li>)}</ol>;
const Notice: ThemeKit["Notice"] = ({ title, body, action }) => <div className="my-glass my-notice"><BeatRing spin={0} /><div><h2>{title}</h2><p>{body}</p>{action}</div></div>;
export const maya: ThemeKit = { Shell, Home, PageHead, EventGrid, EventDetail, Lineup, Timetable, Gallery, Sponsors, Editions, Notice };
