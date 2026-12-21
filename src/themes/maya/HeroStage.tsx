import type { CSSProperties, ReactNode } from "react";
import { Person } from "@/components/shared/Attire";

const vars = (v: Record<string, string | number>) => v as CSSProperties;

/** A repeating strip of people seen from behind: heads, raised arms, and the odd phone held up to film. */
function Crowd({ row }: { row: number }) {
  const n = 26, people: ReactNode[] = Array.from({ length: n }, (_, i) => {
    const x = i * 40 + 20, r = 11 + ((i * 7 + row * 3) % 4), y = 74 - ((i * 13 + row * 5) % 17), kind = (i * 5 + row * 2) % 7;
    return <g key={i} className={`hs-fan hs-fan${(i + row) % 3}`}><circle cx={x} cy={y} r={r} /><path d={`M${x - 24} 140 Q${x - 24} ${y + 14} ${x} ${y + 12} T${x + 24} 140Z`} />
      {(kind === 0 || kind === 3) && <path className="hs-arm" d={`M${x - 14} ${y + 26} L${x - 20} ${y - 14} M${x + 14} ${y + 26} L${x + 22} ${y - 18}`} />}
      {kind === 5 && (i < 4 || i > 20) && <><path className="hs-arm" d={`M${x + 12} ${y + 26} L${x + 12} ${y - 16}`} /><rect className="hs-phone" x={x + 5} y={y - 34} width="14" height="20" rx="2" /></>}</g>;
  });
  return <svg className={`hs-crowd hs-row${row}`} viewBox={`0 0 ${n * 40} 120`} preserveAspectRatio="xMidYMax slice" focusable="false">{people}</svg>;
}
const LANTERNS = [[3, 0, 22], [17, 5, 16], [22, 9, 20], [79, 3, 18], [86, 8, 24], [96, 6, 16]] as const;

/** The home page's opening scene: a night festival on a stage in front of the gate. Sport stands on one side, dance and drums on the other, and the crowd is already here. */
export function HeroStage() {
  return <div className="hs" aria-hidden>
    <div className="hs-beams">{[-38, -17, 15, 36].map((a, i) => <i key={a} style={vars({ "--a": `${a}deg`, "--x": `${18 + i * 21}%`, "--w": `${7 + i * 1.7}s` })} />)}</div>
    {LANTERNS.map(([x, d, s]) => <i key={x} className="hs-lantern" style={vars({ "--x": `${x}%`, "--d": `${-d * 1.6}s`, "--s": `${s}px` })} />)}
    <div className="hs-deck" data-depth="8"><i /></div>
    <div className="hs-cast hs-left" data-depth="-6"><Person name="cricketer" className="hs-a" /><Person name="hooper" className="hs-b" /></div>
    <div className="hs-cast hs-right" data-depth="-6"><Person name="kanchipuram" className="hs-c" /><Person name="dancer" className="hs-d" /><Person name="drummer" className="hs-e" /></div>
    <Crowd row={0} /><Crowd row={1} />
  </div>;
}
