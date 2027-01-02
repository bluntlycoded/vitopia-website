import { file } from "@/lib/files";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getSite } from "@/lib/content/site";
import { themeKit } from "@/themes/registry";
import { SiteLink } from "@/components/shared/SiteContext";
import { AboutFilm } from "@/components/shared/AboutFilm";
import { AboutLife } from "@/components/shared/AboutLife";
import { Person } from "@/components/shared/Attire";
import { FestivalDays, festivalDays } from "@/components/shared/FestivalDays";
import { Paragraphs, UniversityLogo } from "@/components/shared/bits";
import "@/components/shared/about.css";
export const metadata: Metadata = { title: "About VITopia", description: "What VITopia is and where it happens: the annual sports and cultural festival of VIT-AP University, Amaravati." };
/** The numbers and the film of the first screen, as the organisers gave them on 30 December 2026. The film is VIT-AP's own, on its YouTube channel. */
const NUMBERS = [["10,000+", "Footfall", "/gallery"], ["50+", "Events", "/events"], ["3", "Pro-show nights", "/pro-shows"], ["₹15L+", "Prize pool", "/sports"]] as const;
const FILM = { id: "tbxojmIu_8g", title: "VITopia 2026 Official Aftermovie", length: "1:32", spoken: "1 minute 32 seconds" };
/** The first text of the dashboard, which this page says more fully. A text written there since takes its place. */
const FIRST = /^The annual festival of VIT-AP University, with sports, cultural \w+ and pro[ -]shows on one campus\.$/, FULL = "The annual flagship festival of VIT-AP University, uniting sports tournaments, cultural performances and electrifying pro shows on one grand campus.";
const Star = () => <svg viewBox="0 0 24 24" aria-hidden><path d="M12 0q1.300 10.700 12 12-10.700 1.300-12 12-1.300-10.700-12-12Q10.700 10.700 12 0Z" /></svg>;
const Icon = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 48 48" aria-hidden>{children}</svg>;
const Party = () => <svg className="abv-party" viewBox="0 0 520 300" aria-hidden fill="none" strokeLinecap="round">
  <g stroke="#ffbf50" strokeWidth="2.500"><path d="M8 196q60 84 214 92M20 236q70 50 190 56M512 196q-60 84-214 92M500 236q-70 50-190 56" opacity=".75" /></g>
  <g strokeWidth="4"><path d="M34 88q12-10 12 4t12 4 8 12" stroke="#b44df0" /><path d="M372 22q-12 4-4 12t-4 12-8 10" stroke="#2fc4b2" /><path d="M486 92q-12 0-8 10t-10 8-10 10" stroke="#ffbf50" /></g>
  {([[150, 20, "#ff5a94"], [176, 74, "#2fc4b2"], [172, 122, "#ff5a94"], [340, 78, "#b44df0"], [352, 116, "#2fc4b2"], [334, 160, "#ff5a94"], [60, 148, "#ffbf50"], [44, 206, "#2fc4b2"], [470, 160, "#ff5a94"], [488, 210, "#2fc4b2"], [462, 40, "#b44df0"]] as const).map(([x, y, c], i) => <rect key={i} x={x} y={y} width="11" height="6" rx="1.500" fill={c} transform={`rotate(${(i * 47) % 180} ${x + 5} ${y + 3})`} />)}
  {[[164, 46, 9], [330, 40, 7], [350, 190, 8], [26, 60, 6], [496, 130, 8]].map(([x, y, r], i) => <path key={i} d={`M${x} ${y! - r!}q1 ${r! - 1} ${r} ${r}-${r! - 1} 1-${r} ${r}-1-${r! - 1}-${r}-${r} ${r! - 1}-1 ${r}-${r}Z`} fill="#ffd98a" />)}
</svg>;

