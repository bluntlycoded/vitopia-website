"use client";
import { useCallback, useEffect, useRef } from "react";
import { Volume1, Volume2, VolumeX, X } from "lucide-react";
import { BPM, songAt } from "./song-beat";

/*
 * The song's own screen: it opens out of the song card and shows the hero painting pressed onto a slowly
 * turning disc. The lights, rings and sparks follow the song's own beat and loudness (song-beat.ts); they settle, and the
 * disc runs down, when it is paused.
 */
const TURN = (360 * BPM) / 60 / 24, BARS = 84, COLORS = ["#6fe0d4", "#ffc24d", "#ff5fa2", "#9b6bff"], TAU = Math.PI * 2;
const touch = () => matchMedia("(pointer: coarse)").matches;
/** The turning rays, painted once at a small size. The graphics chip stretches that picture; a live gradient this large is more than a phone can hold. */
function paintRays(c: HTMLCanvasElement) {
  const g = c.getContext("2d"), r = c.width / 2; if (!g?.createConicGradient) return;
  const rays = g.createConicGradient(-Math.PI / 2, r, r), at = (deg: number, color: string) => rays.addColorStop(Math.min(1, deg / 360), color);
  for (let k = 0; k < 6; k++) { const d = k * 60; at(d, "#6fe0d400"); at(d + 9, "#6fe0d400"); at(d + 14, "#6fe0d466"); at(d + 19, "#6fe0d400"); at(d + 30, "#ff5fa200"); at(d + 35, "#ff5fa266"); at(d + 40, "#ff5fa200"); at(d + 51, "#ffc24d00"); at(d + 56, "#ffc24d59"); at(d + 60, "#ffc24d00"); }
  g.fillStyle = rays; g.fillRect(0, 0, c.width, c.height);
  const fade = g.createRadialGradient(r, r, 0, r, r, r); fade.addColorStop(.17, "#000"); fade.addColorStop(1, "#0000");
  g.globalCompositeOperation = "destination-in"; g.fillStyle = fade; g.fillRect(0, 0, c.width, c.height);
}
/** While the disc covers the page, the 3D scenes under it rest ("" while it opens and closes, "full" once it covers everything). */
function rest(v: "" | "full" | null) {
  const d = document.documentElement; if (v === null) delete d.dataset.vxDisc; else d.dataset.vxDisc = v;
  try { (document.querySelector<HTMLIFrameElement>(".vx-frame")?.contentWindow as (Window & { __vxRest?: (on: boolean) => void }) | null | undefined)?.__vxRest?.(v !== null); } catch { /* not loaded */ }
}
interface Spark { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string }
interface Props { from: DOMRect | null; playing: boolean; held: boolean; /** 0 to 1, or null where only the device's own buttons change it */ volume: number | null; onVolume(v: number): void; onToggle(): void; onClose(): void; progress(): number; position(): number }

