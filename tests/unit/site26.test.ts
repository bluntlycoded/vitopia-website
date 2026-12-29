import { existsSync, readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import pictures from "@/content/site2026.json";
test("every picture from the VITopia '26 website is there, is described, and belongs to an event we have", () => {
  const seed = ["seed.sql", "migrations/20261229210000_sports_2027.sql"].map((f) => readFileSync(`supabase/${f}`, "utf8")).join("\n").toLowerCase(), files = readdirSync("public/art/site26");
  expect(files.sort()).toEqual(pictures.map((p) => `${p.f}.webp`).sort());
  for (const p of pictures) { expect(existsSync(`public/art/site26/${p.f}.webp`), p.f).toBe(true); expect(p.alt.length, p.f).toBeGreaterThan(10); for (const name of p.of) expect(seed, name).toContain(name); }
});
