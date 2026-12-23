import { describe, expect, it } from "vitest";
import { BEAT, songAt } from "@/themes/vx/song-beat";

describe("the song's beat", () => {
  it("counts beats evenly from the first to the last", () => { for (const n of [0, 1, 64, 127, 128, 300, 378]) { const s = songAt(0.41 + (n + 0.1) * BEAT); expect(s.beat).toBe(n); expect(s.past).toBeCloseTo(0.1, 5); } });
  it("marks one strong beat in four", () => expect(Array.from({ length: 16 }, (_, n) => songAt(0.42 + n * BEAT).strong).filter(Boolean)).toHaveLength(4));
  it("gives a loudness for every moment, also past the measured minute", () => { for (let t = 0; t < 180; t += 0.37) { const s = songAt(t); for (const v of [s.low, s.mid, s.high]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } } expect(songAt(75).mid).toBeGreaterThan(0); });
});
