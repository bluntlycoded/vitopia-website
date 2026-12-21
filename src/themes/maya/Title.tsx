import { BOX, TRACK, W, WORD, YEAR, type Glyph, type P } from "./letters";

const s = (n: number) => Math.round(n * 1000) / 10;
const path = (p: readonly P[]) => `M${p.map(([x, y]) => `${s(x)} ${s(-y)}`).join("L")}`;
const penta = (r: number) => Array.from({ length: 5 }, (_, i) => { const a = (i * 72 - 90) * Math.PI / 180; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(" ");
/** A normal letter: gold edge, coloured face, and its objects packed along the strokes. */
const Letter = ({ g, children }: { g: Glyph; children?: React.ReactNode }) => { const d = g.lines.map(path).join(""); return <g transform={`translate(${s(g.x)} 0)`}><g className={`tl tl-${g.name}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
  <path d={d} stroke="#6d3f12" strokeWidth={s(W) + 5} transform="translate(0 5)" /><path d={d} stroke="#ffdc82" strokeWidth={s(W) + 5} /><path d={d} stroke={g.fill} strokeWidth={s(W) - 1.5} />{children}
  {g.put.map((o, i) => <use key={i} href={`#mk-${o.k}`} transform={`translate(${s(o.x)} ${s(-o.y)}) rotate(${Math.round(-(o.r ?? 0) * 573) / 10}) scale(${o.s ?? 1})`} />)}
</g></g>; };
const HOME = path([[W / 2, W / 2], [1.24 - W / 2, W / 2]]), BEND = path(TRACK);

/** VITopia written in ordinary letters built out of sport and culture. The 3D scene finds these two drawings on the page and stands its own letters exactly over them. */
export function MayaTitle({ year }: { year: string }) {
  const h = s(BOX.top - BOX.bottom), top = s(-BOX.top);
  return <h1 className="my-title"><span className="sr-only">VITopia {year}</span>
    <svg data-title="word" viewBox={`${s(BOX.word.x)} ${top} ${s(BOX.word.w)} ${h}`} aria-hidden focusable="false">
      <defs>
        <linearGradient id="mt-wood" x1="0" x2="1"><stop offset="0" stopColor="#f6deaa" /><stop offset=".55" stopColor="#e3b873" /><stop offset="1" stopColor="#b98345" /></linearGradient>
        <linearGradient id="mt-gold" x1="0" x2="1"><stop offset="0" stopColor="#8a5a16" /><stop offset=".3" stopColor="#ffe9a8" /><stop offset=".6" stopColor="#ebb94a" /><stop offset="1" stopColor="#7d4f12" /></linearGradient>
        <linearGradient id="mt-drum" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ff6b6b" /><stop offset=".45" stopColor="#c8142d" /><stop offset="1" stopColor="#5e0616" /></linearGradient>
        <radialGradient id="mt-ball" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset=".6" stopColor="#dfe3f5" /><stop offset="1" stopColor="#7d82ad" /></radialGradient>
        <radialGradient id="mt-orange" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ffb45e" /><stop offset=".6" stopColor="#ee7420" /><stop offset="1" stopColor="#8b3506" /></radialGradient>
        <radialGradient id="mt-red" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ff7d72" /><stop offset=".6" stopColor="#c4161c" /><stop offset="1" stopColor="#5c060a" /></radialGradient>
        <radialGradient id="mt-flame" cx=".5" cy=".75" r=".7"><stop offset="0" stopColor="#fffbe0" /><stop offset=".5" stopColor="#ffc53d" /><stop offset="1" stopColor="#ff6a00" /></radialGradient>
        <linearGradient id="mt-cane" x1="0" x2="1"><stop offset="0" stopColor="#8f5a1e" /><stop offset=".35" stopColor="#f0c274" /><stop offset="1" stopColor="#7b4812" /></linearGradient>
        <g id="mk-bat"><rect x="-4.5" y="-50" width="9" height="36" rx="4" fill="#ff5fd2" /><path d="M-4 -44h8M-4 -37h8M-4 -30h8" stroke="#0005" strokeWidth="2" /><path d="M-4 -17L-13 -8V44Q-13 50 -7 50H7Q13 50 13 44V-8L4 -17Z" fill="url(#mt-wood)" /><path d="M0 -10V48" stroke="#a9743a" strokeWidth="2" opacity=".55" /><rect x="-13" y="8" width="26" height="12" fill="#ff5fd2" /></g>
        <g id="mk-ball"><circle r="16" fill="url(#mt-red)" /><path d="M-5 -15Q4 0 -5 15M1 -16Q10 0 1 16" fill="none" stroke="#fff" strokeWidth="1.6" strokeDasharray="2.5 1.5" /></g>
        <g id="mk-lamp"><path d="M-17 2Q0 8 17 2Q14 18 0 18T-17 2Z" fill="url(#mt-gold)" /><ellipse cx="0" cy="2.5" rx="17" ry="3.6" fill="#ffe9a8" /><path className="tl-flame" d="M0 -20q11 15 0 23q-11 -8 0 -23Z" fill="url(#mt-flame)" /></g>
        <g id="mk-drum"><path d="M-17 -12Q0 -20 17 -12V12Q0 20 -17 12Z" fill="url(#mt-drum)" /><path d="M-15 -12L-8 15L0 -16L8 15L15 -12" fill="none" stroke="#ffe9a8" strokeWidth="1.8" /><rect x="-20" y="-14" width="5" height="28" rx="2.4" fill="#fff1d6" /><rect x="15" y="-14" width="5" height="28" rx="2.4" fill="#fff1d6" /></g>
        <g id="mk-foot"><circle r="17" fill="url(#mt-ball)" /><polygon points={penta(6.4)} fill="#14153a" />{[0, 72, 144, 216, 288].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0 -6V-12" stroke="#14153a" strokeWidth="1.3" /><path d="M-5 -16.2Q0 -18 5 -16.2L3 -11.6H-3Z" fill="#14153a" /></g>)}</g>
        <g id="mk-flute"><rect x="-7" y="-72" width="14" height="144" rx="6" fill="url(#mt-cane)" /><path d="M-7 -62h14M-7 -54h14M-7 62h14" stroke="#ffe08a" strokeWidth="3.4" />{[-34, -20, -6, 8, 22, 36].map((y) => <ellipse key={y} cy={y} rx="2.6" ry="3.8" fill="#2b1505" />)}</g>
        <g id="mk-plume">{Array.from({ length: 20 }, (_, i) => <path key={i} d="M-2.6 -11L0 -18L2.6 -11Z" transform={`rotate(${i * 18})`} fill={i % 2 ? "#1fae6b" : "#9be86c"} />)}<circle r="13.4" fill="#1b8f5a" /><circle r="11" fill="#e0a23f" /><circle r="8" fill="#00d6ca" /><path d="M0 -5.4C7 -7.6 7.6 2.6 0 6C-7.6 2.6 -7 -7.6 0 -5.4Z" fill="#1b1f9e" /></g>
        <g id="mk-mic"><path d="M-10 -22H10L6 50Q0 54 -6 50Z" fill="#2c3170" /><rect x="-12" y="-27" width="24" height="9" rx="3" fill="url(#mt-gold)" /><rect x="-2.6" y="-6" width="5.2" height="12" rx="2" fill="#00E5D4" /><circle cy="-38" r="17" fill="url(#mt-ball)" /><path d="M-16 -43q16 7 32 0M-16 -35q16 8 32 0M-7 -53q-6 15 0 31M7 -53q6 15 0 31M0 -55v34" fill="none" stroke="#3b3f78" strokeWidth="1.4" /></g>
        <g id="mk-disco"><circle r="17" fill="url(#mt-ball)" /><path d="M-16 -6H16M-17 1H17M-15 8H15M-12 -12H12M-8 -15Q-14 0 -8 15M0 -17V17M8 -15Q14 0 8 15" fill="none" stroke="#6a55d8" strokeWidth="1.5" /></g>
        <g id="mk-basket"><circle r="17" fill="url(#mt-orange)" /><path d="M-17 0H17M0 -17V17M-12 -12Q-3 0 -12 12M12 -12Q3 0 12 12" fill="none" stroke="#2c1206" strokeWidth="1.8" /></g>
        <g id="mk-stick">{Array.from({ length: 9 }, (_, i) => <rect key={i} x="-6.5" y={-50 + i * 11.1} width="13" height="11.3" fill={["#ff5fd2", "#FFD23F", "#00E5D4", "#FF5A36"][i % 4]} />)}<circle cy="-51" r="7.4" fill="url(#mt-gold)" /><circle cy="51" r="7.4" fill="url(#mt-gold)" /></g>
        <g id="mk-flower">{[[17.5, 0, "#ff7a12", "#ffb703"], [12, 18, "#ff9a1f", "#ffcf24"], [7, 0, "#ffc53d", "#ffe27a"]].map(([r, turn, a, b]) => <g key={r as number} transform={`rotate(${turn})`}>{Array.from({ length: 10 }, (_, i) => <ellipse key={i} cy={-(r as number) * 0.66} rx={(r as number) * 0.27} ry={(r as number) * 0.36} transform={`rotate(${i * 36})`} fill={(i % 2 ? a : b) as string} />)}</g>)}<circle r="3" fill="#c84b00" /></g>
      </defs>
      {WORD.map((g) => <Letter key={g.name} g={g} />)}
    </svg>
    <svg data-title={year === "27" ? "year" : "other"} viewBox={`${s(BOX.year.x)} ${top} ${s(BOX.year.w)} ${h}`} aria-hidden focusable="false">{year === "27" ? <>
      <Letter g={YEAR[0]!}>{[27, 9].map((w) => <g key={w}><path d={BEND + HOME} stroke="#fff3e2" strokeWidth={w + 2.4} /><path d={BEND + HOME} stroke={w > 20 ? "#d4532f" : "#ea7a4d"} strokeWidth={w - 1.6} /></g>)}<path d="M101 -36V-4" stroke="#fff" strokeWidth="7" strokeDasharray="4 4" strokeLinecap="butt" /></Letter><Letter g={YEAR[1]!} />
    </> : <text x="0" y="0" fontSize="190" fill="#EBC36B">{year}</text>}</svg></h1>;
}
