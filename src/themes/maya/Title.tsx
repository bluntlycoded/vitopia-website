import type { CSSProperties } from "react";
import { BOX, W, WORD, YEAR, type Glyph, type P } from "./letters";

const s = (n: number) => Math.round(n * 1000) / 10;
const path = (p: readonly P[]) => `M${p.map(([x, y]) => `${s(x)} ${s(-y)}`).join("L")}`;
/** A plain letter in one flat colour with a dark edge. */
const Letter = ({ g, i }: { g: Glyph; i: number }) => { const d = g.lines.map(path).join(""); return <g transform={`translate(${s(g.x)} 0)`}><g className="tl" style={{ "--n": i } as CSSProperties} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke="#0b0824" strokeWidth={s(W) + 9} /><path d={d} stroke="currentColor" strokeWidth={s(W) - 3} /></g></g>; };

/** VITopia and the year in plain, sharp letters. */
export function MayaTitle({ year }: { year: string }) {
  const h = s(BOX.top - BOX.bottom), top = s(-BOX.top);
  return <h1 className="my-title"><span className="sr-only">VITopia {year}</span>
    <svg data-title="word" viewBox={`${s(BOX.word.x)} ${top} ${s(BOX.word.w)} ${h}`} aria-hidden focusable="false">{WORD.map((g, i) => <Letter key={g.name} g={g} i={i} />)}</svg>
    <svg data-title="year" viewBox={`${s(BOX.year.x)} ${top} ${s(BOX.year.w)} ${h}`} aria-hidden focusable="false">{year === "27" ? YEAR.map((g, i) => <Letter key={g.name} g={g} i={i + 7} />) : <text x="0" y="0" fontSize="190" fill="currentColor">{year}</text>}</svg></h1>;
}
