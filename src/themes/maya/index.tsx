import { file } from "@/lib/files";
import { Caption } from "@/components/shared/Caption";
import { EventPhotos } from "@/components/shared/PastPhotos";
import Image from "next/image";
import { AboutIcon, CulturalsIcon, GalleryIcon, MenuIcon, ScheduleIcon, ShowsIcon, SportsIcon } from "./DockIcons";
import { SOCIAL_ICONS } from "./SocialIcons";
import { Person } from "@/components/shared/Attire";
import { Announcements, LiveStrip } from "@/components/shared/Banners";
import { CategoryLink, EventBody, EventFacts, Photo, RegisterLink, editionDates, tentativeDates, related, whole, eventTitle } from "@/components/shared/bits";
import { Countdown } from "@/components/shared/Countdown";
import { BookmarkButton, ShareButton } from "@/components/shared/EventActions";
import { FIGURE_FOR, Figure, figureFor } from "@/components/shared/Figures";
import { MerchShelf, MerchTeaser } from "@/components/shared/Merch";
import { MenuDialog } from "@/components/shared/MenuDialog";
import { ModeSwitch } from "@/components/shared/ModeSwitch";
import { LIGHT_MODE } from "@/lib/theme/mode";
import { NavLink, SiteLink } from "@/components/shared/SiteContext";
import { categoryOf, mediaOf, programmeEvents, registrationFor } from "@/lib/content/site";
import { menus, NAV_MAIN, NAV_MENU } from "@/lib/navigation";
import { resolveColors } from "@/lib/theme/config";
import { formatIst } from "@/lib/time";
import type { Artist } from "@/types/content";
import type { ThemeKit } from "../types";
import { Chakra } from "./Chakra";
import { Dock } from "./Dock";
import { HeroStage } from "./HeroStage";
import { EventCards } from "./EventCards";
import { Fold } from "./Fold";
import { BeatRing, Foot } from "./Foot";
import { SportLoader } from "./SportLoader";
import { Veil } from "./Veil";
import { loaderFor } from "./sports";
import { Timetable } from "./Timetable";
import { MayaTitle } from "./Title";
import { RadioButton } from "../vx/RadioButton";
import { Haptics } from "./Haptics";
import { Press } from "./Press";
import { HomeLink } from "./HomeLink";
import { LettersRoll } from "./LettersRoll";
import { Sky } from "../vx/Sky";
import { isVxHome } from "../vx/when";

const Star = () => <svg viewBox="0 0 20 20" className="my-star" aria-hidden focusable="false"><path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8Z" /></svg>;

/** The social pages down the right side of every page: the same dial as the main menu, mirrored (placed by src/themes/vx/stage.css). */
const follow = (g: { instagram: string; facebook: string; linkedin: string; youtube: string }) => ([["Instagram", g.instagram], ["Facebook", g.facebook], ["LinkedIn", g.linkedin], ["YouTube", g.youtube || "https://www.youtube.com/@VITAP"]] as const).filter(([, u]) => u);

