"use client";
import { file } from "@/lib/files";
import { useRef, useState } from "react";
import { BROCHURE, BROCHURE_SIZE, PAGES, PICTURES, SPONSOR_CONTACT as WHO } from "@/lib/partnership";
import { Mail, Phone } from "lucide-react";
import "./partnership.css";

const at = (i: number, w: number) => file(`/art/brochure/page-${PICTURES[i]}-${w}.webp`);

/** The sponsorship brochure as it was made: eight A4 sheets, one under the other. A sheet opens larger, to read the small print on a phone. */
export function Partnership() {
  const box = useRef<HTMLDialogElement>(null), [big, setBig] = useState<number | null>(null);
  const links = <p className="pb-do"><a className="btn pa-down" href={BROCHURE} download>Download brochure</a><a className="btn btn-quiet" href={`mailto:${WHO.email}?subject=Sponsorship%20for%20VITOPIA%202027`}>Write to the sponsorship team</a></p>;
  return <section className="pb" aria-labelledby="pb-name"><h2 id="pb-name">Sponsorship brochure</h2>{links}<p className="pb-note">{BROCHURE_SIZE}. Select a page to enlarge it.</p>
    <ol role="list">{PAGES.map((says, i) => <li key={i}><button type="button" aria-label={`Enlarge page ${i + 1}`} onClick={() => { setBig(i); box.current?.showModal(); box.current?.scrollTo(0, 0); }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- two ready sizes of each page */}
      <img src={at(i, 900)} srcSet={`${at(i, 900)} 900w, ${at(i, 1700)} 1700w`} sizes="(min-width: 900px) 820px, 94vw" width={1700} height={2404} alt={`Page ${i + 1} of 8. ${says}`} loading={i ? "lazy" : "eager"} decoding="async" /></button></li>)}</ol>
    {links}
    <address className="pb-who"><h3>Sponsorship contact</h3><b>{WHO.name}</b><a href={`mailto:${WHO.email}?subject=Sponsorship%20for%20VITOPIA%202027`}><Mail size={18} aria-hidden />{WHO.email}</a><a href={`tel:${WHO.phone}`}><Phone size={18} aria-hidden />{WHO.phone}</a></address>
    <dialog ref={box} className="pb-big" aria-label="Brochure page, enlarged" onClose={() => setBig(null)}><button type="button" className="btn" onClick={() => box.current?.close()}>Close</button>
      {/* eslint-disable-next-line @next/next/no-img-element -- the larger of the two sizes */}
      {big !== null && <img src={at(big, 1700)} width={1700} height={2404} alt={PAGES[big]} />}</dialog></section>;
}
