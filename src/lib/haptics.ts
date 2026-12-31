/** Soft strokes in the hand, for a finger only. A page can set the length of a pulse on Android's motor, not its strength: so a touch here is a few feather-light pulses that swell and fade, close enough to run together, and never one hard buzz. Lengths in milliseconds: a pulse, a rest, a pulse. What feels alike does alike. */
export const TAPS = {
  register: [4, 20, 7, 20, 4, 110, 4, 22, 5, 420, 4, 22, 6, 22, 4, 120, 4],   // a slow, calm heartbeat, twice, the second one fainter
  main: [4, 22, 6, 20, 8, 22, 6, 26, 4],   // fingertips brushing past
  card: [4, 24, 6, 26, 4],                 // a shorter brush
  letter: [4, 30, 4, 30, 4, 60, 10, 14, 7, 18, 5, 24, 4],   // three keys typed, then the letter slides off. Short, since a pulse ends once the mail app is in front
  link: 5,                                 // barely there
};

export function tap(kind: keyof typeof TAPS) {
  let nav = navigator; try { nav = parent.navigator; } catch { /* framed by another site */ } // Home is a frame that goes away as its links open, and a pulse ends with its page
  if (!nav.vibrate || nav.userActivation?.hasBeenActive === false || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  nav.vibrate(TAPS[kind]);
}