/** The pages named in the top bar itself where there is room, on either side of the logo; the side menu and the Menu button have the rest. */
const BAR = [[["/about", "About"], ["/team", "Team"], ["/sponsors", "Sponsors"], ["/merchandise", "Merch"]], [["/accommodation", "Accommodation"], ["/transportation", "Transportation"], ["/contact", "Contact"]]].map((side) => side.map(([href, label]) => ({ href: href!, label: label! })));
/** What each page of the side menu shows once the menu has flattened into its line of icons (stage.css). */
const DIAL_ICONS: Record<string, () => React.ReactNode> = { "/sports": SportsIcon, "/culturals": CulturalsIcon, "/pro-shows": ShowsIcon, "/schedule": ScheduleIcon, "/gallery": GalleryIcon, "/about": AboutIcon };
/** Where a side menu with fewer than its six pages puts each: on the same circle, as far apart, and in the middle of it (the six have their places in styles.css). */
const onDial = (i: number, n: number) => { const y = 260 + (i - (n - 1) / 2) * 88.4; return { top: `${y}px`, left: `${(Math.sqrt(160_000 - (y - 260) ** 2) - 303.2).toFixed(1)}px` }; };
const Shell: ThemeKit["Shell"] = ({ site, children }) => { const c = resolveColors("maya", site.config), { on, main, menu, more } = menus(site.hiddenPages), bar = BAR.map((side) => side.filter(on)); return (
  <><Haptics /><Press /><LettersRoll /><SportLoader /><Veil /><div className="my-sky"><Sky framed={isVxHome(site)} colors={[c.bg, c.primary, c.secondary, c.accent, c.highlight]} /></div>
    <header className="my-top"><i className="my-bar" aria-hidden />
      <div className="my-side"><HomeLink className="my-uni" label="VIT-AP University, to the home page">{(["vitap", "vitap_red"] as const).map((f) => <Image key={f} src={file(`/art/${f}.webp`)} alt="VIT-AP University" width={480} height={128} sizes="160px" />)}</HomeLink>{isVxHome(site) && <RadioButton />}
        {bar[0]!.length > 0 && <nav className="my-links" aria-label="About the festival">{bar[0]!.map(({ href, label }) => <NavLink key={href} href={href}>{label}</NavLink>)}</nav>}</div>
      <HomeLink label="VITopia home" className="my-brand"><Image src={file("/art/mark-2027-top.webp")} alt="VITopia" width={300} height={118} unoptimized preload fetchPriority="high" decoding="sync" /></HomeLink>
      <div className="my-side">{bar[1]!.length > 0 && <nav className="my-links" aria-label="Your visit">{bar[1]!.map(({ href, label }) => <NavLink key={href} href={href}>{label}</NavLink>)}</nav>}
      {on({ href: "/registration" }) && <SiteLink href="/registration" className="btn my-reg">Register</SiteLink>}{LIGHT_MODE && <ModeSwitch dark={c.bg} />}
      <MenuDialog icon={<MenuIcon />} decoration={<BeatRing />}><HomeLink label="VITopia home" className="my-brand"><Image src={file("/art/mark-2027-top.webp")} alt="VITopia" width={300} height={118} unoptimized /></HomeLink><ul className="menu-main"><li><HomeLink>Home</HomeLink></li>{menu.map((n) => <li key={n.href}><NavLink href={n.href}>{n.label}</NavLink></li>)}{isVxHome(site) && <li className="menu-phone"><RadioButton text /></li>}</ul>{more.map((g) => <Fold key={g.title} as="section" title={g.title}><ul>{g.items.filter((n) => !NAV_MENU.some((m) => m.href === n.href)).map((n) => <li key={n.href}><NavLink href={n.href}>{n.label}</NavLink></li>)}{g.title === "VITopia" && isVxHome(site) && <li className="menu-wide"><RadioButton text /></li>}</ul></Fold>)}</MenuDialog></div></header>
    {main.length > 0 && <nav className="my-orbit" aria-label="Main">{main.map((n, i) => <NavLink key={n.href} href={n.href} {...(main.length < NAV_MAIN.length ? { style: onDial(i, main.length) } : { className: `o${i}` })}><i aria-hidden>{DIAL_ICONS[n.href]?.()}</i><span>{n.label}</span></NavLink>)}</nav>}
    {isVxHome(site) && <nav className="my-orbit my-orbit-r" aria-label="Follow VITopia">{follow(site.general).map(([n, u], i) => <a key={n} href={u} target="_blank" rel="noopener noreferrer" className={`o${i + 1}`}><i aria-hidden>{SOCIAL_ICONS[n]}</i><span>{n}</span></a>)}</nav>}
    <Dock hidden={site.hiddenPages} />
    <div className="my-main"><Announcements site={site} /><LiveStrip site={site} /><main id="main">{children}</main>
      <Foot site={site} /></div></>); };

