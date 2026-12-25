/** How a design turns: it starts and stops gently, never swings past where it is going, and looks the same however many frames a second the device draws. */
export interface Turn { at: number; speed: number }

/** Moves a turn towards `to` for `dt` seconds, like a well-oiled door closer. A higher pace is quicker. Infinity seconds goes straight there. */
export function ease(s: Turn, to: number, pace: number, dt: number) {
  if (dt === Infinity) { s.at = to; s.speed = 0; return; }
  const off = s.at - to, pull = s.speed + pace * off, k = Math.exp(-pace * dt);
  s.at = to + (off + pull * dt) * k; s.speed = (s.speed - pace * pull * dt) * k;
}
/** Where a turn comes to rest when it is let go: it keeps the speed the hand gave it and slows down from there. */
export const rest = (s: Turn, pace: number, most = 12) => s.at + (2 * Math.max(-most, Math.min(most, s.speed))) / pace;
export const moving = (s: Turn, to: number) => Math.abs(s.at - to) > 0.002 || Math.abs(s.speed) > 0.01;

/** Which way round a design is shown first: from the back, where most of them have their picture. */
export const home = (d: { back: string | null }) => (d.back ? Math.PI : 0);
