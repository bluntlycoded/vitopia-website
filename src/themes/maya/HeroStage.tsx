import type { CSSProperties, ReactNode } from "react";
import { Face, HAIR, Limb, Person, SKIN } from "@/components/shared/Attire";

const vars = (v: Record<string, string | number>) => v as CSSProperties;
const Shoes = ({ d, c = "#fff" }: { d: string; c?: string }) => <path d={d} stroke={c} strokeWidth="13" strokeLinecap="round" />;

/** Bat over the shoulder, pads on, helmet under the lights. */
const Cricketer = () => { const s = SKIN[0]!; return <>
  <g transform="rotate(24 182 118)"><rect x="176" y="70" width="12" height="60" rx="6" fill="#D946EF" /><path d="M170 72 V-34 Q170 -46 182 -46 T194 -34 V72 L188 82 H176Z" fill="#E9C27C" /><path d="M182 -40V72" stroke="#A9743A" strokeWidth="2.5" /><path d="M170 8H194V24H170Z" fill="#00B8AA" /></g>
  <path d="M88 240 L66 430 H96 L112 290 L132 430 H162 L138 240Z" fill="#F4F6FF" /><path d="M64 330 H104 L98 432 H60 Z M122 330 H162 L170 432 H130Z" fill="#fff" stroke="#9AA3D4" strokeWidth="3" /><path d="M64 352H102M62 376H101M61 400H99M124 352H164M126 376H167M128 400H169" stroke="#9AA3D4" strokeWidth="3" /><Shoes d="M54 446H92M136 446H176" />
  <path d="M82 122 C98 111 128 111 142 122 L142 250 L84 250Z" fill="#1F4FE0" /><path d="M83 200 L142 168 V190 L84 224Z" fill="#FFB703" /><text x="112" y="162" textAnchor="middle" fontSize="38" fontWeight="700" fill="#fff" fontFamily="var(--font-body)">27</text>
  <Limb d="M142 132 L188 160 L192 124" c="#1F4FE0" w={21} /><Limb d="M191 134 L188 114" c="#fff" w={18} /><Limb d="M84 132 L58 176" c="#1F4FE0" w={21} /><Limb d="M58 176 L78 216" c={s} /><Limb d="M78 214 L82 222" c="#fff" w={18} />
  <Face skin={s} bindi={false} /><path d="M82 66 C80 22 144 20 142 64 L152 70 H84Z" fill="#14297F" /><path d="M118 74 H150 M118 84 H146 M150 68 V88" stroke="#C9CDE6" strokeWidth="3.5" fill="none" />
</>; };
/** One finger, one spinning ball. */
const Hooper = () => { const s = SKIN[2]!; return <>
  <g className="hs-spin"><circle cx="176" cy="8" r="29" fill="#F07A1E" /><path d="M147 8H205M176 -21V37M156 -13Q174 8 156 29M196 -13Q178 8 196 29" fill="none" stroke="#2C1206" strokeWidth="3" /></g>
  <Limb d="M96 290 L70 366 L88 436" c={s} w={18} /><Limb d="M128 290 L150 362 L140 436" c={s} w={18} /><path d="M80 406 L92 440M146 408 L140 440" stroke="#fff" strokeWidth="17" strokeLinecap="round" /><Shoes d="M82 450H114M132 450H164" c="#FF3D68" />
  <path d="M82 232 L64 334 H108 L114 284 L120 334 H164 L142 232Z" fill="#FF3D68" /><path d="M68 322H109M121 322H161" stroke="#FFD23F" strokeWidth="7" />
  <path d="M88 118 Q112 142 136 118 L142 246 H82Z" fill="#FF3D68" /><path d="M88 118 Q112 146 136 118" fill="none" stroke="#FFD23F" strokeWidth="6" /><text x="112" y="204" textAnchor="middle" fontSize="42" fontWeight="700" fill="#fff" fontFamily="var(--font-body)">7</text>
  <Limb d="M138 130 L178 108 L174 48" c={s} w={15} /><Limb d="M86 130 L52 168 L82 212" c={s} w={15} /><path d="M174 62V74" stroke="#FFD23F" strokeWidth="17" />
  <Face skin={s} bindi={false} /><circle cx="86" cy="40" r="17" fill={HAIR} /><path d="M86 72 C84 30 140 28 138 70 C128 52 98 50 86 72Z" fill={HAIR} /><path d="M87 58 Q112 40 137 58" fill="none" stroke="#FFD23F" strokeWidth="7" />
</>; };
const ATHLETES = { cricketer: Cricketer, hooper: Hooper };
const Athlete = ({ name, className }: { name: keyof typeof ATHLETES; className: string }) => { const Art = ATHLETES[name]; return <svg viewBox="0 -4 224 468" className={`person ${className}`} aria-hidden focusable="false"><Art /></svg>; };

