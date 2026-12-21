/**
 * "VITopia 27" as plain rounded bold letters. Each letter is a few strokes of one thickness.
 * Units: a capital is 1.7 tall and y goes up from the baseline.
 */
export const BOX = { word: { w: 7.42, x: -0.06 }, year: { w: 2.68, x: -0.06 }, top: 1.86, bottom: -0.66 } as const;
export type P = readonly [number, number];
export interface Glyph { name: string; x: number; lines: P[][] }
/** Thickness of every stroke. */
export const W = 0.4;
const H = 1.7, h = W / 2, R = 0.6 - h, deg = Math.PI / 180;
const arc = (cx: number, cy: number, from: number, to: number, n = 40): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = (from + ((to - from) * i) / n) * deg; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; });
const ring = arc(0.6, 0.6, 0, 360, 56);

export const WORD: Glyph[] = [
  { name: "v", x: 0, lines: [[[h, H - h], [0.64, h], [1.08, H - h]]] },
  { name: "i", x: 1.36, lines: [[[h, h], [h, H - h]]] },
  { name: "t", x: 1.86, lines: [[[h, H - h], [1.24 - h, H - h]], [[0.62, h], [0.62, H - h]]] },
  { name: "o", x: 2.96, lines: [ring] },
  { name: "p", x: 4.26, lines: [[[h, -0.42], [h, 1.0]], ring] },
  { name: "i2", x: 5.56, lines: [[[h, h], [h, 1.0]], [[h, 1.5], [h, 1.501]]] },
  { name: "a", x: 6.06, lines: [ring, [[1.0, h], [1.0, 1.0]]] },
];
export const YEAR: Glyph[] = [
  { name: "two", x: 0, lines: [[...arc(0.6, 1.1, 168, -42, 34), [0.24, 0.24]], [[h, h], [1.24 - h, h]]] },
  { name: "seven", x: 1.34, lines: [[[h, H - h], [1, H - h], [0.42, h]]] },
];
