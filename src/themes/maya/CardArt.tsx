"use client";
import { useEffect, useRef } from "react";
import { useQuality } from "@/components/effects/quality";
import type { Ink } from "./sportScenes";
import type { Act, Sport } from "./sports";

const LOOP = 2600, W = 320, H = 208, STILL: Partial<Record<Sport | Act, number>> = { cricket: 0.44, volleyball: 0.4, throwball: 0.74, khokho: 0.36, football: 0.5, basketball: 0.55, longjump: 0.56, triplejump: 0.72, shotput: 0.6, discus: 0.6, lifting: 0.72, chess: 0.4, standup: 0.6, kabaddi: 0.45, sprint: 0.66, relay: 0.46, badminton: 0.04, tennis: 0.04, tabletennis: 0.04, hockey: 0.4, handball: 0.46, karate: 0.46, taekwondo: 0.46, yoga: 0.5 };
/** The scene on a card. It is one still drawing until someone points at the card, or on a phone until it is in view, when it plays through once. */
export function CardArt({ art, playing = false }: { art: Sport | Act; playing?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), q = useQuality(), moves = q.ready && !q.reduced;
  useEffect(() => {
    const el = canvas.current, card = el?.closest<HTMLElement>(".mc, .mc-pop"); if (!el || !card) return;
    let dead = false, frame = 0, begun = 0, on = false, paint: ((t: number) => void) | null = null;
    const still = STILL[art] ?? 0.58;
    const tick = (now: number) => { begun ||= now; const t = still + (now - begun) / LOOP; if (!on && t % 1 >= still && t - still >= 1) { paint?.(still); frame = 0; begun = 0; return; } paint?.(t % 1); frame = requestAnimationFrame(tick); };
    const play = () => { if (!moves || !paint) return; on = true; frame ||= requestAnimationFrame(tick); }, rest = () => { on = false; }; // it finishes the move it is in
    const load = async () => {
      const [{ SCENES }, { ACTS }] = await Promise.all([import("./sportScenes"), import("./stageScenes")]), c = el.getContext("2d"); if (dead || !c) return;
      const scene = art in SCENES ? SCENES[art as Sport] : ACTS[art as Act], css = getComputedStyle(el), token = (n: string) => css.getPropertyValue(`--${n}`).trim(), scale = el.clientWidth > 0 ? Math.min(el.clientWidth / W, 1.5) : 1, dpr = Math.min(devicePixelRatio || 1, 2) * scale;
      const ink: Ink = { ink: token("ink"), gold: token("primary"), violet: token("secondary"), teal: token("accent"), pink: token("highlight"), bg: token("bg") };
      el.width = Math.round(W * dpr); el.height = Math.round(H * dpr);
      paint = (t) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.width, el.height); c.setTransform(el.width / W, 0, 0, el.height / H, 0, 0); c.save(); scene(c, t, ink); c.restore(); };
      paint(still); el.dataset.drawn = "";
      if (playing) play(); else if (matchMedia("(hover: none)").matches) { seen.disconnect(); once.observe(el); } else if (card.matches(":hover")) play();
    };
    const seen = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { seen.disconnect(); void load(); } }, { rootMargin: "300px" }), once = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { once.disconnect(); play(); rest(); } }, { threshold: 1, rootMargin: "-18% 0px" });
    const stop = () => { dead = true; seen.disconnect(); once.disconnect(); cancelAnimationFrame(frame); }; seen.observe(el); if (playing) return stop;
    card.addEventListener("pointerenter", play); card.addEventListener("pointerleave", rest); card.addEventListener("focusin", play); card.addEventListener("focusout", rest);
    return () => { stop(); card.removeEventListener("pointerenter", play); card.removeEventListener("pointerleave", rest); card.removeEventListener("focusin", play); card.removeEventListener("focusout", rest); };
  }, [art, moves, playing]);
  return <canvas ref={canvas} width={W} height={H} aria-hidden />;
}
