import { describe, expect, it } from "vitest";
// @ts-expect-error plain JavaScript of the campus page, without types
import { makeGrid } from "../../vendor/vitopia-home/src/walkmap.js";

/** How high the drone has to fly over a place (vendor/vitopia-home/src/walkmap.js). */
describe("flying over the campus", () => {
  const G = makeGrid();
  G.poly([[0, 0], [20, 0], [20, 20], [0, 20]], 3);
  G.roof([0, 0], [20, 0], [20, 20], 30); G.roof([0, 0], [20, 20], [0, 20], 30);
  G.poly([[40, 0], [44, 0], [44, 4], [40, 4]], 2);

  it("open ground needs no height", () => expect(G.clear(-30, -30)).toBe(0));
  it("a building needs its roof and room above it, up to its edge", () => {
    expect(G.clear(10, 10)).toBe(38); expect(G.clear(21, 10)).toBe(38); expect(G.clear(25, 10)).toBe(0);
  });
  it("something low needs a few metres", () => expect(G.clear(42, 2)).toBe(9));
  it("the campus ends at its edge, however high you fly", () => expect(G.clear(-9999, 0)).toBe(Infinity));
  it("a mast is as high as it is", () => { G.disc(80, 80, 2, 2); G.mast(80, 80, 4, 38); expect(G.clear(80, 80)).toBe(38); });
});
