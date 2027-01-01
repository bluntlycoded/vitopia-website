import { gpu } from "@/lib/gpu";
import { median } from "@/lib/pace";
import type { Kind } from "@/lib/vote/kinds";
import type { Look, Pose, Studio } from "./studio";

/** Draws every shirt on the page with one clock, and only as much as this device can take.
 *  full:  every shirt in view moves in 3D.
 *  light: the rack is drawn once in 3D and floated by the browser, which costs almost nothing. Only the three spotlights stay live.
 *  still: every shirt is drawn once and floated. A shirt is drawn again only when someone turns it.
 *  Everyone starts at light. A quick timing of a real shirt then decides, and a page that still runs slowly steps down by itself. What someone turns by hand or by a button is drawn on every frame, on every device. */
export interface Member { canvas: HTMLCanvasElement; look: Look; width: number; rack: boolean; pose: (t: number, still: boolean, dt: number) => Pose; spun: number; solo?: boolean }
interface Live extends Member { seen: boolean; g: CanvasRenderingContext2D; last: string; due: number; at: number; fast: boolean; px: number }
type Level = "full" | "light" | "still";
const SPIN = 1400; // milliseconds for the full turn a design makes as it lands in a spotlight
const SHARP = { full: [1.75, 2], light: [1.5, 1.5], still: [1.25, 1.25] } as const; // canvas pixels for each page pixel: on the rack, elsewhere

