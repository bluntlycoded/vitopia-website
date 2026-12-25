import { describe, expect, it } from "vitest";
import { ease, home, moving, rest, type Turn } from "@/components/vote/turn";

/** Every position of a turn, drawn `fps` times a second for `seconds`. */
const run = (from: Turn, to: number, pace: number, fps: number, seconds: number) => { const s = { ...from }, seen = [s.at]; for (let i = 0; i < Math.round(fps * seconds); i++) { ease(s, to, pace, 1 / fps); seen.push(s.at); } return { s, seen }; };

describe("turning a design", () => {
  it("looks the same on a slow phone and on a fast screen", () => {
    for (const at of [0.2, 0.5, 1]) { const [a, b, c] = [20, 60, 240].map((fps) => run({ at: Math.PI, speed: 0 }, 0, 5.5, fps, at).s.at); expect(a).toBeCloseTo(b!, 6); expect(c).toBeCloseTo(b!, 6); }
  });
  it("starts gently, never goes back or past the end, and arrives", () => {
    const { s, seen } = run({ at: 0, speed: 0 }, Math.PI, 5.5, 60, 2), steps = seen.slice(1).map((v, i) => v - seen[i]!);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0); expect(Math.max(...seen)).toBeLessThanOrEqual(Math.PI); expect(steps[0]).toBeLessThan(Math.max(...steps) / 4);
    for (let i = 1; i < steps.length; i++) expect(Math.abs(steps[i]! - steps[i - 1]!)).toBeLessThan(0.05); // no jerk from one frame to the next
    expect(moving(s, Math.PI)).toBe(false);
  });
  it("keeps the speed of the hand when it is let go, and slows down from there", () => {
    const hand: Turn = { at: 1, speed: 6 }, to = rest(hand, 5.5), { s, seen } = run(hand, to, 5.5, 120, 2); expect((seen[1]! - seen[0]!) * 120).toBeCloseTo(6, 0); expect(Math.max(...seen)).toBeLessThanOrEqual(to + 1e-9); expect(s.at).toBeCloseTo(to, 2);
    expect(rest({ at: 0, speed: 500 }, 5.5)).toBeLessThan(Math.PI * 2); expect(rest({ at: 2, speed: 0 }, 5.5)).toBe(2); // a hard flick does not spin on for ever, and a still hand leaves it where it is
  });
  it("goes straight there for people who asked for less movement", () => { const s = { at: 0, speed: 3 }; ease(s, 2, 5.5, Infinity); expect(s).toEqual({ at: 2, speed: 0 }); });
  it("begins at the back, or at the front when there is no back", () => { expect(home({ back: "/b.webp" })).toBe(Math.PI); expect(home({ back: null })).toBe(0); });
});
