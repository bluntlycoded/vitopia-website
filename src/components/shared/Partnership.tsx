"use client";
import { useState, type CSSProperties } from "react";
import { AGREED, BROCHURE, BROCHURE_SIZE, CONVENOR, DAYS, LEAD, LEVELS, NO, OFFICE, RALLY, SEEN, SPECIAL, TABLE, WHO, YES } from "@/lib/partnership";
import { CONVENOR_MAIL } from "./People";
import "./partnership.css";
const Tick = () => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 12.5l5 5L20 6" /></svg>;
const BEATS = 60, HIGH = [16, 30, 22, 38, 18, 26, 34, 20, 28, 40, 24, 14];
/** The festival's ring of sound bars. The higher the partnership, the more of it is lit. */
const Ring = ({ lit }: { lit: number }) => <svg className="pa-ring" viewBox="-200 -200 400 400" aria-hidden focusable="false">{Array.from({ length: BEATS }, (_, i) => <path key={i} d={`M0 -148V-${152 + HIGH[i % HIGH.length]!}`} data-lit={i < lit * BEATS} transform={`rotate(${(i * 360) / BEATS})`} style={{ "--i": i } as CSSProperties} />)}</svg>;
const Words = ({ words }: { words: string[] }) => <ul className="pa-words" role="list">{words.map((w) => <li key={w}>{w}</li>)}</ul>;

/** The sponsorship brochure as a page. With room for it, one level at a time stands on the ring and its column is lit in the table; on a phone, and without scripts, all of them follow each other. */
export function Partnership() {
  const [on, setOn] = useState(0), column = WHO.findIndex((w) => LEVELS[on]!.name.startsWith(w));
  return <section className="year-block pa"><h2>Make your brand part of the story</h2><p className="pa-lead">{LEAD}</p>
    <dl className="pa-days">{DAYS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <div className="pa-stage"><div className="pa-pick" role="group" aria-label="Choose a partnership">{LEVELS.map((l, i) => <button key={l.name} type="button" aria-pressed={i === on} onClick={() => setOn(i)}>{l.name}</button>)}</div>
      <ul className="pa-levels" role="list">{LEVELS.map((l, i) => <li key={l.name} data-on={i === on}><div className="pa-sum"><Ring lit={(LEVELS.length - i) / LEVELS.length} /><h3>{l.name}<b>{l.amount}</b></h3></div><ul role="list">{l.gets.map((g) => <li key={g}><Tick />{g}</li>)}</ul></li>)}</ul></div>
    <table className="pa-table"><caption>Partnerships at a glance</caption><thead><tr><th scope="col"><span className="sr-only">What you get</span></th>{WHO.map((w, i) => <th key={w} scope="col" data-lit={i === column}>{w}</th>)}</tr></thead>
      <tbody>{TABLE.map(([what, cells]) => <tr key={what}><th scope="row">{what}</th>{cells.map((c, i) => <td key={WHO[i]} data-who={WHO[i]} data-has={c !== NO} data-lit={i === column}>{c === YES ? <><Tick /><span className="sr-only">Yes</span></> : c === NO ? <span className="sr-only">No</span> : <span className={c === AGREED ? "pa-later" : undefined}>{c}</span>}</td>)}</tr>)}</tbody></table>
    <div className="pa-more"><div><h3>Special partnerships</h3><Words words={SPECIAL} /><p>{RALLY}</p></div><div><h3>Where people will see you</h3><Words words={SEEN} /></div></div>
    <div className="year-block pa-end"><h2>Let’s create something extraordinary</h2><p>{OFFICE}</p><p><b>{CONVENOR}</b><br /><a href={`mailto:${CONVENOR_MAIL}`}>{CONVENOR_MAIL}</a></p>
      <p className="pa-do"><a className="btn pa-down" href={BROCHURE} download aria-describedby="pa-size">Download brochure</a><a className="btn btn-quiet" href={`mailto:${CONVENOR_MAIL}?subject=Sponsorship%20for%20VITOPIA%202027`}>Write to the convenor</a></p><p className="pa-size" id="pa-size">Brochure: {BROCHURE_SIZE}</p></div>
  </section>;
}
