import { BOX, GARLAND, TRACK, X } from "./letters";

const s = (n: number) => Math.round(n * 1000) / 10;
const pts = (p: readonly (readonly [number, number])[], dx = 0) => p.map(([x, y]) => `${s(x + dx)} ${s(-y)}`);
/** Smooth line through points (Catmull-Rom written as cubic curves). */
const curve = (p: readonly (readonly [number, number])[]) => p.slice(1).reduce((d, b, i) => { const a = p[i]!, z = p[i - 1] ?? a, c = p[i + 2] ?? b; return `${d} C${s(a[0] + (b[0] - z[0]) / 6)} ${s(-(a[1] + (b[1] - z[1]) / 6))} ${s(b[0] - (c[0] - a[0]) / 6)} ${s(-(b[1] - (c[1] - a[1]) / 6))} ${s(b[0])} ${s(-b[1])}`; }, `M${pts([p[0]!])[0]}`);
const G = ({ at, name, children }: { at: number; name: string; children: React.ReactNode }) => <g transform={`translate(${s(at)} 0)`}><g className={`tl tl-${name}`}>{children}</g></g>;
const Bat = ({ x, turn, grip }: { x: number; turn: number; grip: string }) => <g transform={`translate(${x} -3) rotate(${turn})`}><rect x="-5.5" y="-172" width="11" height="62" rx="5" fill={grip} /><path d="M-5 -160h10M-5 -150h10M-5 -140h10M-5 -130h10" stroke="#0004" strokeWidth="2" /><path d="M-5 -116 L-15 -100 V-7 Q-15 0 -8 0 H8 Q15 0 15 -7 V-100 L5 -116Z" fill="url(#mt-wood)" /><path d="M0 -108V-3" stroke="#a9743a" strokeWidth="2" opacity=".55" /><rect x="-15" y="-78" width="30" height="16" fill={grip} /></g>;
const flower = (r: number) => Array.from({ length: 10 }, (_, i) => <ellipse key={i} cx="0" cy={-r * 0.62} rx={r * 0.32} ry={r * 0.42} transform={`rotate(${i * 36})`} />);
/** 12 dark patches of a football that face the viewer, placed by hand. */
const PATCH: [number, number, number, number][] = [[0, 0, 17, 0], [0, -43, 13, 180], [41, -13, 13, 252], [25, 35, 13, 324], [-25, 35, 13, 36], [-41, -13, 13, 108]];
const penta = (r: number) => Array.from({ length: 5 }, (_, i) => { const a = (i * 72 - 90) * Math.PI / 180; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(" ");

/** VITopia drawn letter by letter. The 3D scene finds these two drawings on the page and stands its own letters exactly over them. */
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
        <clipPath id="mt-foot"><circle r="55" /></clipPath><clipPath id="mt-basket"><circle r="50" /></clipPath>
      </defs>
      <G at={X.V} name="bat"><Bat x={54} turn={-16} grip="#D946EF" /><Bat x={72} turn={16} grip="#00B8AA" /><g transform="translate(63 -128)"><circle className="tl-dot" r="14" fill="url(#mt-red)" /><path d="M-5 -13Q3 0 -5 13M0 -14Q8 0 0 14" fill="none" stroke="#fff" strokeWidth="1.4" strokeDasharray="2.5 1.5" /></g></G>
      <G at={X.I} name="lamp"><path d="M3 0h40l-5 -11H27V-62q7 -4 0 -9v-46h13q8 -4 9 -15H-3q1 11 9 15h13v46q-7 5 0 9v51H8Z" fill="url(#mt-gold)" /><path className="tl-flame" d="M23 -172q15 20 0 38q-15 -18 0 -38Z" fill="url(#mt-flame)" /><path d="M4 -147q6 8 0 14q-6 -6 0 -14ZM42 -147q6 8 0 14q-6 -6 0 -14Z" fill="url(#mt-flame)" /></G>
      <G at={X.T} name="drum"><path d="M48 -110h30v94h10v16H38v-16h10Z" fill="url(#mt-gold)" /><path d="M48 -88h30M48 -60h30M48 -32h30" stroke="#7f1d5a" strokeWidth="6" /><path d="M8 -168Q63 -182 118 -168V-118Q63 -104 8 -118Z" fill="url(#mt-drum)" /><path d="M14 -166l18 48 18 -53 18 54 18 -53 18 48 8 -40" fill="none" stroke="#ffe9a8" strokeWidth="2.4" /><rect x="4" y="-171" width="9" height="56" rx="4" fill="url(#mt-gold)" /><rect x="113" y="-171" width="9" height="56" rx="4" fill="url(#mt-gold)" /></G>
      <G at={X.o} name="foot"><g transform="translate(56 -56)"><g clipPath="url(#mt-foot)"><circle r="55" fill="url(#mt-ball)" />{PATCH.map(([x, y, r, a]) => <g key={`${x},${y}`} transform={`translate(${x} ${y}) rotate(${a})`}><polygon points={penta(r)} fill="#14153a" /></g>)}<path d="M0 -17V-30M16 -5L29 -9M10 14L18 25M-10 14L-18 25M-16 -5L-29 -9" stroke="#14153a" strokeWidth="2.4" /></g></g></G>
      <G at={X.p} name="plume"><rect x="4" y="-118" width="17" height="174" rx="7" fill="url(#mt-cane)" /><path d="M4 -106h17M4 45h17" stroke="#EBC36B" strokeWidth="5" />{[-20, -4, 12, 28].map((y) => <ellipse key={y} cx="12.5" cy={y} rx="3" ry="4.5" fill="#2b1505" />)}<g transform="translate(62 -62)">{Array.from({ length: 40 }, (_, i) => <path key={i} d="M0 -34L2 -53L-2 -53Z" transform={`rotate(${i * 9})`} fill={i % 2 ? "#1fae6b" : "#7fdc6a"} />)}<circle r="41" fill="#1b8f5a" /><circle r="35" fill="#c8903a" /><circle r="26" fill="#00cfc4" /><path d="M0 -17C22 -24 24 8 0 18C-24 8 -22 -24 0 -17Z" fill="#1b1f9e" /></g></G>
      <G at={X.i} name="mic"><path d="M8 -86h24l-5 80q-7 8 -14 0Z" fill="#262a5e" /><path d="M8 -86h24l-1 13h-22Z" fill="url(#mt-gold)" /><circle cx="20" cy="-124" r="20" fill="url(#mt-ball)" /><path d="M1 -131q19 9 38 0M0 -122q20 10 40 0M4 -112q16 8 32 0M12 -142q-8 18 0 36M20 -144v40M28 -142q8 18 0 36" fill="none" stroke="#3b3f78" strokeWidth="1.6" /></G>
      <G at={X.a} name="basket"><g transform="translate(51 -51)"><g clipPath="url(#mt-basket)"><circle r="50" fill="url(#mt-orange)" /><path d="M-50 0H50M0 -50V50M-34 -50Q-6 0 -34 50M34 -50Q6 0 34 50" fill="none" stroke="#2c1206" strokeWidth="3.4" /></g></g><g className="tl-stick">{["#D946EF", "#FFD23F", "#00E5D4", "#FF5A36", "#FFD23F", "#D946EF", "#00E5D4", "#FF5A36"].map((c, i) => <rect key={i} x="97" y={-116 + i * 14.5} width="16" height="14.6" fill={c} />)}<circle cx="105" cy="-118" r="9" fill="url(#mt-gold)" /></g></G>
    </svg>
    <svg data-title="year" viewBox={`${s(BOX.year.x)} ${top} ${s(BOX.year.w)} ${h}`} aria-hidden focusable="false">{year === "27" ? <>
      <G at={X.two} name="track"><g fill="none" strokeLinejoin="round"><path d={curve(TRACK)} stroke="#c2482d" strokeWidth="34" /><path d="M0 -17H92" stroke="#c2482d" strokeWidth="34" />{[31, 11].map((w, i) => <g key={w}><path d={curve(TRACK)} stroke="#fff3e2" strokeWidth={w + 2} /><path d="M0 -17H92" stroke="#fff3e2" strokeWidth={w + 2} /><path d={curve(TRACK)} stroke={i ? "#e2653f" : "#d4532f"} strokeWidth={w - 2} /><path d="M0 -17H92" stroke={i ? "#e2653f" : "#d4532f"} strokeWidth={w - 2} /></g>)}</g><path d="M80 -33V-1" stroke="#fff" strokeWidth="6" strokeDasharray="4 4" /></G>
      <G at={X.seven} name="garland">{GARLAND.map(([x, y], i) => <g key={i} transform={`translate(${s(x)} ${s(-y)})`}><path d="M0 0q20 6 24 20q-18 0 -24 -20Z" fill="#1d8a4c" /><g fill={i % 2 ? "#ffcf24" : "#ff8a1c"}>{flower(16)}</g><g fill={i % 2 ? "#f5a800" : "#e85d04"}>{flower(9)}</g></g>)}</G>
    </> : <text x="0" y="0" fontSize="190" fill="#EBC36B">{year}</text>}</svg></h1>;
}
