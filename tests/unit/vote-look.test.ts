import { expect, test } from "vitest";
import { lightLook } from "@/lib/vote/kinds";
const old = { duel: false, open: false, announced: false };
test("the AWS copy shows the light design before its data is loaded, and never changes how an old round is voted on", () => {
  expect(lightLook(old, true)).toBe(true);
  expect(lightLook({ ...old, open: true }, true)).toBe(false);
  expect(lightLook({ ...old, announced: true }, true)).toBe(false);
});
test("everywhere else the round itself decides", () => {
  expect(lightLook(old, false)).toBe(false);
  for (const open of [true, false]) for (const aws of [true, false]) expect(lightLook({ ...old, duel: true, open }, aws)).toBe(true);
});