const Home: ThemeKit["Home"] = ({ site }) => {
  const { homepage: h, current } = site, events = programmeEvents(site), dates = editionDates(site), planned = tentativeDates(site.current);
  const cats = (g: string) => site.categories.filter((c) => c.grouping === g && events.some((e) => e.category_id === c.id));
  const photos = site.gallery.slice(0, 6), merch = site.merch.filter((m) => m.edition_id === current?.id), sponsors = site.sponsors;
  return <>
    <section className="my-hero"><Chakra /><HeroStage /><div className="my-hero-words">{/^vitopia/i.test(h.heroTitle) && current ? <MayaTitle year={String(current.year).slice(-2)} /> : <h1 className="my-plain">{h.heroTitle}</h1>}<p>{h.heroLead.split(/(VIT-AP)/).map((s, i) => i % 2 ? <span key={i} className="nobr">{s}</span> : s)}</p>{h.showCountdown && dates && current?.starts_at && <div className="my-when"><p>{dates}, from {formatIst(current.starts_at, "time")}</p><Countdown to={current.starts_at} label={current.name} /></div>}<div className="actions"><SiteLink className="btn" href="/events">{h.primaryLabel}</SiteLink><SiteLink className="btn btn-quiet" href="/artists">Meet the artists</SiteLink></div></div>
      {site.config.heroAssets.length > 0 && <div className="my-hero-photos">{site.config.heroAssets.map((a) => <Photo key={a.url} media={{ id: a.url, url: a.url, alt: a.alt, credit: "", width: 900, height: 1200 }} sizes="30vw" />)}</div>}</section>
    <section className="my-about"><div className="my-court" aria-hidden><i /><Person name="kasavu" /><Person name="dancer" /><Person name="pochampally" /></div><div><h2>{h.aboutTitle}</h2><p>{h.aboutBody}</p><SiteLink href="/about">More about VITopia</SiteLink>
      {h.showCountdown && !dates && <div className="my-date"><h3>{current?.name}</h3><p>{(planned && `Tentatively ${planned}. The countdown starts once the dates are confirmed.`) ?? "Dates will be announced here."}</p></div>}</div></section>
    {h.showMerch && <section className="my-line my-merch"><h2>Merchandise</h2>{merch.length ? <><MerchShelf site={site} items={merch.slice(0, 4)} /><SiteLink className="btn btn-quiet" href="/merchandise">All merchandise</SiteLink></> : <MerchTeaser edition={current?.name} link />}</section>}
    {h.showSports && <section className="my-chart"><h2>Sports</h2><div className="my-stars">{cats("sports").map((c) => <div key={c.id}><h3>{c.name}</h3><ul>{[...new Map(events.filter((e) => e.category_id === c.id).map((e) => [e.title.replace(/ \((Wo)?[Mm]en\)$/, ""), e])).entries()].map(([t, e]) => <li key={e.id}><Star /><SiteLink href={`/events/${e.slug}`} data-loader={loaderFor(e.title, "sports")}>{t}</SiteLink></li>)}</ul></div>)}</div><SiteLink className="btn" href="/sports">All sports</SiteLink></section>}
    {h.showCulturals && <section className="my-doors"><h2>Culturals</h2><ul>{cats("cultural_prime").map((c) => <li key={c.id}><SiteLink href={`/culturals?category=${c.slug}`}><span className="my-door" aria-hidden><i /><Figure name={FIGURE_FOR[c.slug] ?? "actor"} /></span><h3>{c.name}</h3><p>{c.description}</p></SiteLink></li>)}</ul><SiteLink className="btn" href="/culturals">All cultural events</SiteLink></section>}
    {h.sponsorsShown && <section className="my-line my-partners"><h2>Sponsors</h2>{sponsors.length ? <Sponsors site={site} sponsors={sponsors} /> : <><div className="my-seat" aria-hidden><BeatRing spin={90} /><b>Your brand</b></div><p>{current?.name ?? "VITopia"} partners will be announced here.</p></>}<SiteLink className="btn btn-quiet" href="/sponsors">{sponsors.length ? "All sponsors" : "Become a partner"}</SiteLink></section>}
    {h.showGallery && photos.length > 0 && <section className="my-line"><h2>Gallery</h2><Gallery site={site} items={photos} /></section>}
    {h.showEditions && <section className="my-line"><h2>Previous editions</h2><Editions site={site} editions={site.editions.filter((e) => e.id !== current?.id)} /></section>}
  </>;
};
const PageHead: ThemeKit["PageHead"] = ({ title, lead, children }) => <section className="my-head"><BeatRing spin={90} /><div><h1>{whole(title)}</h1>{lead && <p>{whole(lead)}</p>}{children}</div></section>;
const EventGrid: ThemeKit["EventGrid"] = EventCards;
const EventDetail: ThemeKit["EventDetail"] = ({ site, event }) => { const c = categoryOf(site, event), img = mediaOf(site, event.image_id), reg = registrationFor(site, event), more = related(site, event);
  return <article className="my-detail"><div className="my-gate"><BeatRing spin={120} /><div>{img ? <Photo media={img} sizes="40vw" priority /> : <Figure name={figureFor(event.title, c.slug)} />}</div></div>
    <div className="my-glass"><CategoryLink site={site} event={event} /><h1>{eventTitle(event.title)}</h1><EventFacts site={site} event={event} /><div className="reg-box"><RegisterLink site={site} event={event} reg={reg} />{reg.detail && <p>{reg.detail}</p>}</div><div className="actions"><BookmarkButton slug={event.slug} title={event.title} wide /><ShareButton title={event.title} path={`/events/${event.slug}`} /></div><EventBody site={site} event={event} /></div>
    <EventPhotos site={site} event={event} />
    {more.length > 0 && <div className="my-more"><h2>More events</h2><EventGrid site={site} events={more} /></div>}</article>; };
