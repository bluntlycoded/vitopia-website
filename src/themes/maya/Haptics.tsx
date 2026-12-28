"use client";
import { useEffect } from "react";
import { tap, tick, ticks } from "@/lib/haptics";

// on the site's pages and inside the frames of Home and the 3D campus alike (their buttons stand outside .site): every button, and the links that look or work like one. Links within text stay still
const PRESSED = ':is(button, summary, [role="button"], .btn, .go3d, .clasp, .my-brand, .foot-home, .my-uni, .my-dock a, .menu a, .mc a, .mc-jump a, .zbig, .pcard, .cw-view, .vx-orbit a, .flag, .vx-belt-stop):not(.btn-off, :disabled, [aria-disabled="true"])';
// an iPhone's switch would hold a finger that means to scroll, so not in the rows that slide sideways (day and filter chips)
const OWN = ':is(.btn, .mode-switch, .enter, .menu-btn, .menu-close, .my-radio, .menu-radio, .filter-more, .icon-btn, .fold button):is(button[type="button"])';
const REGISTER = 'a:is([href^="/registration"], [href*="/go/register"])';

/** Every button of the site answers a finger with one light tap (lib/haptics.ts); whatever leads to registration has a rhythm of its own, soft and then firm. Nothing that scrolls, hovers or repeats does. Mounted once in each document: the site's shell, the two frames (vx/Home.tsx), the T-shirt vote and the sports portal. */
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
