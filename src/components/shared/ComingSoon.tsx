import type { CSSProperties } from "react";
import { formatRange } from "@/lib/time";
import type { Site } from "@/lib/content/site";
import "./coming-soon.css";

/** The letters as lamps on a board, five across and seven down. */
const LETTERS: Record<string, string[]> = {
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"], O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"], M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"], N: ["10001", "11001", "10101", "10101", "10011", "10001", "10001"], G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"], S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
};
/** One word in lamps. They light from left to right, column after column; the unlit ones stay faintly in view, as on a real board. */
function Lamps({ word, from }: { word: string; from: number }) {
  return <svg viewBox={`-.6 -.6 ${word.length * 6 + .2} 8.2`} aria-hidden>{[...word].flatMap((ch, k) => LETTERS[ch]!.flatMap((row, y) => [...row].map((on, x) =>
    <circle key={`${k}${y}${x}`} cx={k * 6 + x} cy={y} r={on === "1" ? .43 : .2} className={on === "1" ? "cs-on" : "cs-off"} style={on === "1" ? { "--at": from + k * 6 + x } as CSSProperties : undefined} />)))}</svg>;
}
const FOLDS = 16;

/**
 * What visitors see instead of the website while a Super Admin has put it under maintenance: the stage before the show. The curtain is closed, two spotlights go over it and the board above says what is coming.
 * CSS alone moves it; it stands still for people who ask for less motion.
 */
export function ComingSoon({ site }: { site: Site }) {
  const { current: ed, general: g } = site, when = ed?.starts_at && (ed.dates_confirmed || ed.dates_tentative) ? formatRange(ed.starts_at, ed.ends_at) : null;
  const links = ([["Instagram", g.instagram], ["Facebook", g.facebook], ["LinkedIn", g.linkedin], ["YouTube", g.youtube]] as const).filter(([, href]) => href);
  return <main id="main" className="cs">
    <div className="cs-curtain" aria-hidden>{Array.from({ length: FOLDS }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}</div>
    <div className="cs-light" aria-hidden><i /><i /></div>
    <div className="cs-swags" aria-hidden>{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>
    <div className="cs-board">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/vitopia-logo-2027.webp" width={970} height={382} alt="" />
      <h1><span className="cs-words">{ed?.name ?? g.siteName} is coming soon</span><Lamps word="COMING" from={0} /><Lamps word="SOON" from={36} /></h1>
      {when && <p className="cs-when">{when}</p>}
      <p>VIT-AP University, Amaravati</p>
    </div>
    <div className="cs-floor">{!!links.length && <p>{links.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noopener noreferrer">{name}</a>)}</p>}</div>
  </main>;
}
