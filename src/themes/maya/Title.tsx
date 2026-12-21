import type { CSSProperties } from "react";
import { BOX, W, WORD, YEAR, type Glyph, type P } from "./letters";

const s = (n: number) => Math.round(n * 1000) / 10;
const path = (p: readonly P[]) => `M${p.map(([x, y]) => `${s(x)} ${s(-y)}`).join("L")}`;
const outline = (g: Glyph) => g.lines.map(path).join("");

/** Every letter carries its own stone: light, body and shade. */
const JEWELS = [["#ff8a3c", "#e0123f", "#6d0733"], ["#ff5fa2", "#d4127c", "#5c0a52"], ["#5ff0d8", "#0fa596", "#054a5a"], ["#ffe06b", "#f59a12", "#8f3a05"], ["#d78bff", "#8a2be2", "#360c78"], ["#b8f46a", "#2fae3c", "#0a4d38"], ["#7cc8ff", "#1f6fec", "#141f86"], ["#fff0a0", "#ffb81f", "#a34a06"], ["#ffb36b", "#ff5a1f", "#8c1330"]];
const GOLD: [number, string][] = [[0, "#fff7cf"], [0.24, "#ffd45e"], [0.46, "#b4730f"], [0.52, "#fff0b0"], [0.72, "#e9a92b"], [1, "#7d4707"]];
const RIM: [number, string][] = [[0, "#fff3bf"], [0.5, "#d8952a"], [1, "#8a5410"]];
const Fade = ({ id, stops }: { id: string; stops: [number, string][] }) => <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-165" y2="5">{stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>;

/** A sharp gold letter with a jewel laid along its middle: stacked strokes of one path, no blur anywhere. */
const Letter = ({ g, i }: { g: Glyph; i: number }) => {
  const d = outline(g), w = s(W);
  const strokes: [string, number][] = [["#0b0824", w + 13], ["url(#tl-rim)", w + 4], ["#4a2503", w - 3], ["url(#tl-gold)", w - 7], ["#5b2f04", w * 0.34], [`url(#tl-j${i})`, w * 0.34 - 3]];
  return <g transform={`translate(${s(g.x)} 0)`}><g className="tl" style={{ "--n": i } as CSSProperties} fill="none" strokeLinecap="round" strokeLinejoin="round">{strokes.map(([c, sw], k) => <path key={k} d={d} stroke={c} strokeWidth={sw} />)}</g></g>;
};
/** One half of the name, with a band of light that crosses it now and then. */
function Part({ name, glyphs, from, box }: { name: "word" | "year"; glyphs: readonly Glyph[]; from: number; box: { x: number; w: number } }) {
  const x = s(box.x), w = s(box.w), top = s(-BOX.top), h = s(BOX.top - BOX.bottom);
  return <svg data-title={name} viewBox={`${x} ${top} ${w} ${h}`} aria-hidden focusable="false">
    <defs>{from === 0 && <><Fade id="tl-rim" stops={RIM} /><Fade id="tl-gold" stops={GOLD} /><linearGradient id="tl-light"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></>}
      {glyphs.map((_, i) => <Fade key={i} id={`tl-j${from + i}`} stops={JEWELS[from + i]!.map((c, k) => [k / 2, c])} />)}
      <mask id={`tl-mask-${name}`} maskUnits="userSpaceOnUse" x={x - 50} y={top - 50} width={w + 100} height={h + 100}><g fill="none" stroke="#fff" strokeWidth={s(W) - 3} strokeLinecap="round" strokeLinejoin="round">{glyphs.map((g) => <path key={g.name} d={outline(g)} transform={`translate(${s(g.x)} 0)`} />)}</g></mask></defs>
    {glyphs.map((g, i) => <Letter key={g.name} g={g} i={from + i} />)}
    <g mask={`url(#tl-mask-${name})`}><g transform="skewX(-18)"><rect className="tl-light" style={{ "--run": `${w + 300}px` } as CSSProperties} x={x - 160} y={top - 40} width="70" height={h + 80} fill="url(#tl-light)" /></g></g></svg>;
}
/** VITopia and the year in gold letters set with stones. */
export function MayaTitle({ year }: { year: string }) {
  return <h1 className="my-title"><span className="sr-only">VITopia {year}</span>
    <Part name="word" glyphs={WORD} from={0} box={BOX.word} />
    {year === "27" ? <Part name="year" glyphs={YEAR} from={7} box={BOX.year} />
      : <svg data-title="year" viewBox={`${s(BOX.year.x)} ${s(-BOX.top)} ${s(BOX.year.w)} ${s(BOX.top - BOX.bottom)}`} aria-hidden focusable="false"><text x="0" y="0" fontSize="190" fill="currentColor">{year}</text></svg>}</h1>;
}
