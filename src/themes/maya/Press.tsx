"use client";
import { useEffect } from "react";

const LIVE = ':is(.btn, .clasp, .go3d, .who, .whold, .vd-play, .vx-song button):not(.btn-off, :disabled, [aria-disabled="true"])', COLOURS = ["#38b8b5", "#ffbf50", "#fff4df", "#ffbf50"];

/** The buttons go down when pressed (buttons.css), and the press throws a few flecks from the very spot. One listener for the whole page; the sparks are laid over the page and taken away again, never inside a button. Nothing of it for people who ask for less motion. */
export function Press() {
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)"), off = new AbortController(), opt = { signal: off.signal, passive: true };
    document.addEventListener("click", (e) => {
      if (calm.matches || !e.isTrusted || !e.detail || !(e.target instanceof Element) || !e.target.closest(LIVE)) return; // a key press has no spot to spark from
      const box = document.createElement("div"); box.setAttribute("aria-hidden", "true"); box.className = "press-sparks"; box.style.cssText = `position:fixed;left:${e.clientX}px;top:${e.clientY}px;z-index:2147483000;pointer-events:none`;
      for (let i = 0; i < 9; i++) {
        const s = document.createElement("i"), a = (i / 9) * Math.PI * 2 + Math.random() * 0.5, far = 34 + Math.random() * 30; s.style.cssText = `position:absolute;left:-3px;top:-3px;width:${i % 3 ? 6 : 9}px;height:6px;border-radius:${i % 2 ? "50%" : "2px"};background:${COLOURS[i % 4]}`; box.append(s);
        s.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * far}px,${Math.sin(a) * far}px) rotate(${a}rad) scale(.2)`, opacity: 0 }], { duration: 520, easing: "cubic-bezier(.15,.8,.4,1)", fill: "forwards" });
      }
      document.body.append(box); setTimeout(() => box.remove(), 560);
    }, { ...opt, capture: true });
    return () => { off.abort(); };
  }, []);
  return null;
}