/** A repeating strip of people seen from behind: heads, raised arms, and the odd phone held up to film. */
function Crowd({ row }: { row: number }) {
  const n = 26, people: ReactNode[] = Array.from({ length: n }, (_, i) => {
    const x = i * 40 + 20, r = 11 + ((i * 7 + row * 3) % 4), y = 74 - ((i * 13 + row * 5) % 17), kind = (i * 5 + row * 2) % 7;
    return <g key={i} className={`hs-fan hs-fan${(i + row) % 3}`}><circle cx={x} cy={y} r={r} /><path d={`M${x - 24} 140 Q${x - 24} ${y + 14} ${x} ${y + 12} T${x + 24} 140Z`} />
      {(kind === 0 || kind === 3) && <path className="hs-arm" d={`M${x - 14} ${y + 26} L${x - 20} ${y - 14} M${x + 14} ${y + 26} L${x + 22} ${y - 18}`} />}
      {kind === 5 && <><path className="hs-arm" d={`M${x + 12} ${y + 26} L${x + 12} ${y - 16}`} /><rect className="hs-phone" x={x + 5} y={y - 34} width="14" height="20" rx="2" /></>}</g>;
  });
  return <svg className={`hs-crowd hs-row${row}`} viewBox={`0 0 ${n * 40} 120`} preserveAspectRatio="xMidYMax slice" focusable="false">{people}</svg>;
}
const Garland = () => <svg className="hs-garland" viewBox="0 0 1600 90" preserveAspectRatio="xMidYMin slice" focusable="false">{Array.from({ length: 8 }, (_, k) => <g key={k} transform={`translate(${k * 200} 0)`}>
  {Array.from({ length: 13 }, (_, i) => { const u = i / 12, x = u * 200, y = 4 + 4 * 34 * u * (1 - u); return <g key={i}>{i % 3 === 0 && <path d={`M${x} ${y}q9 14 0 26q-9 -12 0 -26Z`} fill="#1D8A4C" />}<circle cx={x} cy={y} r="8.5" fill={i % 2 ? "#FFCF24" : "#FF7A12"} /><circle cx={x} cy={y} r="4" fill={i % 2 ? "#F59E00" : "#DB4B00"} /></g>; })}
  <path d="M0 6V44" stroke="#FF7A12" strokeWidth="9" strokeDasharray="1 11" strokeLinecap="round" /><path d="M0 46q10 14 0 26q-10 -12 0 -26Z" fill="#D946EF" /></g>)}</svg>;
const LANTERNS = [[4, 0, 30], [15, 5, 20], [27, 9, 24], [70, 3, 22], [79, 8, 32], [88, 1, 24], [96, 6, 18]] as const;

/** The home page's opening scene: a night festival on a stage in front of the gate. Sport stands on one side, dance and drums on the other, and the crowd is already here. */
export function HeroStage() {
  return <div className="hs" aria-hidden>
    <Garland />
    <div className="hs-beams">{[-38, -17, 15, 36].map((a, i) => <i key={a} style={vars({ "--a": `${a}deg`, "--x": `${18 + i * 21}%`, "--w": `${7 + i * 1.7}s` })} />)}</div>
    {LANTERNS.map(([x, d, s]) => <i key={x} className="hs-lantern" style={vars({ "--x": `${x}%`, "--d": `${-d * 1.6}s`, "--s": `${s}px` })} />)}
    <div className="hs-deck" data-depth="8"><i /></div>
    <div className="hs-cast hs-left" data-depth="-6"><Athlete name="cricketer" className="hs-a" /><Athlete name="hooper" className="hs-b" /></div>
    <div className="hs-cast hs-right" data-depth="-6"><Person name="kanchipuram" className="hs-c" /><Person name="dancer" className="hs-d" /><Person name="drummer" className="hs-e" /></div>
    <Crowd row={0} /><Crowd row={1} />
  </div>;
}
