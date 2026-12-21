"use client";
import { useMemo } from "react";
import { PointerCanvas, type TrailBehaviour } from "@/components/effects/PointerCanvas";
const TOKENS = ["primary", "secondary", "accent", "highlight"];
/** Wet ink: blobs stretch along the stroke, then dry up. */
export default function Cursor({ density }: { density: number }) {
  const behaviour = useMemo<TrailBehaviour>(() => ({
    max: Math.round(20 + density * 70),
    spawn(x, y, dx, dy, out) {
      const speed = Math.min(Math.hypot(dx, dy), 60);
      out.push({ x, y, vx: dx * 0.6, vy: dy * 0.6, r: 5 + speed * 0.2, life: 0.55, max: 0.55, hue: Math.floor(performance.now() / 500) % 4 });
      if (Math.random() < density * 0.5) out.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160, r: 2 + Math.random() * 4, life: 0.5, max: 0.5, hue: Math.floor(Math.random() * 4) });
    },
    step(p, dt) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9; },
    draw(c, p, colors) { c.fillStyle = colors[p.hue] ?? "#fff"; c.beginPath(); c.ellipse(p.x, p.y, p.r * (p.life / p.max) * 1.4, p.r * (p.life / p.max), Math.atan2(p.vy, p.vx), 0, 7); c.fill(); },
  }), [density]);
  return <PointerCanvas behaviour={behaviour} tokens={TOKENS} blend="normal" />;
}