export class Troupe {
  private on = new Map<HTMLCanvasElement, Live>(); private raf = 0; private level: Level = "light"; private looks = 0; private next = 0; private ready?: () => boolean; private drawn = 0; private gaps: number[] = []; private before = 0; private gap = 16; private each = 2; private ref = 390;
  private calm = matchMedia("(prefers-reduced-motion: reduce)");
  private eye = new IntersectionObserver((es) => { for (const e of es) { const m = this.on.get(e.target as HTMLCanvasElement); if (m) m.seen = e.isIntersecting; } this.wake(); }, { rootMargin: "120px" });
  private size = new ResizeObserver((es) => { for (const e of es) { const m = this.on.get(e.target as HTMLCanvasElement); if (m) this.fit(m, e.contentRect.width); } this.wake(); });
  constructor(private studio: Studio) { document.addEventListener("visibilitychange", () => this.wake()); this.calm.addEventListener("change", () => this.wake()); this.set("light"); }
  private set(level: Level) { this.level = level; this.gaps = []; document.documentElement.dataset.shirts = level; for (const m of this.on.values()) this.fit(m, m.canvas.clientWidth); }
  private fit(m: Live, css: number) { const px = Math.max(1, Math.round(css * Math.min(devicePixelRatio || 1, SHARP[this.level][m.rack ? 0 : 1]))); if (m.px !== px) { m.px = px; m.last = ""; } }
  add(member: Member): () => void {
    const g = member.canvas.getContext("2d"); if (!g) return () => {};
    const m: Live = Object.assign(member, { seen: false, g, last: "", due: 0, at: performance.now(), fast: false, px: member.canvas.width });
    this.on.set(m.canvas, m); this.fit(m, m.canvas.clientWidth); this.eye.observe(m.canvas); this.size.observe(m.canvas);
    return () => { this.on.delete(m.canvas); this.eye.unobserve(m.canvas); this.size.unobserve(m.canvas); };
  }
  warm(kind: Kind) { void this.studio.warm(kind).catch(() => {}); }
  wake() { if (!this.raf && !document.hidden && this.on.size) { this.before = 0; this.raf = requestAnimationFrame(this.tick); } }
  /** Times one real shirt, then settles how much this device draws. A poor result may only mean that the page was still busy, so it is timed once more a little later, and the better one counts. */
  private choose(m: Live, now: number) {
    const ms = Math.min(this.looks ? this.each : Infinity, this.studio.cost(m.g, m.look, m.width, m.pose(0, true, 0))), n = navigator as { deviceMemory?: number; hardwareConcurrency?: number }; m.last = "";
    const small = (n.deviceMemory ?? 8) <= 4 || (n.hardwareConcurrency ?? 8) <= 4, level: Level = ms > 9 ? "still" : ms < 1.6 && !small ? "full" : "light";
    this.each = ms; this.ref = m.px; this.looks = level === (small ? "light" : "full") ? 2 : this.looks + 1; this.next = now + 2500; if (level !== this.level) this.set(level);
  }
  /** The size a shirt is drawn at. Where this device could not keep up with one that is being turned, it is a little less sharp until it rests. */
  private px(m: Live) { const ms = m.fast ? this.each * (m.px / this.ref) ** 2 : 0; return ms > 12 ? Math.round(m.px * Math.max(0.6, Math.sqrt(12 / ms))) : m.px; }
  private tick = (now: number) => {
    this.raf = 0; if (document.hidden || !this.on.size) return;
    const all = [...this.on.values()], solo = all.find((m) => m.solo), use = solo ? [solo] : all, small = this.level === "still", calm = this.calm.matches; let any = false, n = 0;
    if (this.before) this.gap += (Math.min(34, Math.max(4, now - this.before)) - this.gap) * 0.1;
    // Shirts that only float are drawn as often as the screen can show it, while all of them together keep the graphics chip busy for a quarter of the time. They take turns, so no single frame is long.
    const live = solo ? 2 : use.filter((m) => m.seen && !(small || (m.rack && this.level === "light"))).length, every = Math.min(30, Math.max(12, 4 * live * this.each)), most = Math.max(this.level === "full" ? 4 : small ? 1 : 2, Math.ceil((live * this.gap) / every));
    const rank = (m: Live) => (!m.last ? 0 : m.fast ? 1 : 2), line = [...use].sort((a, b) => rank(a) - rank(b) || a.due - b.due); // new ones first, then the one being turned, then whoever has waited longest
    // The first few shirts set everything up. One is timed after that, as soon as the graphics chip is free.
    const probe = this.looks < 2 && now > this.next && !solo && !this.studio.lost && (this.drawn > 2 || !use.some((m) => m.seen && !m.last)) ? use.find((m) => m.seen && m.rack && m.last) : undefined, wait = !!probe && !this.looks && !(this.ready ??= this.studio.mark())();
    if (probe && !wait) this.choose(probe, now); else if (!this.studio.lost && !wait) this.studio.room(Math.max(...use.map((m) => this.px(m))));
    if (wait) any = true; else if (!this.studio.lost) for (const m of line) {
      if (!m.seen) continue; any = true; if (n >= most) break;
      const fixed = small || (m.rack && this.level === "light"), still = fixed || calm, p = m.pose(still ? 0 : now / 1000, still, calm ? Infinity : Math.min(0.05, Math.max(0, (now - m.at) / 1000))), since = (now - m.spun) / SPIN; m.at = now;
      if (!still && since < 1) { p.yaw += since * since * (3 - 2 * since) * Math.PI * 2; p.fast = true; }
      m.fast = !!p.fast; if (!still && !m.fast && now < m.due) continue;
      const px = this.px(m), key = `${p.yaw.toFixed(4)} ${(p.pitch ?? 0).toFixed(4)} ${p.time.toFixed(3)} ${px} ${this.studio.sharp(m.look, m.width)}`;
      if (key === m.last || !this.studio.draw(m.g, m.look, m.width, p, px)) continue;
      n++; this.drawn++; m.last = key; m.due = now + every; m.canvas.dataset.on = ""; m.canvas.parentElement!.toggleAttribute("data-float", fixed && !m.solo);
    }
    if (this.before && now - this.before < 400) { this.gaps.push(now - this.before); if (this.gaps.length > 45) { if (this.level !== "still" && median(this.gaps) > 27) { this.looks = 2; this.set(this.level === "full" ? "light" : "still"); } this.gaps = []; } }
    this.before = now;
    if (any) this.raf = requestAnimationFrame(this.tick);
  };
}
let one: Promise<Troupe | null> | undefined;
/** With no graphics chip in use the processor draws every shirt, and the page stands still for seconds: there the designers' flat pictures stay, and the browser floats them (vote.css). */
const able = () => { if (gpu() !== "none") return true; document.documentElement.dataset.shirts = "flat"; return false; };
/** Loads the 3D parts after the page itself. Null means this device cannot show 3D, and the flat pictures stay. */
export const troupe = () => (one ??= !able() ? Promise.resolve(null) : import("./studio").then(({ Studio }) => new Troupe(new Studio())).catch(() => null));
/** Fetches the 3D parts and one model before they are needed. */
export const warm = (kind: Kind) => void troupe().then((t) => t?.warm(kind));