export default async function Page() {
  const site = await getSite();
  const kit = themeKit(site.theme);
  const { homepage: h, general: g } = site, days = festivalDays(site), dash = (range: string) => range.replace(" to ", " – ");
  return <><AboutLife /><section className="abv">
    <div className="abv-say"><div className="abv-title"><kit.PageHead site={site} title="About VITopia" rasa="shanta" /><Star /><Star /><Star /></div>
      <h2>{h.aboutTitle}</h2><Paragraphs text={FIRST.test(h.aboutBody.trim()) ? FULL : h.aboutBody} />
      {days?.sports && <ul className="abv-days">
        <li><SiteLink className="abv-box" href="/sports"><div><Icon><path d="m29 9 7 7-17 17q-3 3-6 0l-1-1q-3-3 0-6ZM33 12l8-8M11 34l-6 7" /><circle cx="12" cy="11" r="5" /><circle cx="38" cy="36" r="6" /></Icon><Icon><circle cx="24" cy="24" r="19" /><path d="M24 5v38M5 24h38M11 10.500q12 13.500 0 27M37 10.500q-12 13.500 0 27" /></Icon><Icon><circle cx="24" cy="24" r="19" /><path d="m24 16 8 6-3 9H19l-3-9ZM24 16V6M32 22l10-3M29 31l6 8M19 31l-6 8M16 22 6 19" /></Icon></div><em>Pre-fest sports</em><b>{dash(days.sports)}</b><span>Inter-college arenas</span></SiteLink></li>
        <li><SiteLink className="abv-box" href="/culturals"><div><Icon><rect x="24" y="5" width="15" height="19" rx="7.500" transform="rotate(38 31 14)" /><path d="M20 17q2 11 13 12M22 25 10 39q-2 3 1 4 4 0 5-4t6-2 6 5M26 11l10 8M5 20V9l9-2v10" /><circle cx="3.500" cy="20" r="2" /><circle cx="12" cy="17.500" r="2" /></Icon></div><em>Culturals &amp; pro shows</em><b>{dash(days.main)}</b><span>Headline concerts</span></SiteLink></li></ul>}
      <div className="abv-go"><p>Stage events are the headline competitions. <b>Registration is for both internal and external participants.</b></p><p>The VITopia Carnival holds the informal events around them.</p><div className="actions"><SiteLink className="btn" href="/events">See the events</SiteLink><SiteLink className="btn btn-quiet" href="/registration">Register now</SiteLink></div></div></div>
    <div className="abv-show"><AboutFilm {...FILM} /><ul className="abv-nums" aria-label="VITopia in numbers">{NUMBERS.map(([n, what, href]) => <li key={what}><SiteLink className="abv-box" href={href}><b>{n}</b><span>{what}</span></SiteLink></li>)}</ul>
      {/* eslint-disable @next/next/no-img-element */}
      <div className="abv-pair"><img src={file("/art/past26/4796_s.webp")} alt="Dancers in red and gold on the VITopia 2026 stage" loading="lazy" decoding="async" /><img src={file("/art/site26/football-men.webp")} alt="A football player taking a kick at VITopia 2026" loading="lazy" decoding="async" /></div>
      {/* eslint-enable @next/next/no-img-element */}
    </div>
    <div className="abv-folk" aria-hidden><Party /><Person name="kanchipuram" /><Person name="pancha" /><Person name="halfsaree" /></div>
  </section><div className="page about">
    <section className="sheet about-uni"><UniversityLogo site={site} /><h2>VIT-AP University</h2><p>VIT-AP University was established in 2017 in Amaravati, near Vijayawada in Andhra Pradesh. Its students run VITopia with faculty coordinators from across the schools.</p><p><a className="alone" href={g.universityUrl} target="_blank" rel="noopener noreferrer">Visit the university website</a></p></section>
    <section className="year-block"><h2>Previous editions</h2><kit.Editions site={site} editions={site.editions.filter((e) => e.id !== site.current?.id)} /></section>
    {site.faqs.length > 0 && <section className="sheet qa" id="questions"><h2>Questions, answered</h2>{site.faqs.map((f) => <details key={f.id}><summary>{f.question}</summary><div><Paragraphs text={f.answer} />{/next edition/i.test(f.question) && <FestivalDays site={site} />}</div></details>)}<div className="actions"><SiteLink className="btn btn-quiet" href="/contact">Ask us something else</SiteLink></div></section>}
  </div></>;
}
