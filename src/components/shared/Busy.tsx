"use client";
import { useEffect, useState } from "react";

const WAIT = 3 * 60_000, KEY = "vx:busy-until", TICKS = 60;
/** When this visitor's wait ends. Opening the page again goes on with the same wait instead of starting a new one. */
function until(): number {
  const now = Date.now();
  try { const had = Number(sessionStorage.getItem(KEY)); if (had > now && had <= now + WAIT) return had; sessionStorage.setItem(KEY, String(now + WAIT)); } catch { /* storage blocked: a new wait */ }
  return now + WAIT;
}
/**
 * Shown when more people come than the database has room for: three minutes on a clock, then the page opens again by itself.
 * Everybody's clock ends a little apart from the others, so that they do not all come back in the same second. It stands on its own (no style sheet, no data): it is the page for when the rest is missing.
 */
export function Busy() {
  const [left, setLeft] = useState(WAIT);
  useEffect(() => {
    const end = until(), late = Math.random() * 12_000; let gone = false;
    const tick = () => { const ms = end - Date.now(); setLeft(Math.max(0, ms)); if (ms <= -late && !gone) { gone = true; location.reload(); } };
    tick(); const t = setInterval(tick, 500); return () => clearInterval(t);
  }, []);
  const s = Math.ceil(left / 1000), clock = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, lit = Math.ceil((left / WAIT) * TICKS);
  return <main id="main" style={{ minHeight: "100svh", boxSizing: "border-box", display: "grid", placeContent: "center", justifyItems: "center", gap: "1.1rem", padding: "2rem 1.25rem", textAlign: "center", background: "radial-gradient(circle at 50% 38%, #2a1160, #0b0a26 70%)", color: "#fff5e1", fontFamily: "system-ui, sans-serif" }}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/brand/vitopia-logo-2027.webp" width={970} height={382} alt="VITopia 2027" style={{ width: "min(15rem, 60vw)", height: "auto" }} />
    <h1 style={{ margin: 0, fontSize: "clamp(1.7rem, 5vw, 2.6rem)", lineHeight: 1.15, color: "#fff5e1" }}>VITopia is very busy right now</h1>
    <div role="timer" aria-label="Time until this page opens again" style={{ position: "relative", width: "min(17rem, 72vw)", aspectRatio: "1", display: "grid", placeItems: "center" }}>
      <svg viewBox="-100 -100 200 200" aria-hidden style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>{Array.from({ length: TICKS }, (_, i) => <rect key={i} x={-1.8} y={-96} width={3.6} height={14} rx={1.8} transform={`rotate(${i * (360 / TICKS)})`} fill={i < lit ? "#ffb43c" : "#ffffff24"} />)}</svg>
      <b style={{ fontSize: "clamp(3.4rem, 16vw, 4.8rem)", lineHeight: 1, fontVariantNumeric: "tabular-nums", color: "#ffb43c" }}>{clock}</b>
    </div>
    <p style={{ margin: 0, maxWidth: "30rem", fontSize: "1.1rem", lineHeight: 1.5 }}>{s ? "Many people are opening it at the same time. Keep this page open and it will load by itself when the counter ends." : "Opening VITopia again…"}</p>
    {left < WAIT - 30_000 && s > 0 && <button type="button" onClick={() => location.reload()} style={{ padding: ".8rem 1.6rem", minHeight: 48, font: "inherit", fontWeight: 700, color: "#160b33", background: "#ffb43c", border: 0, borderRadius: 8, cursor: "pointer" }}>Try now</button>}
  </main>;
}
