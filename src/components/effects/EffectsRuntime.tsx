"use client";
import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import { useSite, useSitePath } from "@/components/shared/SiteContext";
import type { ThemeSlug } from "@/lib/theme/definitions";
import { useQuality } from "./quality";

/** Maya has none: nothing follows the pointer there, and its pages scroll the way the computer itself does. */
const CURSORS: Partial<Record<ThemeSlug, ComponentType<{ density: number }>>> = {
  rangverse: dynamic(() => import("@/themes/rangverse/Cursor"), { ssr: false }),
  navarasa: dynamic(() => import("@/themes/navarasa/Cursor"), { ssr: false }),
};
/**
 * The single owner of scroll animation. GSAP drives scroll-linked movement and Lenis feeds it;
 * both are created here and torn down together on navigation or theme change.
 */
export function EffectsRuntime() {
  const { theme, version, smoothScroll } = useSite();
  const path = useSitePath();
  const q = useQuality();
  const scroll = q.on("scroll"), motion = q.motion, lenisOn = scroll && smoothScroll && !q.coarse && theme !== "maya";
  const Cursor = CURSORS[theme];

  useEffect(() => {
    if (!scroll) return;
    let dead = false, cleanup = () => {};
    void (async () => {
      const [{ gsap }, { ScrollTrigger }, Lenis] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger"), lenisOn ? import("lenis").then((m) => m.default) : null]);
      if (dead) return;
      gsap.registerPlugin(ScrollTrigger);
      const lenis = Lenis ? new Lenis({ lerp: 0.12, anchors: true }) : null;
      const raf = (t: number) => lenis?.raf(t * 1000);
      if (lenis) { lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0); }
      const root = document.querySelector<HTMLElement>("[data-theme]");
      const ctx = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>("[data-depth]").forEach((el) => {
          const depth = Number(el.dataset.depth) * motion;
          gsap.fromTo(el, { yPercent: 0 }, { yPercent: depth, ease: "none", scrollTrigger: { trigger: el.closest("section") ?? el, start: "top top", end: "bottom top", scrub: true } });
        });
        gsap.utils.toArray<HTMLElement>("[data-spin]").forEach((el) => {
          gsap.to(el, { rotate: Number(el.dataset.spin) * motion, ease: "none", scrollTrigger: { trigger: el.closest("section") ?? el, start: "top bottom", end: "bottom top", scrub: 0.6 } });
        });
        gsap.utils.toArray<HTMLElement>("[data-slide]").forEach((el) => {
          gsap.fromTo(el, { xPercent: Number(el.dataset.slide) * motion }, { xPercent: 0, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "center 60%", scrub: 0.5 } });
        });
      }, root ?? undefined);
      document.documentElement.dataset.triggers = String(ScrollTrigger.getAll().length);
      cleanup = () => { ctx.revert(); gsap.ticker.remove(raf); lenis?.destroy(); document.documentElement.dataset.triggers = String(ScrollTrigger.getAll().length); };
    })();
    return () => { dead = true; cleanup(); };
  }, [path, theme, version, scroll, motion, lenisOn]);

  return <>{q.on("cursor") && Cursor && <Cursor key={theme} density={q.particles} />}{q.on("transitions") && <PageTransition />}</>;
}
/** Plays the theme's wipe after a navigation or theme change. Purely decorative: it never delays the new page. */
function PageTransition() {
  const path = useSitePath();
  const { theme } = useSite();
  const id = `${theme}:${path}`;
  const last = useRef(id);
  const [run, setRun] = useState(0);
  useLayoutEffect(() => { if (last.current !== id) { last.current = id; setRun((n) => n + 1); } }, [id]);
  return run ? <div key={run} className="wipe" aria-hidden onAnimationEnd={(e) => { if (e.target === e.currentTarget) setRun(0); }}><i /><i /><i /></div> : null;
}
