import { median } from "@/lib/pace";
import type { Look, Pose, Studio } from "./studio";

/** Draws every shirt on the page with one clock, and only as much as this device can take.
 *  full:  every shirt in view moves in 3D.
 *  light: the rack is drawn once in 3D and floated by the browser, which costs almost nothing. Only the three spotlights stay live.
 *  still: every shirt is drawn once and floated. A shirt is drawn again only when someone turns it.
 *  Everyone starts at light. A quick timing of real shirts then decides, and a page that still runs slowly steps down by itself. */
export interface Member { canvas: HTMLCanvasElement; look: Look; width: number; rack: boolean; pose: (t: number, still: boolean) => Pose; spun: number; solo?: boolean }
interface Live extends Member { seen: boolean; g: CanvasRenderingContext2D; last: string; due: number; yaw?: number }
type Level = "full" | "light" | "still";
const SHARP = { full: [1.75, 2], light: [1.5, 1.5], still: [1.25, 1.25] } as const; // canvas pixels for each page pixel: on the rack, elsewhere

export class Troupe {
  private on = new Map<HTMLCanvasElement, Live>(); private raf = 0; private level: Level = "light"; private tried = false; private ready?: () => boolean; private drawn = 0; private gaps: number[] = []; private before = 0;
  private calm = matchMedia("(prefers-reduced-motion: reduce)");
  private eye = new IntersectionObserver((es) => { for (const e of es) { const m = this.on.get(e.target as HTMLCanvasElement); if (m) m.seen = e.isIntersecting; } this.wake(); }, { rootMargin: "120px" });
  private size = new ResizeObserver((es) => { for (const e of es) { const m = this.on.get(e.target as HTMLCanvasElement); if (m) this.fit(m, e.contentRect.width); } this.wake(); });
  constructor(private studio: Studio) { document.addEventListener("visibilitychange", () => this.wake()); this.calm.addEventListener("change", () => this.wake()); this.set("light"); }
  private set(level: Level) { this.level = level; this.gaps = []; document.documentElement.dataset.shirts = level; for (const m of this.on.values()) this.fit(m, m.canvas.clientWidth); }
  private fit(m: Live, css: number) { const px = Math.max(1, Math.round(css * Math.min(devicePixelRatio || 1, SHARP[this.level][m.rack ? 0 : 1]))); if (m.canvas.width !== px) { m.canvas.width = m.canvas.height = px; m.last = ""; } }
  add(member: Member): () => void {
    const g = member.canvas.getContext("2d"); if (!g) return () => {};
    const m: Live = Object.assign(member, { seen: false, g, last: "", due: 0 });
    this.on.set(m.canvas, m); this.fit(m, m.canvas.clientWidth); this.eye.observe(m.canvas); this.size.observe(m.canvas);
    return () => { this.on.delete(m.canvas); this.eye.unobserve(m.canvas); this.size.unobserve(m.canvas); };
  }
  wake() { if (!this.raf && !document.hidden && this.on.size) { this.before = 0; this.raf = requestAnimationFrame(this.tick); } }
  /** Times one real shirt, then settles how much this device draws. */
  private choose(m: Live) {
    this.tried = true; const ms = this.studio.cost(m.g, m.look, m.width, m.pose(0, true)), n = navigator as { deviceMemory?: number; hardwareConcurrency?: number }; m.last = "";
    const small = (n.deviceMemory ?? 8) <= 4 || (n.hardwareConcurrency ?? 8) <= 4;
    this.set(ms > 9 ? "still" : ms < 1.6 && !small ? "full" : "light");
  }
  private tick = (now: number) => {
    this.raf = 0; if (document.hidden || !this.on.size) return;
    const all = [...this.on.values()], solo = all.find((m) => m.solo), most = this.level === "full" ? 99 : this.level === "light" ? 2 : 1; let any = false, n = 0;
    if (!this.studio.lost) for (const m of solo ? [solo] : (this.ready && !this.tried ? all : [...all.filter((m) => !m.last), ...all.filter((m) => m.last)])) {
      if (!m.seen) continue; any = true;
      if (!this.tried && this.drawn > 2) { this.ready ??= this.studio.mark(); if (!this.ready()) break; if (m.last) { this.choose(m); break; } } // the first few set everything up; time one after that
      if (n >= most) break; // the rest wait for the next frame, so no single frame is long
      const fixed = this.level === "still" || (m.rack && this.level === "light"), still = fixed || this.calm.matches;
      if (!still && now < m.due) continue;
      const p = m.pose(still ? 0 : now / 1000, still), since = (now - m.spun) / 1100;
      if (!still && since < 1) p.yaw += (1 - (1 - since) ** 3) * Math.PI * 2;
      if (m.rack && fixed && this.level === "light") { const to = p.yaw, at = m.yaw ?? to; p.yaw = m.yaw = Math.abs(to - at) < 0.02 ? to : at + (to - at) * 0.2; } // turns smoothly when someone points at it
      const key = `${p.yaw.toFixed(3)} ${(p.pitch ?? 0).toFixed(3)} ${p.time.toFixed(2)} ${m.canvas.width} ${this.studio.sharp(m.look, m.width)}`;
      if (key === m.last || !this.studio.draw(m.g, m.look, m.width, p)) continue;
      n++; this.drawn++; m.last = key; m.due = now + (m.rack || this.level !== "full" ? 30 : 14); m.canvas.dataset.on = ""; m.canvas.parentElement!.toggleAttribute("data-float", fixed && !m.solo);
    }
    if (this.before && now - this.before < 400) { this.gaps.push(now - this.before); if (this.gaps.length > 45) { if (this.level !== "still" && median(this.gaps) > 27) this.set(this.level === "full" ? "light" : "still"); this.gaps = []; } }
    this.before = now;
    if (any) this.raf = requestAnimationFrame(this.tick);
  };
}
let one: Promise<Troupe | null> | undefined;
/** Loads the 3D parts after the page itself. Null means this device cannot show 3D, and the flat pictures stay. */
export const troupe = () => (one ??= import("./studio").then(async ({ Studio }) => new Troupe(await Studio.create())).catch(() => null));
