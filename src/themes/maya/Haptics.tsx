"use client";
import { useEffect } from "react";
import { tap, tick, ticks } from "@/lib/haptics";

// on the site's pages and inside Home's frame alike (its buttons stand outside .site)
const PRESSED = '.btn:not(.btn-off, :disabled, [aria-disabled="true"]), .mode-switch, .go3d', OWN = ':is(.btn, .mode-switch, .enter):is(button[type="button"])';
const REGISTER = 'a:is([href^="/registration"], [href*="/go/register"])';

/** The buttons answer a finger with one light tap (lib/haptics.ts); whatever leads to registration has a rhythm of its own, soft and then firm. Nothing that scrolls, hovers or repeats does. */
export function Haptics() {
  useEffect(() => {
    const off = new AbortController();
    document.addEventListener("click", (e) => { if (!e.isTrusted || (e as PointerEvent).pointerType !== "touch" || !(e.target instanceof Element)) return; const on = (s: string) => (e.target as Element).closest(s); if (on(".enter")) tap("enter"); else if (on(REGISTER)) tap("register"); else if (on(PRESSED)) tap("button"); }, { signal: off.signal, capture: true });
    if (!ticks()) return () => off.abort();
    let raf = 0; const lay = () => { raf = 0; document.querySelectorAll<HTMLElement>(OWN).forEach(tick); }, seen = new MutationObserver(() => { raf ||= requestAnimationFrame(lay); });
    const late = setTimeout(() => { lay(); seen.observe(document.body, { childList: true, subtree: true }); }, 1500); // after React has taken over the page
    return () => { off.abort(); clearTimeout(late); cancelAnimationFrame(raf); seen.disconnect(); };
  }, []);
  return null;
}
