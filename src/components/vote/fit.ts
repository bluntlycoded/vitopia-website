import type { Kind } from "@/lib/vote/kinds";

/** Bends a model to the T-shirt or hoodie in a designer's own picture, so that the model, seen straight from the front or the back, has exactly that outline. */
export type Fit = "print" | "full" | "body" | "whole";
/** One side of such a design, in thousandths of the model's units. at: the picture's place (left, bottom, width, height). o: the outline of the shirt in it, clockwise from the middle of the top, then the edge that is seen inside it: five points along the front of a collar, or twelve around the opening of a hood. c: the cloth's colour. */
export interface Side { at: number[]; o: number[]; c: string }
export interface Shape { f: Side; b: Side }
/** How many outline points come before the collar's or the hood's, how far away the camera stands, and half of what it sees at the shirt. */
export const ROUND: Record<Kind, number> = { tshirt: 68, hoodie: 90 }, FAR = 6.5, SEES = 1.2047;
/** The bend is worked out on a grid over this part of the picture: left, bottom, width, height. */
export const GRID = 48, FIELD = [-0.96, -1.06, 1.92, 2.04] as const;

/** The same points on the models themselves. */
const MODEL: Record<Kind, Record<"f" | "b", number[]>> = { tshirt: {
  f: [1,865,75,874,136,898,167,900,182,898,203,885,221,863,262,842,354,798,449,761,537,710,598,637,657,562,719,489,782,418,844,344,903,270,844,202,780,137,715,74,644,18,613,39,577,51,549,-1,530,-119,525,-291,532,-476,535,-661,549,-834,553,-1017,522,-1027,417,-1032,279,-1027,140,-1025,1,-1025,-137,-1025,-275,-1030,-413,-1032,-518,-1027,-549,-1017,-550,-835,-542,-662,-536,-478,-527,-295,-530,-123,-552,-5,-577,51,-611,37,-639,14,-711,71,-778,135,-843,200,-902,270,-840,344,-778,419,-715,493,-652,566,-591,642,-527,715,-440,761,-347,797,-260,844,-222,868,-202,888,-182,901,-167,901,-136,896,-73,874,-146,869,-82,795,0,773,82,801,146,867],
  b: [1,913,58,913,107,918,130,918,142,917,164,905,188,887,227,857,321,811,419,771,515,729,584,656,644,575,706,497,770,420,834,343,902,270,843,200,778,135,711,71,639,14,612,37,580,51,554,-5,531,-122,523,-294,530,-478,537,-662,551,-834,553,-1016,522,-1026,417,-1030,278,-1027,140,-1025,1,-1025,-137,-1023,-275,-1030,-413,-1032,-518,-1027,-549,-1017,-546,-835,-535,-662,-535,-477,-525,-293,-530,-119,-550,-2,-577,51,-613,39,-644,18,-715,75,-782,138,-846,203,-904,273,-837,344,-776,420,-710,492,-647,568,-587,645,-520,717,-424,763,-329,810,-233,857,-192,885,-170,905,-149,919,-137,920,-111,920,-59,914],
}, hoodie: {
  f: [4,923,112,918,199,882,261,856,341,762,396,653,392,583,394,549,441,532,518,499,571,413,616,322,663,232,716,125,752,-5,791,-153,830,-300,855,-450,880,-599,899,-750,859,-867,867,-967,851,-976,780,-988,707,-990,689,-986,679,-932,646,-862,606,-768,598,-657,574,-549,549,-441,524,-369,506,-342,488,-371,489,-448,488,-561,487,-673,504,-784,462,-878,454,-959,446,-1013,421,-1021,314,-1027,156,-1027,-1,-1025,-158,-1026,-314,-1027,-421,-1022,-446,-1013,-451,-957,-467,-876,-507,-776,-492,-662,-492,-546,-489,-431,-489,-351,-501,-319,-521,-348,-543,-423,-567,-535,-591,-647,-604,-761,-641,-860,-677,-933,-689,-987,-708,-991,-783,-989,-858,-975,-874,-965,-864,-865,-901,-746,-885,-594,-858,-445,-830,-295,-791,-148,-753,-1,-714,129,-662,236,-615,326,-567,416,-511,500,-431,525,-388,549,-390,582,-397,649,-348,756,-270,846,-204,876,-112,916,0,888,99,876,196,846,276,784,205,691,113,619,0,586,-112,621,-210,686,-275,784,-193,844,-96,872],
  b: [1,958,121,951,214,901,284,877,356,768,404,650,392,576,400,542,446,527,521,493,573,408,618,318,664,229,715,124,751,-4,787,-150,824,-295,851,-443,877,-591,893,-740,855,-857,864,-956,848,-965,775,-979,700,-982,682,-977,671,-923,635,-852,597,-754,586,-642,561,-531,538,-421,517,-346,499,-316,489,-350,485,-429,489,-544,492,-660,506,-774,468,-875,451,-956,444,-1011,419,-1020,313,-1027,157,-1025,1,-1025,-155,-1025,-310,-1027,-416,-1020,-442,-1012,-451,-960,-459,-878,-504,-785,-489,-674,-489,-563,-492,-451,-492,-374,-509,-344,-525,-371,-547,-443,-570,-549,-593,-655,-601,-763,-641,-854,-673,-924,-683,-976,-700,-981,-773,-980,-844,-966,-860,-958,-851,-858,-891,-742,-873,-592,-847,-443,-823,-294,-786,-147,-746,-1,-716,129,-660,233,-617,323,-571,413,-518,498,-441,530,-395,546,-392,584,-399,660,-350,783,-270,891,-203,914,-114,954],
} };
const pull = (d: number) => (d > 1e-12 ? d * Math.log(d) : 0); // a thin plate: the smoothest surface through a set of points
interface Press { n: number; p: number[]; inverse: Float64Array; reach: Float32Array }
const made: Partial<Record<`${Kind} ${"f" | "b"}`, Press>> = {};
/** The slow part. It is the same for every T-shirt and for every hoodie, so it is done once for each front and back. */
function press(kind: Kind, side: "f" | "b"): Press {
  const p = MODEL[kind][side].map((v) => v / 1000), n = p.length / 2, m = n + 3, w = 2 * m, a = new Float64Array(m * w);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) a[i * w + j] = pull((p[2 * i]! - p[2 * j]!) ** 2 + (p[2 * i + 1]! - p[2 * j + 1]!) ** 2);
    [1, p[2 * i]!, p[2 * i + 1]!].forEach((v, q) => { a[i * w + n + q] = v; a[(n + q) * w + i] = v; });
  }
  for (let i = 0; i < m; i++) a[i * w + m + i] = 1;
  for (let c = 0; c < m; c++) {
    let top = c; for (let r = c + 1; r < m; r++) if (Math.abs(a[r * w + c]!) > Math.abs(a[top * w + c]!)) top = r;
    if (top !== c) for (let k = 0; k < w; k++) { const t = a[c * w + k]!; a[c * w + k] = a[top * w + k]!; a[top * w + k] = t; }
    const d = a[c * w + c]!; for (let k = c; k < w; k++) a[c * w + k]! /= d;
    for (let r = 0; r < m; r++) { const f = a[r * w + c]!; if (r !== c && f) for (let k = c; k < w; k++) a[r * w + k]! -= f * a[c * w + k]!; }
  }
  const inverse = new Float64Array(m * n), reach = new Float32Array(GRID * GRID * n);
  for (let r = 0; r < m; r++) for (let k = 0; k < n; k++) inverse[r * n + k] = a[r * w + m + k]!;
  for (let y = 0, i = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) { const X = FIELD[0] + (FIELD[2] * x) / (GRID - 1), Y = FIELD[1] + (FIELD[3] * y) / (GRID - 1); for (let k = 0; k < n; k++) reach[i++] = pull((X - p[2 * k]!) ** 2 + (Y - p[2 * k + 1]!) ** 2); }
  return { n, p, inverse, reach };
}
/** Four numbers for each place on the grid: how far the front moves there (across, up), then the back. */
export function bend(shape: Shape, kind: Kind): Float32Array {
  const out = new Float32Array(GRID * GRID * 4);
  (["f", "b"] as const).forEach((side, q) => {
    const { n, p, inverse, reach } = (made[`${kind} ${side}`] ??= press(kind, side)), o = shape[side].o;
    for (let axis = 0; axis < 2; axis++) {
      const by = new Float64Array(n + 3); for (let r = 0; r < n + 3; r++) { let s = 0; for (let k = 0; k < n; k++) s += inverse[r * n + k]! * (o[2 * k + axis]! / 1000 - p[2 * k + axis]!); by[r] = s; }
      for (let y = 0, i = 0; y < GRID; y++) for (let x = 0; x < GRID; x++, i++) { let s = by[n]! + by[n + 1]! * (FIELD[0] + (FIELD[2] * x) / (GRID - 1)) + by[n + 2]! * (FIELD[1] + (FIELD[3] * y) / (GRID - 1)); for (let k = 0, at = i * n; k < n; k++) s += by[k]! * reach[at + k]!; out[i * 4 + q * 2 + axis] = s; }
    }
  });
  return out;
}
