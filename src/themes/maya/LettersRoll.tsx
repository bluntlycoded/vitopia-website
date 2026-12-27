"use client";
import { useEffect } from "react";

/* Press a button and its word rolls up, letter after letter, while the same word comes in from below. Only a press does this, never a pointer passing over, and no link waits for it.
   The button's own words are never touched: for a quarter of a second they are only see-through, and a copy of each letter, measured from where the browser has set it, rolls in its place (styles.css). The copies stand in data attributes, so nothing reads the word twice. */
const BTN = '.btn:not(.btn-off, :disabled, [aria-disabled="true"])', LETTER = 160, STEP = 8, SPREAD = 90; // milliseconds; a long label's letters follow each other faster, so that every word is done in a quarter of a second

export function LettersRoll() {
  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)"), off = new AbortController(), on = { signal: off.signal, passive: true, capture: true } as const;
    let el: HTMLElement | null = null, copy: HTMLElement | null = null, placed = false, done = 0;
    const end = () => { clearTimeout(done); seen.disconnect(); copy?.remove(); if (el) { el.removeAttribute("data-roll"); if (placed) el.style.removeProperty("position"); } el = copy = null; placed = false; };
    const seen = new MutationObserver(end); // the button has new words (Play, Pause): they show at once

    const press = (b: HTMLElement) => {
      end(); if (still.matches) return;
      const box = b.getBoundingClientRect(), size = b.offsetWidth / (box.width || 1), k = Math.abs(size - 1) < .02 ? 1 : size, all = document.createElement("span"), letters: HTMLElement[] = [];
      all.className = "roll"; all.setAttribute("aria-hidden", "true");
      const walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), cut = new Intl.Segmenter(undefined, { granularity: "grapheme" }), range = document.createRange();
      for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
        const from = n.parentElement!; if (!n.data.trim() || from.closest("svg") || from.offsetWidth < 2) continue;
        const words = document.createElement("span"); if (from !== b) { const c = getComputedStyle(from); Object.assign(words.style, { font: c.font, letterSpacing: c.letterSpacing, textTransform: c.textTransform, color: c.color }); }
        for (const { segment, index } of cut.segment(n.data)) {
          if (!segment.trim()) continue; range.setStart(n, index); range.setEnd(n, index + segment.length); const r = range.getClientRects()[0]; if (!r?.width) continue;
          const i = document.createElement("i"); i.dataset.c = segment; Object.assign(i.style, { left: `${(r.left - box.left) * k - b.clientLeft}px`, top: `${(r.top - box.top) * k - b.clientTop}px`, width: `${r.width * k}px`, height: `${r.height * k}px`, lineHeight: `${r.height * k}px` }); letters.push(i); words.append(i);
        }
        all.append(words);
      }
      if (!letters.length) return; const step = Math.min(STEP, SPREAD / letters.length); letters.forEach((i, n) => i.style.setProperty("--d", `${n * step}ms`));
      el = b; copy = all; placed = getComputedStyle(b).position === "static"; if (placed) b.style.position = "relative";
      b.append(all); b.setAttribute("data-roll", ""); seen.observe(b, { childList: true, characterData: true, subtree: true }); done = window.setTimeout(end, LETTER + step * letters.length + 20);
    };
    const button = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>(BTN) : null);
    document.addEventListener("pointerdown", (e) => { const b = e.button === 0 && button(e); if (b) press(b); }, on);
    document.addEventListener("keydown", (e) => { const b = !e.repeat && (e.key === "Enter" || e.key === " ") && button(e); if (b) press(b); }, on);
    // the finger went on to scroll: the letters roll back from where they are
    document.addEventListener("pointercancel", () => { if (!copy) return; const all = copy.getAnimations({ subtree: true }), t = Math.max(0, ...all.map((a) => Number(a.currentTime) || 0)); all.forEach((a) => a.reverse()); clearTimeout(done); done = window.setTimeout(end, Math.min(t, LETTER + SPREAD) + 20); }, on);
    window.addEventListener("pagehide", end, { signal: off.signal });
    return () => { off.abort(); end(); };
  }, []);
  return null;
}
