"use client";
import { useEffect, useRef } from "react";
/** Slow drifting particles: paint drops in Rangverse, lamp embers in Navarasa. Stops while off screen or in a hidden tab. */
export function Motes({ density, speed, kind, colors }: { density: number; speed: number; kind: "drops" | "embers"; colors: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null), key = colors.join();
  useEffect(() => {
    const canvas = ref.current, c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const palette = key.split(","), count = Math.round(density * (kind === "drops" ? 44 : 60)), dpr = Math.min(devicePixelRatio, 1.5);
    const make = () => ({ x: Math.random(), y: Math.random(), r: kind === "drops" ? 3 + Math.random() * 11 : 0.8 + Math.random() * 2.2, v: 0.012 + Math.random() * 0.035, phase: Math.random() * 6.3, hue: Math.floor(Math.random() * palette.length) });
    const list = Array.from({ length: count }, make);
    let raf = 0, last = 0, seen = true, w = 0, h = 0;
    const size = () => { w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * dpr; canvas.height = h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const frame = (t: number) => {
      const dt = Math.min((t - last) / 1000, 0.05); last = t; c.clearRect(0, 0, w, h);
      for (const p of list) {
        p.y -= p.v * dt * speed; if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
        const x = p.x * w + Math.sin(t / 1900 + p.phase) * 16, y = p.y * h;
        c.fillStyle = palette[p.hue]!; c.globalAlpha = kind === "drops" ? 0.8 : 0.35 + 0.5 * Math.abs(Math.sin(t / 700 + p.phase));
        c.beginPath(); c.arc(x, y, p.r, 0, 6.3); if (kind === "drops") c.arc(x + p.r * 1.3, y + p.r * 0.9, p.r * 0.32, 0, 6.3); c.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    const sync = () => { const run = seen && !document.hidden; if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; } };
    const io = new IntersectionObserver(([e]) => { seen = e!.isIntersecting; sync(); }), ro = new ResizeObserver(size);
    size(); io.observe(canvas); ro.observe(canvas); document.addEventListener("visibilitychange", sync);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", sync); };
  }, [density, speed, kind, key]);
  return <canvas ref={ref} className="motes" aria-hidden />;
}