export function SongDisc({ from, playing, held, volume, onVolume, onToggle, onClose, progress, position }: Props) {
  const dialog = useRef<HTMLDialogElement>(null), spot = useRef<HTMLDivElement>(null), disc = useRef<HTMLDivElement>(null), arm = useRef<SVGSVGElement>(null), canvas = useRef<HTMLCanvasElement>(null), plate = useRef<HTMLDivElement>(null), glow = useRef<HTMLDivElement>(null), beams = useRef<HTMLCanvasElement>(null);
  const on = useRef(playing), before = useRef(.8), leaving = useRef(false);
  useEffect(() => { on.current = playing; }, [playing]);

  // it grows out of the card, and closes back into it
  const grow = useCallback((back: boolean) => {
    const d = dialog.current!, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const x = from ? from.x + from.width / 2 : 90, y = from ? from.y + from.height / 2 : innerHeight - 40, r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const plain = still || touch(); // a growing circle repaints the whole screen every frame: phones fade instead
    const o: KeyframeAnimationOptions = { duration: still ? 200 : back ? (plain ? 380 : 560) : plain ? 640 : 900, easing: back ? "cubic-bezier(.35,.1,.3,1)" : "cubic-bezier(.2,.75,.2,1)", direction: back ? "reverse" : "normal", fill: "both" };
    const a = d.animate(plain ? [{ opacity: 0 }, { opacity: 1, offset: still ? 1 : .5 }, { opacity: 1 }].slice(0, still ? 2 : 3) : [{ clipPath: `circle(22px at ${x}px ${y}px)` }, { clipPath: `circle(${Math.ceil(r)}px at ${x}px ${y}px)` }], o);
    if (!still && spot.current) {
      const b = spot.current.getBoundingClientRect();
      spot.current.animate([{ transform: `translate(${x - b.x - b.width / 2}px, ${y - b.y - b.height / 2}px) scale(.08) rotate(-300deg)` }, { transform: "none" }], { ...o, fill: back ? "both" : "backwards" });
    }
    return a;
  }, [from]);
  const shut = useCallback(() => {
    if (leaving.current) return; leaving.current = true; rest("");
    grow(true).finished.catch(() => undefined).then(() => { dialog.current?.close(); onClose(); });
  }, [grow, onClose]);

  useEffect(() => {
    const d = dialog.current!; if (beams.current) paintRays(beams.current); rest(""); if (!d.open) d.showModal();
    const a = grow(false); a.finished.then(() => { a.cancel(); if (!leaving.current) rest("full"); }).catch(() => undefined);
    return () => rest(null);
  }, [grow]);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = canvas.current!, g = c.getContext("2d")!, sparks: Spark[] = [], rings: number[] = [];
    const phone = touch(), most = phone ? 90 : 200;
    let raf = 0, last = performance.now(), turn = 0, speed = 0, power = 0, clock = position(), beats = -1, w = 0, h = 0, cx = 0, cy = 0, R = 0;
    const size = () => {
      const el = spot.current; if (!el) return;
      cx = el.offsetLeft + el.offsetWidth / 2; cy = el.offsetTop + el.offsetHeight / 2; R = el.offsetWidth / 2;
      // a phone's address bar sliding in or out also counts as a resize: the canvas is wiped only for a real one
      if (innerWidth === w && Math.abs(c.clientHeight - h) < 1) return;
      const k = Math.min(devicePixelRatio, phone ? 1.25 : 1.75); w = innerWidth; h = c.clientHeight; c.width = w * k; c.height = h * k; g.setTransform(k, 0, 0, k, 0, 0);
    };
    size(); addEventListener("resize", size);
    const frame = (now: number) => {
      if (!spot.current) return;   // closed
      raf = requestAnimationFrame(frame); const dt = Math.min(50, now - last) / 1000; last = now;
      const target = on.current ? 1 : 0; speed += (target - speed) * Math.min(1, dt * (target ? 1.6 : 1.1)); power += (target - power) * Math.min(1, dt * 3);
      turn = (turn + speed * dt * TURN) % 360;
      // the player reports its position in steps: the clock runs evenly between them, and jumps only when the song does
      const at = position(), off = at - clock; clock = !on.current || Math.abs(off) > .35 ? at : clock + dt + off * Math.min(1, dt * 2);
      const s = songAt(clock), kick = Math.exp(-s.past * 3.4) * (.3 + .7 * s.low) * (s.strong ? 1 : .8), bands = [s.low, s.mid, s.high];
      if (s.beat !== beats) {
        beats = s.beat; if (on.current) {
          if (s.strong || s.low > .75) rings.push(0);
          for (let i = 0, n = Math.round((s.strong ? 18 : 6) + 22 * s.high); i < n && sparks.length < most; i++) { const a = Math.random() * TAU, v = 90 + Math.random() * 260; sparks.push({ x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, vx: Math.cos(a + .7) * v, vy: Math.sin(a + .7) * v, life: 1, size: 1 + Math.random() * 2.4, color: COLORS[i % 4]! }); }
        }
      }
      disc.current!.style.transform = `rotate(${turn}deg)`; plate.current!.style.transform = `scale(${(1 + kick * power * .035).toFixed(4)})`; glow.current!.style.opacity = (.35 + kick * power * .65).toFixed(3);
      beams.current!.style.opacity = (.14 + power * (.25 + s.mid * .25 + kick * .36)).toFixed(3);
      arm.current!.style.transform = `rotate(${(-26 + power * (28 + progress() * 13)).toFixed(2)}deg)`;

      g.clearRect(0, 0, w, h); g.globalCompositeOperation = "lighter"; g.lineCap = "round";
      // light bars standing round the rim
      const t = now / 1000, reach = Math.min(R * .32, Math.max(20, Math.min(cx, cy) - R - 8));
      for (let i = 0; i < BARS; i++) {
        const a = (i / BARS) * TAU + t * .12, wave = .62 + .38 * Math.sin(i * 1.9 + t * 2.2) * Math.sin(i * .37 - t * 1.3), l = 3 + reach * power * wave * (.75 * bands[i % 3]! + .35 * kick);
        g.strokeStyle = COLORS[Math.floor((i / BARS) * 4)]!; g.globalAlpha = .35 + .6 * power; g.lineWidth = Math.max(2, R * .017);
        g.beginPath(); g.moveTo(cx + Math.cos(a) * (R + 9), cy + Math.sin(a) * (R + 9)); g.lineTo(cx + Math.cos(a) * (R + 9 + l), cy + Math.sin(a) * (R + 9 + l)); g.stroke();
      }
      // rings thrown off on the beat
      for (let i = rings.length - 1; i >= 0; i--) { const p = (rings[i] = rings[i]! + dt / 1.5); if (p >= 1) { rings.splice(i, 1); continue; } g.globalAlpha = (1 - p) * .4; g.strokeStyle = COLORS[Math.abs(i + beats) % 4]!; g.lineWidth = 2 + (1 - p) * 5; g.beginPath(); g.arc(cx, cy, R * (1.05 + p * 1.5), 0, TAU); g.stroke(); }
      // sparks, thrown the way the disc turns
      for (let i = sparks.length - 1; i >= 0; i--) { const k = sparks[i]!; k.life -= dt / 1.5; if (k.life <= 0) { sparks.splice(i, 1); continue; } k.vy += 60 * dt; k.x += k.vx * dt; k.y += k.vy * dt; g.globalAlpha = k.life; g.strokeStyle = k.color; g.lineWidth = k.size; g.beginPath(); g.moveTo(k.x, k.y); g.lineTo(k.x - k.vx * .05, k.y - k.vy * .05); g.stroke(); }
      g.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); };
  }, [progress, position]);

  return <dialog ref={dialog} className="vd" aria-label="VITopia song" onCancel={(e) => { e.preventDefault(); shut(); }} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}>
    <canvas ref={beams} width={640} height={640} className="vd-beams" aria-hidden /><canvas ref={canvas} className="vd-fx" aria-hidden />
    <div ref={spot} className="vd-spot" aria-hidden>
      <div ref={glow} className="vd-glow" /><div ref={plate} className="vd-plate"><div ref={disc} className="vd-disc" /><div className="vd-sheen" /><div className="vd-hub" /></div>
      <svg ref={arm} className="vd-arm" viewBox="0 0 100 220"><circle cx="70" cy="26" r="20" /><circle className="in" cx="70" cy="26" r="9" /><path d="M70 26 L70 138 L46 188" /><rect x="33" y="180" width="17" height="27" rx="4" transform="rotate(26 41 193)" /></svg>
    </div>
    <div className="vd-say"><h2>VITopia song</h2><button type="button" className="vd-play" disabled={held} onClick={onToggle}>{held ? "Radio on" : playing ? "Pause" : "Play"}</button>
      {volume === null ? <p className="vd-hint">Use your phone&apos;s volume buttons</p> : <div className="vd-vol">
        <button type="button" aria-label={volume ? "Mute the song" : "Unmute the song"} onClick={() => { if (volume) before.current = volume; onVolume(volume ? 0 : before.current || .8); }}>{volume === 0 ? <VolumeX size={24} aria-hidden /> : volume < .5 ? <Volume1 size={24} aria-hidden /> : <Volume2 size={24} aria-hidden />}</button>
        <input type="range" min={0} max={100} step={5} value={Math.round(volume * 100)} aria-label="Song volume" aria-valuetext={`${Math.round(volume * 100)} percent`} style={{ "--v": `${Math.round(volume * 100)}%` } as React.CSSProperties} onChange={(e) => onVolume(+e.target.value / 100)} />
        <output aria-hidden>{Math.round(volume * 100)}</output></div>}</div>
    <button type="button" className="vd-x" aria-label="Close the song" onClick={shut}><X size={24} aria-hidden /></button>
  </dialog>;
}
