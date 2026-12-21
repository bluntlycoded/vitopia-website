"use client";
import { useEffect, useRef } from "react";

export interface Particle { x: number; y: number; vx: number; vy: number; r: number; life: number; max: number; hue: number }
export interface TrailBehaviour {
  max: number;
  spawn(x: number, y: number, dx: number, dy: number, out: Particle[]): void;
  step(p: Particle, dt: number): void;
  draw(c: CanvasRenderingContext2D, p: Particle, colors: string[]): void;
}
/** Pointer trail on one canvas. The loop runs only while particles are alive. */
export function PointerCanvas({ behaviour, tokens, blend }: { behaviour: TrailBehaviour; tokens: string[]; blend: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const css = getComputedStyle(canvas);
    const colors = tokens.map((t) => css.getPropertyValue(`--${t}`).trim());
    let parts: Particle[] = [], raf = 0, last = 0, px = -1, py = -1;
    const dpr = Math.min(devicePixelRatio, 1.5);
    const size = () => { canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const frame = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.05); last = t;
      c.clearRect(0, 0, innerWidth, innerHeight);
      parts = parts.filter((p) => (p.life -= dt) > 0);
      for (const p of parts) { behaviour.step(p, dt); behaviour.draw(c, p, colors); }
      raf = parts.length ? requestAnimationFrame(frame) : 0;
    };
    const move = (e: PointerEvent) => {
      if (px < 0) { px = e.clientX; py = e.clientY; return; }
      const dx = e.clientX - px, dy = e.clientY - py;
      if (dx * dx + dy * dy < 36) return;
      behaviour.spawn(e.clientX, e.clientY, dx, dy, parts); px = e.clientX; py = e.clientY;
      if (parts.length > behaviour.max) parts.splice(0, parts.length - behaviour.max);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    };
    size();
    window.addEventListener("resize", size); window.addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); window.removeEventListener("pointermove", move); parts = []; };
  }, [behaviour, tokens]);
  return <canvas ref={ref} className="cursor-canvas" style={{ mixBlendMode: blend as "normal" }} aria-hidden />;
}
