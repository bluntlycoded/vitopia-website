import { describe, expect, it } from "vitest";
// @ts-expect-error plain JavaScript from the vendored home page
import { AREA, makeGrid, measure } from "../../vendor/vitopia-home/src/walkmap.js";

const box = (x: number, z: number, w: number, h: number) => [[x, z], [x + w, z], [x + w, z + h], [x, z + h]];
describe("the ground map of the campus walk", () => {
  it("goes round a building, never through it", () => {
    const g = makeGrid(); g.poly(box(-20, -40, 40, 80), 3); const way = g.route(-60, 0, 60, 0)!, m = measure(way);
    for (let s = 0; s <= m.len; s += .5) { const [x, z] = m.point(s); expect(g.at(x, z)).toBeLessThan(2); }
    expect(m.len).toBeGreaterThan(125); expect(m.len).toBeLessThan(190); expect(way[0]).toEqual([-60, 0]); expect(way.at(-1)).toEqual([60, 0]);
  });
  it("prefers a road that is a little longer to open ground", () => {
    const g = makeGrid(); for (const b of [box(-52, -3, 6, 32), box(-52, 23, 104, 6), box(46, -3, 6, 32)]) g.poly(b, 1); const m = measure(g.route(-49, 0, 49, 0)!);
    expect(g.at(...(m.point(m.len / 2) as [number, number]))).toBe(1);
  });
  it("says so when there is no way, and stands beside a wall when asked to stand in it", () => {
    const g = makeGrid(); for (const b of [box(-30, -30, 60, 4), box(-30, 26, 60, 4), box(-30, -30, 4, 60), box(26, -30, 4, 60)]) g.poly(b, 3);
    expect(g.route(0, 0, 100, 0)).toBeNull(); const [x, z] = g.spot(28, 0)!; expect(g.free(x, z)).toBe(true); expect(Math.hypot(x - 28, z)).toBeLessThan(8);
    expect(g.at(AREA.x0 - 1, 0)).toBe(2);
  });
  it("knows how far along the way someone is", () => { const m = measure([[0, 0], [10, 0], [10, 10]]); expect(m.len).toBe(20); expect(m.point(15)).toEqual([10, 5]); expect(m.along(11, 5)).toEqual({ s: 15, off: 1 }); });
});
