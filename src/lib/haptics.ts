/** Light taps in the hand, for a finger only. Android's motor is given pulses so short that it clicks and does not buzz (a page can set their length, not their strength). Lengths in milliseconds: a pulse, a rest, a pulse. What feels alike does alike. */
export const TAPS = {
  register: [26, 110, 14, 340, 26, 110, 14],   // a heartbeat, twice: lub-dub, lub-dub
  main: 18, card: 14, link: 8,                 // a firm press, a soft knock, a light tap
};

export function tap(kind: keyof typeof TAPS) {
  let nav = navigator; try { nav = parent.navigator; } catch { /* framed by another site */ } // Home is a frame that goes away as its links open, and a pulse ends with its page
  if (!nav.vibrate || nav.userActivation?.hasBeenActive === false || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  nav.vibrate(TAPS[kind]);
}
