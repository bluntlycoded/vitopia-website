import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { CONVENORS, convenorPhoto, CO_PATRONS } from "@/content/patrons";

it("finds the photograph of the convenor and the co-convenors by the name in the dashboard", () => {
  expect(CONVENORS.map((c) => c.role.split(",")[0])).toEqual(["Convenor", ...Array(5).fill("Co-convenor")]);
  expect(convenorPhoto("Dr. Sambhudutta Nanda")).toBe("/art/team/sambhudutta-nanda.webp");
  expect(convenorPhoto("Dr Vasili B.V. Nagarjuna")).toBe("/art/team/vasili-b-v-nagarjuna.webp");
  expect(convenorPhoto("Dr. Someone Else")).toBeUndefined();
});
it("has every photograph of the team page in the website", () => { for (const c of [...CONVENORS, ...CO_PATRONS]) expect(existsSync(`public${c.photo}`), c.photo).toBe(true); });
