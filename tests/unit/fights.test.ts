import { describe, expect, it } from "vitest";
import { ranking, resume, score } from "@/lib/vote/fights";
import { orderFor } from "@/lib/vote/token";
import { resultsCsv } from "@/lib/vote/csv";

const order = ["a", "b", "c", "d"];
describe("one against one", () => {
  it("keeps the winner on its side and sends the next one in", () => {
    expect(score({ order, outs: [] }).sides).toEqual(["a", "b"]);
    const two = score({ order, outs: ["a"] }); expect(two.sides).toEqual(["c", "b"]); expect(two.champion).toBeNull(); expect(two.points.get("b")).toBe(1);
  });
  it("gives the last one standing a point for every other design", () => {
    const f = { order, outs: ["a", "b", "c"] }, s = score(f); expect(s.champion).toBe("d"); expect([...s.points.values()]).toEqual([0, 1, 1, 3]); expect(ranking(f)).toEqual(["d", "b", "c", "a"]);
    expect([...score({ order, outs: ["b", "c", "d"] }).points.values()]).toEqual([3, 0, 0, 0]);
  });
  it("takes up unfinished fights, and nothing that no longer fits", () => {
    expect(resume({ order, outs: ["b"] }, order)).toEqual({ order, outs: ["b"] });
    for (const x of [null, {}, { order, outs: ["c"] }, { order, outs: ["b", "b"] }, { order, outs: [1] }, { order: ["b", "a", "c", "d"], outs: [] }, { order, outs: ["b", "c", "d", "a"] }]) expect(resume(x, order), JSON.stringify(x)).toBeNull();
  });
  it("gives each voter a fixed order of their own, fair to every design", () => {
    expect(orderFor("s", "v1", "tshirt", order)).toEqual(orderFor("s", "v1", "tshirt", [...order].reverse())); const first: Record<string, number> = {};
    for (let i = 0; i < 4000; i++) { const o = orderFor("s", `v${i}`, "tshirt", order); expect(new Set(o).size).toBe(4); first[o[0]!] = (first[o[0]!] ?? 0) + 1; }
    for (const n of Object.values(first)) expect(Math.abs(n - 1000)).toBeLessThan(150);
  });
  it("puts how many voters kept a design to the end in the download, before its points", () => {
    const row = { design_id: "a", number: 7, firsts: 2, seconds: 0, thirds: 0, points: 9, title: "T", reg_no: null }, csv = resultsCsv("R", [row], { voters: 2, staff: 0 }, new Date(0), true);
    expect(csv).toContain("Votes,Points\r\n1,7,T,,2,9\r\n"); expect(csv).not.toContain("2nd choice");
  });
});
