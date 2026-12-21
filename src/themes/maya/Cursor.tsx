"use client";
import { useMemo } from "react";
import { PointerCanvas, type TrailBehaviour } from "@/components/effects/PointerCanvas";
const TOKENS = ["primary", "accent", "ink"];
/** Stardust: four-pointed sparks that drift down and go out. */
export default function Cursor({ density }: { density: number }) {
  const behaviour = useMemo<TrailBehaviour>(() => ({
    max: Math.round(24 + density * 90),
    spawn(x, y, dx, dy, out) { const n = 1 + Math.round(density * 2); for (let i = 0; i < n; i++) { const life = 0.5 + Math.random() * 0.8; out.push({ x: x - dx * Math.random(), y: y - dy * Math.random(), vx: (Math.random() - 0.5) * 34, vy: 14 + Math.random() * 30, r: 1.5 + Math.random() * 4.5, life, max: life, hue: Math.floor(Math.random() * 3) }); } },
    step(p, dt) { p.x += p.vx * dt; p.y += p.vy * dt; },
    draw(c, p, colors) { const k = p.life / p.max, r = p.r * (0.5 + 0.5 * Math.sin(k * 14)) + 0.6; c.globalAlpha = k; c.fillStyle = colors[p.hue] ?? "#fff"; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, q = i % 2 ? r * 0.28 : r * 1.5; c.lineTo(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q); } c.fill(); c.globalAlpha = 1; },
  }), [density]);
  return <PointerCanvas behaviour={behaviour} tokens={TOKENS} blend="screen" />;
}
