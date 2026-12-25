"use client";
import { useEffect, useRef, useState } from "react";
import { useQuality } from "@/components/effects/quality";
import { useSitePath } from "@/components/shared/SiteContext";
import type { Ink } from "./sportScenes";
import { SPORTS, type Sport } from "./sports";

const LOOP = 1500, LEAVE = 320, GIVE_UP = 8000;
/**
 * Plays the matching sport when someone opens it. The page loads underneath while it runs: the scene plays through once,
 * keeps going only if the page is still on its way, and any tap or key ends it.
 */
export function SportLoader() {
  const q = useQuality(), path = useSitePath(), on = q.on("transitions"), sharp = q.tier === "high" ? 2 : 1.25;
  const [show, setShow] = useState<{ sport: Sport; title: string } | null>(null), canvas = useRef<HTMLCanvasElement>(null), arrived = useRef(false);
  useEffect(() => { arrived.current = true; }, [path]);
  useEffect(() => {
    if (!on) return;
    void import("./sportScenes");
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.<HTMLAnchorElement>("a[data-loader]"), sport = a?.dataset.loader as Sport;
      if (!a || !SPORTS.includes(sport) || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.pathname === location.pathname) return;
      arrived.current = false; setShow({ sport, title: (a.dataset.title ?? a.textContent ?? "").replace(/ \((Wo)?men\)$/i, "") });
    };
    addEventListener("click", click, true);
    return () => removeEventListener("click", click, true);
  }, [on]);
  useEffect(() => {
    const el = canvas.current; if (!show || !el) return;
    let frame = 0, dead = false, leaveAt = 0;
    const start = performance.now(), css = getComputedStyle(el), token = (n: string) => css.getPropertyValue(`--${n}`).trim(), skip = () => { leaveAt ||= performance.now(); };
    const ink: Ink = { ink: token("ink"), gold: token("primary"), violet: token("secondary"), teal: token("accent"), pink: token("highlight"), bg: token("bg") };
    const armed = setTimeout(() => { addEventListener("pointerdown", skip); addEventListener("keydown", skip); }, 250);
    void import("./sportScenes").then(({ SCENES, drawGate }) => {
      const c = el.getContext("2d"); if (dead) return; if (!c) return setShow(null);
      const draw = (now: number) => {
        const age = Math.max(0, now - start), dpr = Math.min(devicePixelRatio || 1, sharp), w = el.clientWidth, h = el.clientHeight, W = Math.round(w * dpr), H = Math.round(h * dpr);
        if (!leaveAt && ((arrived.current && age >= LOOP) || age > GIVE_UP)) leaveAt = now;
        const out = leaveAt ? Math.min(1, Math.max(0, now - leaveAt) / LEAVE) : 0; if (out >= 1) return setShow(null);
        if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
        const s = Math.min(w / 366, (h * 0.78) / 366) * (1 + out * 0.5), open = 1 - (1 - Math.min(1, age / 260)) ** 3; el.parentElement!.style.opacity = String(1 - out);
        c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.translate(w / 2, h * 0.43); c.scale(s, s); c.translate(-160, -104);
        drawGate(c, ink, age / 2600, open);
        c.save(); c.beginPath(); c.arc(160, 104, 148 * open, 0, Math.PI * 2); c.clip(); SCENES[show.sport](c, (age % LOOP) / LOOP, ink); c.restore();
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
    }).catch(() => setShow(null));
    return () => { dead = true; cancelAnimationFrame(frame); clearTimeout(armed); removeEventListener("pointerdown", skip); removeEventListener("keydown", skip); };
  }, [show, sharp]);
  return show && <div className="my-loader" data-sport={show.sport} role="status"><canvas ref={canvas} aria-hidden /><p><span className="sr-only">Opening </span>{show.title}</p></div>;
}
