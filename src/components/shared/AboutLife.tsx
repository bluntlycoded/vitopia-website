"use client";
import { useEffect } from "react";

/** What moves on the About page's first screen besides its style sheet: a light under the pointer in every box, and the numbers counting up once. Without it the page is complete, only still. */
export function AboutLife() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".abv"); if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const off = new AbortController();
    root.addEventListener("pointermove", (e) => {
      const box = e.pointerType === "mouse" && (e.target as Element).closest<HTMLElement>(".abv-box"); if (!box) return;
      const r = box.getBoundingClientRect(); box.style.setProperty("--mx", `${e.clientX - r.left}px`); box.style.setProperty("--my", `${e.clientY - r.top}px`);
    }, { signal: off.signal, passive: true });
    // only the text inside the node changes, and it always ends as the page was sent
    const nums = [...root.querySelectorAll(".abv-nums b")].flatMap((b) => { const t = b.firstChild as Text | null, m = t?.nodeValue?.match(/^(\D*)([\d,]+)(.*)$/); return t && m ? [{ t, own: t.nodeValue!, pre: m[1]!, to: +m[2]!.replace(/,/g, ""), post: m[3]! }] : []; });
    let raf = 0; const done = () => { cancelAnimationFrame(raf); for (const n of nums) n.t.nodeValue = n.own; };
    const seen = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return; seen.disconnect(); const from = performance.now();
      const step = (now: number) => { const k = Math.min(1, Math.max(0, (now - from) / 1300)), ease = 1 - (1 - k) ** 3; if (k === 1) return done(); for (const n of nums) n.t.nodeValue = n.pre + Math.round(n.to * ease).toLocaleString("en-IN") + n.post; raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }, { threshold: .4 });
    const list = root.querySelector(".abv-nums"); if (list) seen.observe(list);
    return () => { off.abort(); seen.disconnect(); done(); };
  }, []);
  return null;
}
