import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, test } from "vitest";
// @ts-expect-error plain JavaScript of the vendored home page
import { crowdModels, fillCrowd } from "../../vendor/vitopia-home/src/crowd.js";
// @ts-expect-error plain JavaScript of the vendored home page
import { makeBody } from "../../vendor/vitopia-home/src/body.js";

// laptops and phones get different motion files; the visitor must walk alike on both
describe.each(["", "m/"])("the visitor of the campus walk, people/%s", (dir) => {
  test("walks at a human pace with the soles on the ground", async () => {
    const at = `public/campus3d/people/${dir}`, raw = readFileSync(at + "people.bin"), bin = raw[0] === 31 && raw[1] === 139 ? gunzipSync(raw) : raw, data = crowdModels(JSON.parse(readFileSync(at + "people.json", "utf8")));
    await fillCrowd(data, new Uint8Array(bin).buffer, "", async () => null);
    for (const female of [true, false]) {
      const body = makeBody(data.models.find((m: { female: boolean }) => m.female === female)); let steps = 0, front = -1;
      for (let i = 0; i < 1320; i++) { body.step(1 / 60, { speed: 1.3, t: i / 60 }); if (i < 120) continue; const [l, r] = body.feet(); expect(Math.min(l.y, r.y)).toBeCloseTo(0, 3); const f = l.z > r.z ? 0 : 1; if (f !== front) { front = f; steps++; } }
      expect(steps * 3).toBeGreaterThan(95); expect(steps * 3).toBeLessThan(130);
      for (let i = 0; i < 60; i++) body.step(1 / 60, { ride: 1, t: i / 60 }); const [l, r] = body.feet(); expect(Math.min(l.y, r.y)).toBeCloseTo(0, 3); expect(Math.abs(l.z - r.z)).toBeGreaterThan(.4);
    }
  });
});
