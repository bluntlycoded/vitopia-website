import { Barlow_Condensed, Inter } from "next/font/google";
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { AGREED, AWARDS, BROCHURE, BROCHURE_SIZE, CAMPUS, CONVENOR, DAYS, FESTIVAL, GROWTH, IDEAS, LEGACY, LEVELS, NO, OFFICE, PAST, REACH, SPECIAL, STARS, TABLE, WHO, WHY, YES } from "@/lib/partnership";
import { CONVENOR_MAIL } from "./People";
import "./partnership.css";

// the brochure's own two typefaces, downloaded on this page alone
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--pb-sans", preload: false, display: "swap" });
const barlow = Barlow_Condensed({ weight: ["700", "800"], subsets: ["latin"], variable: "--pb-tall", preload: false, display: "swap" });

const Photo = ({ name, alt = "", className }: { name: string; alt?: string; className?: string }) => <Image src={`/art/brochure/${name}.webp`} alt={alt} fill sizes="100vw" unoptimized className={className} />;
const Label = ({ children }: { children: ReactNode }) => <p className="pb-label">{children}</p>;
/** A line that waves across the page, as between the brochure's parts. */
const Wave = ({ of = "red" }: { of?: "red" | "cream" }) => <svg className="pb-wave" data-of={of} viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden focusable="false"><path d="M0 26C180 44 330 34 520 18S820 4 1000 22" vectorEffect="non-scaling-stroke" /></svg>;
const Dots = ({ words }: { words: readonly string[] }) => <ul className="pb-dots" role="list">{words.map((w) => <li key={w}>{w}</li>)}</ul>;
const Level = ({ i }: { i: number }) => { const l = LEVELS[i]!; return <div className="pb-level"><h3>{l.name}</h3><p className="pb-sum">{l.amount}</p><ul role="list">{l.gets.map((g) => <li key={g}>{g}</li>)}</ul></div>; };
const SPECTRUM = ["#fb6d84", "#ffb55f", "#f9d94e", "#5cd08b", "#57d0e9", "#7d86ee", "#b48cf8"];
const FRAMES = 20, STRIPS = [5, 1, 9, 14, 17];
const ICONS = {
  people: <><circle cx="24" cy="17" r="6" /><circle cx="11.500" cy="21" r="4.500" /><circle cx="36.500" cy="21" r="4.500" /><path d="M14 38c0-8 4-12.500 10-12.500S34 30 34 38ZM3.500 36c0-6 3-9 7.500-9 1.400 0 2.600.3 3.700.9A15 15 0 0 0 11.500 36ZM44.500 36c0-6-3-9-7.500-9-1.400 0-2.600.3-3.700.9A15 15 0 0 1 36.500 36Z" /></>,
  eye: <path fillRule="evenodd" d="M3 24S11 11.500 24 11.500 45 24 45 24 37 36.500 24 36.500 3 24 3 24Zm21 8.200a8.200 8.200 0 1 0 0-16.400 8.200 8.200 0 0 0 0 16.400Zm0-4.700a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z" />,
  star: <path d="m24 5 5.600 12.700 13.800 1.400-10.300 9.300 2.900 13.600L24 35.100 12 42l2.900-13.600L4.600 19.100l13.800-1.400Z" />,
};

