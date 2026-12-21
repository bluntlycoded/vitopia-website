/**
 * "VITopia 27" as ordinary rounded bold letters, and what each one is made of. The drawing (Title.tsx) and the 3D version (Title3D.tsx) both read this.
 * Units: a capital is 1.7 tall and y goes up from the baseline.
 */
export const BOX = { word: { w: 7.42, x: -0.06 }, year: { w: 2.68, x: -0.06 }, top: 1.86, bottom: -0.66 } as const;
export type P = readonly [number, number];
export const KINDS = ["bat", "ball", "lamp", "drum", "foot", "flute", "plume", "mic", "disco", "basket", "stick", "flower"] as const;
export type Kind = (typeof KINDS)[number];
/** One object: where its middle sits, how far it is turned (anticlockwise, radians) and its size. */
export interface Put { k: Kind; x: number; y: number; r?: number; s?: number }
export interface Glyph { name: string; x: number; w: number; fill: string; lines: P[][]; put: Put[] }
/** Thickness of every stroke. */
export const W = 0.4;
const H = 1.7, h = W / 2, R = 0.6 - h, deg = Math.PI / 180;
const arc = (cx: number, cy: number, r: number, from: number, to: number, n = 40): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = (from + ((to - from) * i) / n) * deg; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const ring = arc(0.6, 0.6, R, 0, 360, 56);
const round = (k: Kind, angles: number[], s?: number): Put[] => angles.map((a) => ({ k, x: 0.6 + Math.cos(a * deg) * R, y: 0.6 + Math.sin(a * deg) * R, r: a * deg - Math.PI / 2, s }));
const steps = (n: number, from: number, to: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));
const lean = Math.atan2(0.44, H - W);
/** The 2 is a running track. */
export const TRACK: P[] = [...arc(0.6, 1.1, R, 168, -42, 34), [0.24, 0.24]];
const SEVEN: P = [0.42, h], CORNER: P = [1, H - h];

export const WORD: Glyph[] = [
  { name: "bat", x: 0, w: 1.28, fill: "#1f49c9", lines: [[[h, H - h], [0.64, h], [1.08, H - h]]], put: [{ k: "bat", x: 0.4, y: 0.91, r: lean, s: 0.98 }, { k: "bat", x: 0.88, y: 0.91, r: -lean, s: 0.98 }, { k: "ball", x: 0.64, y: 0.21 }, { k: "ball", x: 0.205, y: 1.5, s: 0.82 }, { k: "ball", x: 1.075, y: 1.5, s: 0.82 }] },
  { name: "lamp", x: 1.36, w: 0.4, fill: "#7a1246", lines: [[[h, h], [h, H - h]]], put: steps(4, 0.22, 1.42).map((y) => ({ k: "lamp", x: h, y })) },
  { name: "drum", x: 1.86, w: 1.24, fill: "#0d7a70", lines: [[[h, H - h], [1.24 - h, H - h]], [[0.62, h], [0.62, H - h]]], put: [...[0.215, 0.62, 1.025].map((x) => ({ k: "drum" as const, x, y: H - h })), ...[1.1, 0.67, 0.24].map((y) => ({ k: "drum" as const, x: 0.62, y, r: Math.PI / 2 }))] },
  { name: "foot", x: 2.96, w: 1.2, fill: "#15803f", lines: [ring], put: round("foot", steps(8, 90, 405), 0.94) },
  { name: "plume", x: 4.26, w: 1.2, fill: "#4a1f9e", lines: [[[h, -0.42], [h, 1.0]], ring], put: [{ k: "flute", x: 0.12, y: 0.29 }, { k: "flute", x: 0.285, y: 0.29 }, ...round("plume", [112, 67, 22, -22, -67, -112], 0.94)] },
  { name: "mic", x: 5.56, w: 0.4, fill: "#c2186b", lines: [[[h, h], [h, 1.0]]], put: [{ k: "mic", x: h, y: 0.6 }, { k: "disco", x: h, y: 1.5 }] },
  { name: "basket", x: 6.06, w: 1.2, fill: "#1b2f9b", lines: [ring, [[1.0, h], [1.0, 1.0]]], put: [...round("basket", [68, 113, 158, 202, 247, 292], 0.94), { k: "stick", x: 0.915, y: 0.6 }, { k: "stick", x: 1.085, y: 0.6 }] },
];
export const YEAR: Glyph[] = [
  { name: "track", x: 0, w: 1.24, fill: "#d4532f", lines: [TRACK, [[h, h], [1.24 - h, h]]], put: [] },
  { name: "garland", x: 1.34, w: 1.2, fill: "#157a3c", lines: [[[h, H - h], CORNER, SEVEN]], put: [...steps(3, 0.2, 0.68).map((x, i) => ({ k: "flower" as const, x, y: H - h, r: i })), ...steps(5, 0, 1).map((t, i) => ({ k: "flower" as const, x: CORNER[0] + (SEVEN[0] - CORNER[0]) * t, y: CORNER[1] + (SEVEN[1] - CORNER[1]) * t, r: i }))] },
];
