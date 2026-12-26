"use client";
import { useEffect, useRef } from "react";
import { Figure, type FigureName } from "@/components/shared/Figures";
import { SiteLink } from "@/components/shared/SiteContext";
import { guestPaint, type GuestPaint } from "./guestPaint";

const GUESSES: [FigureName, string][] = [["singer", "A voice you know by heart?"], ["guitarist", "A band that shakes the campus?"], ["dancer", "A dancer nobody can follow?"], ["comic", "Someone who only needs a mic?"]];
/**
 * A walk through five gates towards a figure in the light. Scrolling moves the visitor and the figure keeps changing shape.
 * Everything reads one number, --p from 0 to 1. Phones and tablets paint the same scene into one canvas (guestPaint.ts).
 * Without motion or JavaScript the last frame is simply on the page.
 */
export function GuestReveal({ guests }: { guests: string[] }) {
  const root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = root.current; if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0, paint: GuestPaint | null = null; el.dataset.live = "";
    const small = matchMedia("(pointer: coarse), (max-width: 760px)");
    const choose = () => {
      if (small.matches && !paint && canvas.current?.parentElement) { el.dataset.paint = ""; paint = guestPaint(canvas.current, canvas.current.parentElement); }
      if (!small.matches && paint) { paint.stop(); paint = null; }
      if (!paint) delete el.dataset.paint;
    };
    const read = () => { frame = 0; const r = el.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))), step = p > 0.74 ? 4 : Math.min(3, Math.floor(p / 0.185)); if (paint) paint.draw(p, step); else el.style.setProperty("--p", p.toFixed(4)); if (el.dataset.step !== String(step)) el.dataset.step = String(step); if ((p < 0.07) !== ("open" in el.dataset)) { if (p < 0.07) el.dataset.open = ""; else delete el.dataset.open; } };
    const ask = () => { frame ||= requestAnimationFrame(read); };
    const resize = () => { choose(); paint?.fit(); ask(); };
    choose(); read(); addEventListener("scroll", ask, { passive: true }); addEventListener("resize", resize);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", ask); removeEventListener("resize", resize); paint?.stop(); delete el.dataset.live; delete el.dataset.paint; delete el.dataset.step; delete el.dataset.open; };
  }, []);
  const title = guests.length ? (guests.length > 1 ? "The guests are here" : "The guest is here") : "Who is the guest?";
  return <section ref={root} className="mg" aria-labelledby="guest-title"><div className="mg-stage">
    <canvas ref={canvas} className="mg-paint" aria-hidden />
    <div className="mg-tunnel" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ "--i": i } as React.CSSProperties} />)}</div>
    <div className="mg-haze" aria-hidden><i /><i /></div>
    <div className="mg-light" aria-hidden><i /><i /><i /></div>
    <div className="mg-floor" aria-hidden />
    <div className="mg-who" aria-hidden>{GUESSES.map(([f], i) => <Figure key={f} name={f} className={`mg-f${i}`} />)}<b>?</b></div>
    <div className="mg-open" aria-hidden><b>{title}</b><span>Scroll and walk towards the light</span></div>
    <div className="mg-guess" aria-hidden>{GUESSES.map(([, t], i) => <p key={t} className={`mg-f${i}`}>{t}</p>)}</div>
    <div className="mg-end"><h1 id="guest-title">{title}</h1>
      {guests.length ? <ul>{guests.map((g) => <li key={g}>{g}</li>)}</ul> : <p>The name will be revealed here.</p>}
      <SiteLink className="btn" href="/artists">{guests.length ? "Meet the artists" : "See who played before"}</SiteLink></div>
  </div></section>;
}