const Lineup: ThemeKit["Lineup"] = ({ site, artists }) => { const days = [...new Set(artists.map((a) => a.day_number))].sort((a, b) => (a ?? 99) - (b ?? 99));
  const one = (a: Artist) => { const img = mediaOf(site, a.image_id); return <li key={a.id} id={a.slug} className={a.is_headliner ? "head" : ""}>{img && <Photo media={img} sizes="260px" />}<strong>{a.name}</strong>{a.role && <>{" "}<span>{a.role}</span></>}{!a.is_revealed && a.reveal_at && <Countdown to={a.reveal_at} label="Reveal" refreshAtZero />}</li>; };
  return <div className="my-voices">{days.map((d) => <section key={d ?? 0}>{d && <h3><Star />Day {d}</h3>}<ul>{artists.filter((a) => a.day_number === d).sort((a, b) => Number(b.is_headliner) - Number(a.is_headliner)).map(one)}</ul></section>)}</div>; };
const Gallery: ThemeKit["Gallery"] = ({ site, items }) => <ul className="my-gallery">{items.map((g) => { const m = mediaOf(site, g.media_id); return m && <li key={g.id}><figure><Photo media={m} sizes="(max-width: 640px) 100vw, 40vw" /><Caption text={g.caption || m.alt} year={site.editions.find((e) => e.id === g.edition_id)?.year} credit={m.credit} /></figure></li>; })}</ul>;
const TIERS = ["title", "platinum", "gold", "silver", "partner", "media"];
const Sponsors: ThemeKit["Sponsors"] = ({ site, sponsors }) => <ul className="my-sponsors">{[...sponsors].sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier)).map((s) => { const m = mediaOf(site, s.logo_id); return <li key={s.id} data-tier={s.tier}><a href={s.url || undefined} target="_blank" rel="noopener noreferrer sponsored"><span className="my-medal"><BeatRing spin={60} /><span>{m ? <Photo media={m} sizes="260px" /> : <strong>{s.name}</strong>}</span></span><span>{s.tier === "partner" ? "Partner" : `${s.tier} ${s.tier === "title" ? "sponsor" : "partner"}`}</span></a></li>; })}</ul>;
const Editions: ThemeKit["Editions"] = ({ editions }) => <ol className="my-editions">{editions.map((e) => <li key={e.id}><SiteLink href={`/editions/${e.slug}`}><b>{e.year}</b><span className="sr-only">{e.name}</span><p>{e.highlights.split(/\r?\n/).filter(Boolean).slice(0, 2).map((h) => <span key={h}>{h.split(/,\s| at the /)[0]}</span>)}</p></SiteLink></li>)}</ol>;
const Notice: ThemeKit["Notice"] = ({ title, body, action }) => <div className="my-glass my-notice"><BeatRing spin={0} /><div><h2>{whole(title)}</h2><p>{whole(body)}</p>{action}</div></div>;
export const maya: ThemeKit = { Shell, Home, PageHead, EventGrid, EventDetail, Lineup, Timetable, Gallery, Sponsors, Editions, Notice };
