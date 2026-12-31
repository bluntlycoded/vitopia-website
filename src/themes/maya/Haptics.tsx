"use client";
import { useEffect } from "react";
import { tap, type TAPS } from "@/lib/haptics";

// the links that look or work like a button, on the site's pages and inside the frames of Home and the 3D campus alike (theirs stand outside .site)
const REGISTER = ':is([href^="/registration"], [href*="/go/register"])', CARD = ".mc a, .zbig, .pcard, .cw-view, .vx-orbit a, .flag", MAIN = ".btn:not(.btn-quiet, .ghost), .clasp, .go3d", LETTER = "[data-write]";
const BUTTONS = `a:is(${REGISTER}, ${CARD}, .btn, .clasp, .go3d, .my-brand, .foot-home, .my-dock a, .menu a):not(.btn-off, [aria-disabled="true"])`;

/** Whether it leads to another page: not to a place on this one, a letter or a call. In a frame, "this page" is that of the site around it. */
const leaves = (a: HTMLAnchorElement) => {
  let here = location; try { here = parent.location; void here.pathname; } catch { here = location; }
  return /^https?:$/.test(a.protocol) && (a.origin !== here.origin || a.pathname !== here.pathname);
};
const kindOf = (a: Element): keyof typeof TAPS => a.matches(LETTER) ? "letter" : a.matches(REGISTER) ? "register" : a.matches(CARD) ? "card" : a.matches(MAIN) ? "main" : "link";

/** A button that opens another page answers a finger with a tap of its kind (lib/haptics.ts); whatever leads to registration and passes beats like a heart, and "Write to us" (data-write) types and sends. On phones it moves as it feels (data-go, buttons.css), and no page waits for it. All else is still: menus, filters, switches, scrolling. Mounted once in each document: the site's shell, the two frames (vx/Home.tsx) and the sports portal. */
export function Haptics() {
  useEffect(() => {
    const off = new AbortController();
    let moving: HTMLElement | null = null, done = 0;
    const rest = () => { clearTimeout(done); moving?.removeAttribute("data-go"); moving = null; };
    document.addEventListener("click", (e) => {
      if (!e.isTrusted || !(e.target instanceof Element)) return;
      const a = e.target.closest<HTMLAnchorElement>(BUTTONS); if (!a || !(a.matches(LETTER) || leaves(a))) return;
      const kind = kindOf(a); if ((e as PointerEvent).pointerType === "touch") tap(kind);
      rest(); void a.offsetWidth; moving = a; a.dataset.go = kind; done = window.setTimeout(rest, 700); // measured in between, so that a second press starts the movement anew
    }, { signal: off.signal, capture: true });
    return () => { off.abort(); rest(); };
  }, []);
  return null;
}
