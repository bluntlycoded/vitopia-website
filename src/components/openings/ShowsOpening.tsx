import type { CSSProperties } from "react";
import { file } from "@/lib/files";
import { Opening } from "./Opening";

/** What the big screen shows in turn, all from the main stage of VITopia 2026: the file in public/art/past26 and how far down the picture its middle is. */
const REEL: [string, number][] = [["7060", 60], ["2833", 55], ["7043", 50], ["2440", 45], ["6856", 45], ["7456", 45]];
const STRIPS = [0, 1, 2, 3, 4, 5, 6];
/** Phone lights in the crowd: scattered by a fixed rule, so the server and the browser draw the same ones; nearer ones are lower and larger. */
const LIGHTS = Array.from({ length: 170 }, (_, i) => { const at = (n: number) => ((i + 1) * n * (i + 7) * 0.6180339) % 1, y = at(1.37); return { x: Math.round(at(2.71) * 1440), y: Math.round(18 + y * y * 136), r: Math.round((1.3 + y * 3.4) * 10) / 10, fade: Math.round(Math.min(1, 1.5 - y) * 100) / 100 }; });

/** A truss from one point to another: two rails with a zigzag of bars between them. */
const truss = (x: number, y: number, long: number, wide: number, down = false) => { const n = Math.round(long / wide), at = (a: number, b: number) => down ? `${x + b} ${y + a}` : `${x + a} ${y + b}`; return `M${at(0, 0)}L${at(long, 0)}M${at(0, wide)}L${at(long, wide)}M${at(0, 0)}` + Array.from({ length: n }, (_, i) => `L${at(((i + 1) * long) / n, i % 2 ? 0 : wide)}`).join(""); };
const LAMPS = [170, 293, 416, 539, 661, 784, 907, 1030], EDGE = Array.from({ length: 47 }, (_, i) => 48 + i * 24);

/** The main stage, built right over Central Block so that it hides the building: towers and a truss with moving lights, speakers, a curved screen of seven panels on which last year's photographs roll in one panel after the other, a deck with a lit edge and jets of smoke, over a crowd of phone lights. */
export function ShowsOpening({ dates }: { dates: string | null }) {
  return <Opening page="shows" title="Pro shows" ratio={[1871, 540]} phone={[1173, 980]} dates={dates}>
    <div className="op-rig">
    <div className="op-screen" role="img" aria-label="Photographs of the main stage at VITopia 2026">{STRIPS.map((s) => <div key={s} style={{ "--s": s } as CSSProperties}>{REEL.map(([f, y], i) => <span key={f} style={{ "--i": i } as CSSProperties}><picture><source media="(max-width: 760px)" srcSet={file(`/art/past26/${f}_m.webp`)} suppressHydrationWarning /><img src={file(`/art/past26/${f}.webp`)} alt="" width={1440} height={960} fetchPriority={i === 0 ? "high" : i > 1 ? "low" : undefined} decoding="sync" draggable={false} style={{ objectPosition: `50% ${y}%` }} suppressHydrationWarning /></picture></span>)}</div>)}</div>
      <div className="op-heads" aria-hidden="true">{LAMPS.map((x, i) => <i key={x} style={{ left: `${x / 12}%`, "--i": i } as CSSProperties} />)}</div>
      <svg className="op-frame" viewBox="0 0 1200 600" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="op-deck" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#6a4bd0" /><stop offset="1" stopColor="#1d1450" /></linearGradient><linearGradient id="op-face" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#1a1246" /><stop offset="1" stopColor="#080720" /></linearGradient></defs>
        <path fill="#0a0a26" d="M22 14H1178V84H22ZM22 54H58V500H22ZM1142 54H1178V500H1142Z" />
        <g fill="none" stroke="#a9aede" strokeWidth="3" strokeLinejoin="round"><path d={truss(24, 16, 1152, 36)} /><path d={truss(24, 52, 446, 34, true)} /><path d={truss(1142, 52, 446, 34, true)} /></g>
        {LAMPS.map((x) => <g key={x}><path d={`M${x - 11} 52h22v9h-22Z`} fill="#c3c7ee" /><path d={`M${x - 10} 61h20l4 17h-28Z`} fill="#15153a" stroke="#a9aede" strokeWidth="2" /><ellipse cx={x} cy="78" rx="13" ry="5" fill="#fff6d8" /></g>)}
        {[72, 1072].map((x, side) => <g key={x} fill="#101030" stroke="#7a80bf" strokeWidth="2">{[0, 1, 2, 3, 4, 5].map((n) => <path key={n} d={`M${x + (side ? n * 2.4 : n * -2.4) } ${92 + n * 25}h56v22h-56Z`} />)}</g>)}
        <path d="M84 492H1116L1186 548H14Z" fill="url(#op-deck)" /><path d="M14 548H1186V594H14Z" fill="url(#op-face)" /><path d="M500 548h200l14 15H486Z" fill="#4a34a0" /><path d="M486 563h228l14 15H472Z" fill="#372680" /><path d="M472 578h256l14 16H458Z" fill="#281b62" />
        {[0, 1].map((k) => <g key={k} className="op-edge" fill="#ffd98a">{EDGE.filter((x, i) => i % 2 === k).map((x) => <circle key={x} cx={x} cy="548" r="4.2" />)}</g>)}
      </svg>
      <div className="op-smoke" aria-hidden="true"><i /><i /><i /><i /></div>
    </div>
    <div className="op-lights" aria-hidden="true">{[0, 1].map((k) => <svg key={k} viewBox="0 0 1440 250" preserveAspectRatio="xMidYMin slice">{LIGHTS.filter((_, i) => i % 2 === k).map((l) => <g key={l.x + "-" + l.y} opacity={l.fade}><circle cx={l.x} cy={l.y} r={l.r * 3.2} opacity=".16" /><circle cx={l.x} cy={l.y} r={l.r} /></g>)}</svg>)}</div>
    <p className="op-when">The main stage at VITOPIA 2026</p>
  </Opening>;
}
