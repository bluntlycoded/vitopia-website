/**
 * "Who is the guest?" on phones and tablets, painted into one canvas the size of the screen.
 * As separate page elements the five gates were kept in graphics memory at the size they were scaled to (one alone reached 66 MB),
 * and a phone that runs out leaves square pieces of the page empty: half the top bar, the bottom menu, the figure.
 * Sizes and places are read from the hidden elements, so the style sheet stays the one place that sets them.
 */
export interface GuestPaint { draw(p: number, step: number): void; fit(): void; stop(): void }
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const FADE = 350, PAD = 34, INK = "#07061c";

export function guestPaint(canvas: HTMLCanvasElement, stage: HTMLElement): GuestPaint | null {
  const c = canvas.getContext("2d"); if (!c) return null;
  const gateEl = stage.querySelector<HTMLElement>(".mg-tunnel i"), floorEl = stage.querySelector<HTMLElement>(".mg-floor"), svgs = [...stage.querySelectorAll<SVGSVGElement>(".mg-who svg")];
  if (!gateEl || !floorEl) return null;
  let W = 0, H = 0, dpr = 1, ground = 0, gate = 0, near = false, p = 0, step = -1, frame = 0, last = 0, still: HTMLCanvasElement | null = null, glow: HTMLCanvasElement | null = null, sprites: HTMLCanvasElement[] = [];
  let seen = [0, 0, 0, 0];
  const css = getComputedStyle(stage), probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  // the theme's colours as red, green, blue, so any see-through strength can be made without the newer colour functions
  const rgb = (name: string) => { if (!probe) return "255,255,255"; probe.canvas.width = probe.canvas.height = 1; probe.fillStyle = css.getPropertyValue(name).trim() || "#fff"; probe.fillRect(0, 0, 1, 1); return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3).join(","); };
  const gold = rgb("--primary"), pink = rgb("--highlight"), violet = rgb("--secondary"), teal = rgb("--accent"), col = (v: string, a: number) => `rgba(${v},${a.toFixed(3)})`;
  const sheet = (w: number, h: number) => { const e = document.createElement("canvas"); e.width = Math.max(1, Math.round(w * dpr)); e.height = Math.max(1, Math.round(h * dpr)); const x = e.getContext("2d"); x?.scale(dpr, dpr); return [e, x] as const; };
  /** A soft oval of light: stops run from its middle to its edge. */
  const oval = (x: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, stops: [number, string][]) => {
    x.save(); x.translate(cx, cy); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); stops.forEach(([at, v]) => g.addColorStop(at, v)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, Math.PI * 2); x.fill(); x.restore();
  };
  /** What never moves (haze, beams, the lit floor) and the four figures with their glow, each painted once per screen size. */
  const prepare = () => {
    const [e, x] = sheet(W, H); still = e; if (!x) return;
    oval(x, W * .5, H * .52, W * .45, H * .3, [[0, col(violet, .19)], [1, col(violet, 0)]]); oval(x, W * .25, H * .68, W * .35, H * .3, [[0, col(pink, .11)], [1, col(pink, 0)]]);
    x.globalCompositeOperation = "screen";
    const wide = innerWidth > 760, lean = (wide ? 23 : 13) * Math.PI / 180, off = H * (wide ? .34 : .17), bw = H * .4, bh = ground + H * .08;
    ([[-off, lean, teal, .62], [off, -lean, pink, .62], [0, 0, gold, .4]] as const).forEach(([dx, turn, v, a]) => {
      x.save(); x.translate(W / 2 + dx, -H * .06); x.rotate(-turn); const g = x.createLinearGradient(0, 0, 0, bh);
      for (let i = 0; i <= 12; i++) { const t = i / 12, y = t * bh * Math.cos(turn) - H * .06, light = t < .5 ? .9 - t * 1.24 : .28 * clamp((.92 - t) / .42); g.addColorStop(t, col(v, light * a * clamp((y - H * .07) / (H * .27)))); }
      x.fillStyle = g; x.beginPath(); x.moveTo(-bw * .04, 0); x.lineTo(bw * .04, 0); x.lineTo(bw * .38, bh); x.lineTo(-bw * .38, bh); x.fill(); x.restore();
    });
    x.globalCompositeOperation = "source-over";
    const fw = Math.min(H * .78, W * .92) / 2, fh = H * .045;
    oval(x, W / 2, ground, fw * 1.15, fh * 1.5, [[0, col(pink, .5)], [.5, col(violet, .3)], [1, col(violet, 0)]]); oval(x, W / 2, ground, fw, fh, [[0, "rgba(255,248,224,.95)"], [.22, col(gold, .8)], [.5, col(pink, .5)], [.8, col(violet, .22)], [1, col(violet, 0)]]);
    const r = gate * .575, [ge, gx] = sheet(r * 2, r * 2); glow = ge; if (gx) oval(gx, r, r, r, r, [[0, "rgba(255,248,224,.8)"], [.16, col(gold, .68)], [.36, col(pink, .44)], [.58, col(violet, .36)], [.8, col(violet, 0)], [1, col(violet, 0)]]);
    const u = gate * .76 * 1.15 / 256;
    sprites = svgs.map((svg) => {
      const [se, s] = sheet((200 + PAD * 2) * u, (256 + PAD * 2) * u); if (!s) return se;
      const [fe, f] = sheet((200 + PAD * 2) * u, (256 + PAD * 2) * u); if (!f) return se;
      f.scale(u, u); f.translate(PAD, PAD); f.fillStyle = f.strokeStyle = INK; f.lineCap = f.lineJoin = "round";
      svg.querySelectorAll("path,circle").forEach((el) => {
        const n = (k: string) => Number(el.getAttribute(k) ?? 0);
        if (el.tagName.toLowerCase() === "circle") { f.beginPath(); f.arc(n("cx"), n("cy"), n("r"), 0, Math.PI * 2); f.fill(); return; }
        const path = new Path2D(el.getAttribute("d") ?? ""); if (el.classList.contains("limb")) { f.lineWidth = n("stroke-width"); f.stroke(path); } else f.fill(path);
      });
      s.setTransform(1, 0, 0, 1, 0, 0); s.shadowColor = col(gold, .85); s.shadowBlur = 16 * dpr; s.drawImage(fe, 0, 0); s.shadowBlur = 0; s.drawImage(fe, 0, 0); fe.width = fe.height = 1; return se;
    });
  };
  /** One gate: two posts and an oval top, standing on the floor line. */
  const arch = (s: number) => { const w = gate * .8 * s / 2, h = gate * s, top = h * .4, x = W / 2; c.beginPath(); c.moveTo(x - w, ground); c.lineTo(x - w, ground - h + top); c.ellipse(x, ground - h + top, w, top, 0, Math.PI, Math.PI * 2); c.lineTo(x + w, ground); };
  const paint = (now: number) => {
    frame = 0; if (!near || !still) return;
    const dt = last ? Math.min(60, now - last) : 16; last = now; let moving = false;
    const by = dt / FADE; seen = seen.map((v, i) => { const to = step === i ? 1 : 0, next = to > v ? Math.min(1, v + by) : Math.max(0, v - by); if (next !== to) moving = true; return next; });
    const out = clamp((.94 - p) * 5);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const dark = clamp(1 - (p - .68) * 3.2); if (dark > 0) { c.globalAlpha = dark; c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); oval(c, W / 2, H * .596, W * .605, H * .72, [[0, "rgba(6,5,24,.82)"], [.55, "rgba(6,5,24,.5)"], [.82, "rgba(6,5,24,0)"], [1, "rgba(6,5,24,0)"]]); c.restore(); }
    if (out > 0) {
      for (let i = 0; i < 5; i++) {
        const d = i * .3 + 1 - p * 1.8, a = clamp((d - .16) * 5) * out, s = 1 / Math.max(.1, d); if (a <= 0 || gate * .8 * s > W * 4) continue;
        c.save(); c.beginPath(); c.rect(0, 0, W, ground); c.clip(); arch(s);
        ([[24, .035], [15, .05], [7, .08]] as const).forEach(([w, k]) => { c.globalAlpha = a * k; c.strokeStyle = col(pink, 1); c.lineWidth = (5 + w) * s; c.stroke(); });
        c.globalAlpha = a; c.strokeStyle = col(gold, 1); c.lineWidth = 5 * s; c.stroke(); c.restore();
      }
      c.globalAlpha = out; c.drawImage(still, 0, 0, W, H);
    }
    const s = 1 / Math.max(.3, 2.2 - p * 1.8), any = Math.min(1, seen.reduce((a, v) => a + v, 0));
    if (any > 0 && glow) { const r = gate * .575 * s; c.globalAlpha = any; c.drawImage(glow, W / 2 - r, ground - gate * .38 * s - r, r * 2, r * 2); }
    const u = gate * .76 * s / 256; sprites.forEach((e, i) => { const a = seen[i] ?? 0; if (a > 0) { c.globalAlpha = a; c.drawImage(e, W / 2 - (100 + PAD) * u, ground - (256 + PAD) * u, (200 + PAD * 2) * u, (256 + PAD * 2) * u); } });
    c.globalAlpha = 1; if (moving) ask(); else last = 0;
  };
  const ask = () => { frame ||= requestAnimationFrame(paint); };
  const free = () => { canvas.width = canvas.height = 1; [still, glow, ...sprites].forEach((e) => { if (e) e.width = e.height = 1; }); still = glow = null; sprites = []; };
  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight, g = floorEl.offsetTop, k = gateEl.offsetHeight; if (!near || !w || !h) return;
    if (still && w === W && h === H && g === ground && k === gate) return;
    free(); W = w; H = h; ground = g; gate = k; dpr = Math.min(devicePixelRatio || 1, 1.5); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); prepare(); ask();
  };
  // far from the screen it gives all its memory back
  const watch = new IntersectionObserver((all) => { near = !!all.at(-1)?.isIntersecting; if (near) fit(); else free(); }, { rootMargin: "60% 0px" }); watch.observe(stage);
  return { draw(to, at) { if (step < 0 && at < 4) seen[at] = 1; p = to; step = at; ask(); }, fit, stop() { watch.disconnect(); cancelAnimationFrame(frame); free(); } };
}
