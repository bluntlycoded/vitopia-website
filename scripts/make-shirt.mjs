// Makes public/vote/shirt.bin, the T-shirt used by the vote page. Run: node scripts/make-shirt.mjs
// The shirt is described as a distance field (tubes for the body and sleeves, melted together, with folds); garment.mjs turns that into a mesh.
import { clamp, crease, make, mix, smax, smin, step } from "./garment.mjs";
const { sin, cos, abs, max, min, hypot } = Math;
const S = { at: [0.385, 0.555], dir: [0.7, -0.714], len: 0.56 }; // right sleeve, hanging at a natural angle; the left one mirrors it
const along = (x, y) => (x - S.at[0]) * S.dir[0] + (y - S.at[1]) * S.dir[1], across = (x, y) => (x - S.at[0]) * -S.dir[1] + (y - S.at[1]) * S.dir[0];
// Creases: x, y, x, y, width, height
const FRONT = [
  [0.5, 0.33, 0.2, 0.1, 0.035, 0.017], [0.5, 0.26, 0.26, -0.06, 0.035, 0.015], [0.52, 0.18, 0.4, -0.18, 0.032, 0.013], [-0.5, 0.34, -0.17, 0.16, 0.036, 0.016], [-0.51, 0.25, -0.27, -0.03, 0.034, 0.016], [-0.52, 0.15, -0.37, -0.24, 0.032, 0.012],
  [0.27, 0.8, 0.44, 0.42, 0.045, 0.011], [-0.27, 0.8, -0.45, 0.44, 0.045, 0.012], [0.54, -0.28, 0.18, -0.4, 0.045, 0.013], [0.54, -0.42, 0.26, -0.5, 0.04, 0.012], [-0.54, -0.32, -0.12, -0.46, 0.048, 0.014], [-0.54, -0.5, -0.27, -0.55, 0.04, 0.011],
  [0.13, -0.42, 0.2, -1.05, 0.06, 0.013], [0.36, -0.5, 0.34, -1.05, 0.055, 0.015], [-0.08, -0.5, -0.11, -1.05, 0.065, 0.012], [-0.33, -0.55, -0.29, -1.05, 0.055, 0.015], [0.06, 0.3, -0.12, -0.3, 0.08, 0.006]];
const BACK = [
  [0.5, 0.36, 0.14, 0.3, 0.04, 0.014], [0.5, 0.26, 0.22, 0.06, 0.036, 0.014], [-0.5, 0.36, -0.16, 0.27, 0.04, 0.015], [-0.51, 0.24, -0.25, -0.02, 0.036, 0.014], [0.52, -0.35, 0.06, -0.44, 0.05, 0.016], [-0.52, -0.3, -0.1, -0.42, 0.05, 0.015], [0.4, -0.5, -0.05, -0.56, 0.045, 0.012],
  [0.22, -0.5, 0.25, -1.05, 0.06, 0.015], [-0.03, -0.55, -0.05, -1.05, 0.065, 0.012], [-0.29, -0.5, -0.32, -1.05, 0.06, 0.015], [0.24, 0.8, 0.42, 0.45, 0.05, 0.01], [-0.24, 0.8, -0.42, 0.45, 0.05, 0.01]];
const SLEEVE = [[0.12, -0.19, 0.4, 0.05, 0.034, 0.014], [0.2, -0.19, 0.52, -0.02, 0.032, 0.013], [0.33, -0.17, 0.6, -0.08, 0.03, 0.01], [0.06, 0.12, 0.44, 0.15, 0.04, 0.009]]; // along and across the sleeve
function folds(x, y, z) {
  const ax = abs(x), t = along(ax, y), q = across(ax, y), arm = step(0.02, 0.12, t) * step(-0.28, -0.22, q), k = step(0.02, 0.1, abs(z)); let d = 0;
  if (arm < 1) for (const c of z > 0 ? FRONT : BACK) d += crease(x, y, c) * (1 - arm) * k;
  if (arm > 0) for (const c of SLEEVE) d += crease(t + (x > 0 ? 0 : 0.035), z > 0 ? q : q + 0.05, c) * arm;
  d += 0.0035 * sin(x * 7 + 2.1 * sin(y * 3.1 + x)) * sin(y * 5.3 + 1.7 * sin(x * 4.3) + (z > 0 ? 0 : 2)); // cloth is never perfectly flat
  d += 0.011 * step(-0.55, -1, y) * sin(x * 11 + (z > 0 ? 0.6 : 2.4) + sin(x * 5)); // the hem waves a little
  return -d;
}
function field(x, y, z) {
  const ax = abs(x), front = step(-0.05, 0.1, z), w = 0.535 + 0.05 * step(-0.25, 0.32, y) + 0.012 * step(-0.6, -1, y) - 0.012 * Math.exp(-(((y + 0.22) / 0.22) ** 2));
  const depth = 0.215 + 0.03 * step(-0.3, 0.3, y) + front * 0.03 * Math.exp(-(((y - 0.3) / 0.35) ** 2)) - (1 - front) * 0.02 * Math.exp(-(((y + 0.2) / 0.3) ** 2)) - 0.03 * step(0.45, 0.85, y);
  const p = 2.35, r = ((ax / w) ** p + (abs(z) / depth) ** p) ** (1 / p), body = (r - 1) * depth * (1 + 0.9 * (ax / (ax + abs(z) + 1e-6)) ** 2);
  const shoulder = (ax - 0.22) * 0.37 + (y - 0.845 + 0.04 * step(0.08, 0.26, abs(z))) * 0.929 + 0.25 * max(0, ax - 0.42) ** 2; // slopes from the neck and rounds over the shoulder
  const torso = smax(body, shoulder, 0.17), t = along(ax, y), q = across(ax, y) + 0.015 * step(0.1, 0.5, t), rq = mix(0.2, 0.188, clamp(t / S.len)), rz = mix(0.178, 0.142, clamp(t / S.len));
  const sleeve = smax((hypot(q / rq, z / rz) - 1) * min(rq, rz), -t - 0.1, 0.1);
  return smin(torso, sleeve, 0.06) + folds(x, y, z);
}
const neck = ([x, y, z]) => 1 - hypot(x / 0.232, (y - 0.94) / mix(0.115, 0.265, step(-0.1, 0.13, z)), (z - 0.02) / 1.1);
const hem = (p) => -1 - p[1] + 0.016 * cos(p[0] * 4), cuffs = (p) => min(along(abs(p[0]), p[1]) - S.len, across(abs(p[0]), p[1]) + 0.265);
make({ name: "shirt", field, cuts: [[hem, "turned"], [cuffs, "turned"], [neck, "collar"]], lo: [-1.05, -1.12, -0.4], N: [73, 74, 28] });
