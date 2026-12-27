/** Light taps in the hand, for a finger only. Android's motor is given pulses so short that it clicks and does not buzz (a page can set their length, not their strength). Lengths in milliseconds. */
export const TAPS = { enter: 12, button: 8, register: [8, 70, 18] };

export function tap(kind: keyof typeof TAPS) {
  let nav = navigator; try { nav = parent.navigator; } catch { /* framed by another site */ } // Home is a frame that goes away as its links open, and a pulse ends with its page
  if (!nav.vibrate || nav.userActivation?.hasBeenActive === false || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  nav.vibrate(TAPS[kind]);
}

/** An iPhone has no vibration for pages, but its own switch ticks when a finger taps it. */
export const ticks = () => !("vibrate" in navigator) && "switch" in HTMLInputElement.prototype && matchMedia("(pointer: coarse)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Lays such a switch, unseen, inside a button; its click goes on to the button. Not for links and submit buttons: there the switch would keep the press to itself. */
export function tick(b: HTMLElement) {
  if (b.querySelector(":scope > .wtick")) return;
  const s = document.createElement("input"); s.type = "checkbox"; s.setAttribute("switch", ""); s.tabIndex = -1; s.setAttribute("aria-hidden", "true"); s.className = "wtick";
  s.style.cssText = "position:absolute;z-index:2;inset:0;width:100%;height:100%;margin:0;opacity:0"; if (getComputedStyle(b).position === "static") b.style.position = "relative"; b.append(s);
}
