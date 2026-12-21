"use client";
import { useEffect, useRef } from "react";
import { Countdown } from "@/components/shared/Countdown";
import { Figure, type FigureName } from "@/components/shared/Figures";
import { SiteLink } from "@/components/shared/SiteContext";

const GUESSES: [FigureName, string][] = [["singer", "A voice you know by heart?"], ["guitarist", "A band that shakes the campus?"], ["dancer", "A dancer nobody can follow?"], ["comic", "Someone who only needs a mic?"]];
/**
 * A walk through five gates towards a figure in the light. Scrolling moves the visitor and the figure keeps changing shape.
 * Everything reads one number, --p from 0 to 1. Without motion or JavaScript the last frame is simply on the page.
 */
export function GuestReveal({ edition, opens, guests }: { edition: string; opens: { at: string; text: string } | null; guests: string[] }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current; if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0; el.dataset.live = "";
    const read = () => { frame = 0; const r = el.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); el.style.setProperty("--p", p.toFixed(4)); el.dataset.step = String(p > 0.74 ? 4 : Math.min(3, Math.floor(p / 0.185))); };
    const ask = () => { frame ||= requestAnimationFrame(read); };
    read(); addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", ask); removeEventListener("resize", ask); delete el.dataset.live; delete el.dataset.step; };
  }, []);
  const title = guests.length ? (guests.length > 1 ? "The guests are here" : "The guest is here") : "Who is the guest?";
  return <section ref={root} className="mg" aria-labelledby="guest-title"><div className="mg-stage">
    <div className="mg-tunnel" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}</div>
    <div className="mg-light" aria-hidden><i /><i /><i /></div>
    <div className="mg-who" aria-hidden>{GUESSES.map(([f], i) => <Figure key={f} name={f} className={`mg-f${i}`} />)}<b>?</b></div>
    <div className="mg-guess" aria-hidden>{GUESSES.map(([, t], i) => <p key={t} className={`mg-f${i}`}>{t}</p>)}</div>
    <div className="mg-end"><h2 id="guest-title">{title}</h2>
      {guests.length ? <ul>{guests.map((g) => <li key={g}>{g}</li>)}</ul> : <p>Nobody on the team will say. The name appears here first.</p>}
      {opens && <><p className="mg-when">{edition} opens {opens.text}</p><Countdown to={opens.at} label={edition} /></>}
      <SiteLink className="btn" href="/artists">{guests.length ? "Meet the artists" : "See who played before"}</SiteLink></div>
  </div></section>;
}