/** The sponsorship brochure as a page: the same parts in the same order, with its photographs, lettering and colours. */
export function Partnership() {
  return <div className={`pb ${inter.variable} ${barlow.variable}`}>
    <section className="pb-cover"><div className="pb-fan" aria-hidden>{["guitar", "singer", "dance", "campus", "stage"].map((n) => <i key={n} data-of={n}><b><Photo name={n} /></b></i>)}
      <div className="pb-seal"><Image src="/brand/vitopia-logo-2027.webp" alt="" width={778} height={304} sizes="260px" unoptimized /></div></div>
      <div className="pb-title"><Label>Sponsorship brochure</Label><h2>VITOPIA <span>2027</span></h2><dl>{DAYS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><p className="pb-tag">One Spectrum. <span>Endless Experiences.</span></p>
        <p className="pb-do"><a className="btn pa-down" href={BROCHURE} download aria-describedby="pb-size">Download brochure</a></p></div>
      <div className="pb-prism" aria-hidden><svg viewBox="0 0 1440 150" preserveAspectRatio="none" focusable="false"><defs><linearGradient id="pb-light" gradientUnits="userSpaceOnUse" x1="190" y1="0" x2="1440" y2="0">{SPECTRUM.flatMap((c, i) => [<stop key={`${c}a`} offset={i / 7} stopColor={c} />, <stop key={`${c}b`} offset={(i + 1) / 7} stopColor={c} />])}</linearGradient></defs>
        <path fill="#24111f" d="M0 34C240 0 470 60 760 40S1240 0 1440 24V150H0Z" /><path fill="#12111a" d="M0 118C260 92 520 140 800 118S1250 92 1440 104V150H0Z" /><path className="pb-ray" stroke="#f4efe6" d="M0 78 190 91" /><path className="pb-ray" stroke="url(#pb-light)" d="M190 91C430 122 660 116 900 92S1290 70 1440 76" /></svg>
        <svg viewBox="0 0 108 116" focusable="false"><path fill="#b9b6ae" d="m52 5 14-3 39 94-14 13Z" /><path fill="#0d0c12" stroke="#f4efe6" strokeWidth="7" strokeLinejoin="round" d="M52 9 7 109h83Z" /></svg></div></section>

    <section className="pb-uni"><div className="pb-band"><Photo name="night" /></div><header><Label>The university</Label><h2 className="pb-line">About VIT-AP</h2><p>A multidisciplinary community from India and around the world</p></header>
      <ul className="pb-stats" role="list">{CAMPUS.map(([n, what]) => <li key={what}><b>{n}</b>{what}</li>)}</ul>
      <h3 className="pb-label">Rankings and awards</h3><div className="pb-awards"><p className="pb-first"><b>No.1</b><span><strong>India’s No.1 Emerging State Private University</strong>Outlook Rankings, 2022–24</span></p><ul role="list">{AWARDS.map(([a, by]) => <li key={a}><strong>{a}</strong>{by}</li>)}</ul></div>
      {GROWTH.map((g) => <div className="pb-grow" key={g.title}><h3>{g.title}</h3><ul role="list">{g.facts.map(([n, what, more]) => <li key={what}><b>{n}</b><strong>{what}</strong>{more}</li>)}</ul>{"note" in g && <p className="pb-note">{g.note}</p>}</div>)}
      <div className="pb-grow"><h3>Innovation and entrepreneurship</h3><ul className="pb-ideas" role="list">{IDEAS.map(([n, what]) => <li key={what}><b>{n}</b><strong>{what}</strong></li>)}</ul><p className="pb-note">Incubatee and patent figures as of May 2026.</p></div>
      <div className="pb-orbit"><Image src="/art/brochure/viswa.webp" alt="The VISWA-M payload, a small open cube of electronics" width={298} height={313} unoptimized /><div><h3>VISWA-M to orbit</h3><p><b>1 research payload launched on 18 July 2026</b></p><p><strong>VIT Satellite Wavelength Analysis Module</strong><br />Built by students and faculty to study the solar spectrum aboard SOLARAS. Vikram-1 launch vehicle, Grahaa Space partnership, Mission SIDDHI.</p></div></div></section>

    <section className="pb-fest"><Label>The flagship fest</Label><h2 className="pb-line">About VITOPIA</h2><p className="pb-lead">VIT-AP University’s annual international festival celebrating art, music, creativity and sporting excellence.</p>
      <ul className="pb-three" role="list"><li>Sporting tournaments</li><li>Cultural competitions</li><li>Professional shows</li></ul>
      <figure className="pb-stars"><div><Photo name="stars" alt="Seven artists on the letters of VITOPIA, over the festival’s main stage" /></div><figcaption aria-hidden>{STARS.map((s) => <span key={s}>{s}</span>)}</figcaption></figure>
      <p className="pb-label" data-of="green">Our legacy</p><h2 className="pb-caps">Stars who have lit up VITOPIA</h2><dl className="pb-legacy">{LEGACY.map(([k, names]) => <div key={k}><dt>{k}</dt><dd><Dots words={names} /></dd></div>)}</dl>
      <h3 className="pb-label">Why partner with VITOPIA</h3><ul className="pb-why" role="list">{(["people", "eye", "star"] as const).map((k, i) => <li key={k}><i><svg viewBox="0 0 48 48" fill="currentColor" aria-hidden focusable="false">{ICONS[k]}</svg></i>{["Connect with young audiences", "Enhance your brand visibility", "Be part of an unforgettable celebration"][i]}</li>)}<li><i><b>25,000+</b></i>Expected footfall</li></ul></section>

    <section className="pb-film" aria-label="VITOPIA 2026 in pictures"><Photo name="stage" className="pb-back" /><h2><span className="sr-only">VITOPIA 2026</span>{["VITOPIA", "2026"].map((w) => <span key={w} aria-hidden data-word={w}>{[...w].map((c, i) => <b key={i} style={{ "--n": i - (w.length - 1) / 2 } as CSSProperties}>{c}</b>)}</span>)}</h2>
      <div className="pb-strips" aria-hidden>{STRIPS.map((from, s) => <div key={s} style={{ "--s": s } as CSSProperties}>{Array.from({ length: 9 }, (_, i) => <span key={i}><Image src={`/art/brochure/film${((from + i - 1) % FRAMES) + 1}.webp`} alt="" width={384} height={256} unoptimized /></span>)}</div>)}</div></section>

    <section className="pb-past"><h2>Artists from past editions</h2><ul role="list">{PAST.map(([n, who]) => <li key={n} data-of={n}><i><b><Photo name={n} /></b></i><span>{who}</span></li>)}</ul></section>

    <section className="pb-offer"><div className="pb-top"><Photo name="offer" className="pb-back" /><Label>Partnership opportunities</Label><h2>Make your brand <em>part of the story.</em></h2><svg className="pb-bow" viewBox="0 0 250 40" aria-hidden focusable="false">{["#8f63d8", "#5f79e0", "#4aa8dc", "#58c48a", "#e6c84c", "#dd4a3c"].map((c, i) => <path key={c} fill="none" stroke={c} strokeWidth="3.200" d={`M0 ${10 + i * 5}C60 ${22 + i * 5} 110 ${16 + i * 5} 150 ${8 + i * 4.200}S220 ${i * 5} 250 ${4 + i * 5}`} />)}</svg><Wave /></div>
      <div className="pb-crowd"><Photo name="crowd" className="pb-back" /><p className="pb-label" data-of="coral">Headline partnership</p><Level i={0} /><Wave /><div className="pb-pair"><Level i={1} /><Level i={2} /></div></div>
      <div className="pb-rally"><Photo name="rally" className="pb-back" /><Wave of="cream" /><div className="pb-pair"><Level i={3} /><Level i={4} /></div></div></section>

    <section className="pb-two"><div className="pb-top"><Photo name="offer" className="pb-back" /><Label>The festival</Label><h2>Two celebrations. <em>One experience.</em></h2></div>
      <div className="pb-dates">{FESTIVAL.map((f, i) => <div key={f.name}><Photo name={i ? "culture" : "opening"} className="pb-back" /><h3>{f.name}</h3><p className="pb-big"><b>{f.days}</b>February 2027</p><p>{f.says}</p></div>)}</div>
      <div className="pb-world"><Photo name="world" alt="Students with the names of their countries in front of the VIT-AP campus" /><svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden focusable="false"><clipPath id="pb-waves" clipPathUnits="objectBoundingBox"><path d="M0 .09C.2 .1 .33 0 .55 .012S.86 .08 1 .07V.99C.84 .985 .66 .9 .46 .925S.16 1.01 0 .985Z" /></clipPath><path stroke="#efeae0" d="M0 90C200 100 330 0 550 12S860 80 1000 70" /><path stroke="#cd312f" d="M1000 990C840 985 660 900 460 925S160 1010 0 985" /></svg><h2>India. The world. <em>One stage.</em></h2></div>
      <div className="pb-reach"><Photo name="folk" className="pb-back" />{REACH.map(([k, says]) => <div key={k}><h3>{k}</h3><p>{says}</p></div>)}</div></section>

    <section className="pb-glance"><Photo name="lights" className="pb-back" /><Label>Partnership overview</Label><h2>Partnerships at a glance</h2><Wave />
      <table><thead><tr><th scope="col">Benefits</th>{WHO.map((w) => <th key={w} scope="col">{w}</th>)}</tr></thead><tbody>{TABLE.map(([what, cells]) => <tr key={what}><th scope="row">{what}</th>{cells.map((c, i) => <td key={WHO[i]} data-who={WHO[i]} data-is={c === YES ? "yes" : c === NO ? "no" : c === AGREED ? "later" : "other"}>{c === YES ? "Yes" : c === NO ? <><span aria-hidden>–</span><span className="sr-only">No</span></> : c}</td>)}</tr>)}</tbody></table>
      <p className="pb-note">“To be agreed” means the specific scope is negotiated.</p>
      <h3 className="pb-label" data-of="coral">Special partnerships</h3><Dots words={SPECIAL.map((s) => `${s} Partner`)} /><h3 className="pb-label" data-of="coral">Why partner with VITOPIA?</h3><Dots words={WHY} /></section>

    <section className="pb-end"><i className="pb-dashes" aria-hidden /><Label>Contact the VITOPIA office</Label><h2>Let’s create something <em>extraordinary.</em></h2><p>{OFFICE}</p><p className="pb-who"><strong>{CONVENOR}</strong><a href={`mailto:${CONVENOR_MAIL}`}>{CONVENOR_MAIL}</a></p>
      <p className="pb-do"><a className="btn pa-down" href={BROCHURE} download aria-describedby="pb-size">Download brochure</a><a className="btn btn-quiet" href={`mailto:${CONVENOR_MAIL}?subject=Sponsorship%20for%20VITOPIA%202027`}>Write to the convenor</a></p><p className="pb-note" id="pb-size">Brochure: {BROCHURE_SIZE}</p><i className="pb-spectrum" aria-hidden /></section>
  </div>;
}
