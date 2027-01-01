import type { ReactNode } from "react";
import { file } from "@/lib/files";
import "./opening.css";

/** The boards, or the mown stripes, of the floor: all run to one far point. */
const STRIPES = Array.from({ length: 12 }, (_, i) => { const at = (n: number, y: number) => Math.round(720 + (n - 12) * (y ? 260 : 96)); return `M${at(i * 2, 0)} 0H${at(i * 2 + 1, 0)}L${at(i * 2 + 1, 1)} 400H${at(i * 2, 1)}Z`; });
const same = { decoding: "async", draggable: false, suppressHydrationWarning: true } as const;

/** What the Sports, Culturals and Pro shows pages open with: the page's name in letters like the VITOPIA title of the home page (its h1), its days, the lights, Central Block at night and a floor in the page's own colour. The photographs, `children`, stand on that floor. */
export function Opening({ page, title, ratio, phone = ratio, dates, lines, children, foot }: { page: "sports" | "culturals" | "shows"; title: string; /** The title picture, and the one for phones where that has another shape. */ ratio: [number, number]; phone?: [number, number]; dates: string | null; /** White lines on the floor. */ lines?: ReactNode; children: ReactNode; foot?: ReactNode }) {
  const art = `/art/title-${page}2`;
  return <section className={`opening op-${page}`} aria-label={title}>
    <div className="op-beams" aria-hidden="true"><i /><i /><i /><i /></div>
    <div className="op-title">
      <h1><picture><source type="image/avif" media="(max-width: 760px)" srcSet={file(`${art}_m.avif`)} width={phone[0]} height={phone[1]} suppressHydrationWarning /><source type="image/webp" media="(max-width: 760px)" srcSet={file(`${art}_m.webp`)} width={phone[0]} height={phone[1]} suppressHydrationWarning /><source type="image/avif" srcSet={file(`${art}.avif`)} suppressHydrationWarning /><img {...same} src={file(`${art}.webp`)} alt={title} width={ratio[0]} height={ratio[1]} fetchPriority="high" /></picture></h1>
      {dates && <p>{dates}</p>}
    </div>
    <div className="op-stage">
      <picture className="op-campus"><source type="image/avif" media="(max-width: 760px)" srcSet={file("/art/night_m.avif")} width={1053} height={560} suppressHydrationWarning /><source type="image/webp" media="(max-width: 760px)" srcSet={file("/art/night_m.webp")} width={1053} height={560} suppressHydrationWarning /><source type="image/avif" srcSet={file("/art/night_2k.avif")} suppressHydrationWarning /><img {...same} src={file("/art/night_2k.webp")} alt="" width={2000} height={560} fetchPriority="high" /></picture>
      <svg className="op-floor" viewBox="0 0 1440 400" preserveAspectRatio="none" aria-hidden="true"><path className="op-ground" d="M0 0H1440V400H0Z" />{STRIPES.map((d) => <path key={d} d={d} fill="#fff" opacity=".07" />)}{lines && <g fill="none" stroke="#eafff4" strokeOpacity=".62" strokeWidth="3">{lines}</g>}</svg>
      {children}
    </div>
    {foot}
  </section>;
}
/** The figures under an opening. */
export function Tally({ of }: { of: [string, string][] }) { return <dl className="op-tally">{of.map(([n, what]) => <div key={what}><dt>{what}</dt><dd>{n}</dd></div>)}</dl>; }
