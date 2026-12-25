// Makes public/vote/hoodie.bin, the hoodie used by the vote page. Run: node scripts/make-hoodie.mjs
// Like the T-shirt, it is a distance field: a body with a ribbed band, long sleeves that hang beside it with ribbed cuffs, and a hood that stands open.
import { clamp, crease, make, mix, smax, smin, step } from "./garment.mjs";
const { sin, cos, abs, max, min, hypot } = Math;
const ARM = [[0.4, 0.37], [0.565, 0.06], [0.668, -0.3], [0.735, -0.62], [0.78, -1.02]], LONG = [0]; // the middle of the right sleeve, from the shoulder to the cuff; the left one mirrors it
for (let i = 1; i < ARM.length; i++) LONG.push(LONG[i - 1] + hypot(ARM[i][0] - ARM[i - 1][0], ARM[i][1] - ARM[i - 1][1]));
const END = LONG.at(-1) - 0.055; // where the cuff stops
/** How far along the sleeve a point is, and how far to the outside of its middle */
function arm(x, y) {
  let best = 9, t = 0, q = 0;
  for (let i = 0; i < ARM.length - 1; i++) { const [ax, ay] = ARM[i], dx = ARM[i + 1][0] - ax, dy = ARM[i + 1][1] - ay, l = hypot(dx, dy), u = ((x - ax) * dx + (y - ay) * dy) / l, c = clamp(u, i ? 0 : -1, i < ARM.length - 2 ? l : 9), d = hypot(x - ax - (dx * c) / l, y - ay - (dy * c) / l); if (d < best) { best = d; t = LONG[i] + c; q = ((x - ax) * -dy + (y - ay) * dx) / l; } }
  return [t, Math.sign(q) * best];
}
// Creases: x, y, x, y, width, height
const FRONT = [
  [0.44, 0.24, 0.2, 0.08, 0.036, 0.013], [0.45, 0.14, 0.26, -0.06, 0.036, 0.012], [-0.44, 0.25, -0.18, 0.12, 0.036, 0.013], [-0.45, 0.12, -0.28, -0.08, 0.036, 0.013],
  [0.47, -0.5, 0.2, -0.6, 0.045, 0.009], [-0.47, -0.46, -0.16, -0.58, 0.045, 0.01], [0.41, -0.58, 0.42, -0.86, 0.04, 0.008], [0.25, -0.68, 0.25, -0.86, 0.036, 0.006], [0.05, -0.62, 0.05, -0.86, 0.04, 0.006], [-0.15, -0.7, -0.14, -0.86, 0.036, 0.006], [-0.34, -0.6, -0.33, -0.86, 0.04, 0.008]];
const BACK = [
  [0.43, 0.26, 0.12, 0.2, 0.04, 0.012], [0.44, 0.12, 0.2, -0.04, 0.038, 0.012], [-0.43, 0.26, -0.13, 0.18, 0.04, 0.012], [-0.44, 0.1, -0.22, -0.08, 0.038, 0.012], [0.46, -0.42, 0.04, -0.54, 0.05, 0.013], [-0.46, -0.38, -0.08, -0.5, 0.05, 0.012],
  [0.37, -0.6, 0.38, -0.86, 0.04, 0.008], [0.18, -0.68, 0.17, -0.86, 0.036, 0.006], [-0.04, -0.63, -0.03, -0.86, 0.04, 0.007], [-0.22, -0.7, -0.23, -0.86, 0.036, 0.006], [-0.4, -0.6, -0.41, -0.86, 0.04, 0.008]];
const SLEEVE = [[0.18, -0.15, 0.4, 0.08, 0.036, 0.009], [0.34, -0.15, 0.56, 0.06, 0.034, 0.008], [0.52, 0.14, 0.7, -0.08, 0.036, 0.009], [0.7, 0.14, 0.88, -0.06, 0.034, 0.009], [0.84, -0.13, 1, 0.08, 0.032, 0.008], [1, 0.13, 1.12, -0.08, 0.03, 0.008]]; // along and across the sleeve
const HOOD = [[0.24, 0.9, 0.3, 0.62, 0.035, 0.01], [-0.25, 0.88, -0.29, 0.6, 0.035, 0.01], [0.12, 0.9, 0.2, 0.56, 0.05, 0.008], [-0.1, 0.9, -0.16, 0.55, 0.05, 0.008]];
const isArm = (ax, y, t) => step(0.05, 0.2, t) * step(-0.02, 0.05, ax - mix(0.44, 0.53, clamp((0.2 - y) / 0.5)));
function folds(x, y, z) {
  const ax = abs(x), [t, q] = arm(ax, y), on = isArm(ax, y, t), k = step(0.02, 0.1, abs(z)), plain = 1 - step(-0.84, -0.88, y); let d = 0; // the ribbed band and cuffs stay smooth
  if (on < 1 && y < 0.5) for (const c of z > 0 ? FRONT : BACK) d += crease(x, y, c) * (1 - on) * k * plain;
  if (on > 0) for (const c of SLEEVE) d += crease(t + (x > 0 ? 0 : 0.03), z > 0 ? q : -q, c) * on * step(END - 0.12, END - 0.17, t);
  if (y > 0.5) for (const c of HOOD) d += crease(x, y, c) * k;
  return -d - 0.0035 * sin(x * 7 + 2.1 * sin(y * 3.1 + x)) * sin(y * 5.3 + 1.7 * sin(x * 4.3) + (z > 0 ? 0 : 2)); // cloth is never perfectly flat
}
function field(x, y, z) {
  const ax = abs(x), front = step(-0.05, 0.1, z), band = step(-0.85, -0.885, y), full = Math.exp(-(((y + 0.79) / 0.07) ** 2)); // the body is fullest just above its band
  const w = mix(0.488 + 0.02 * step(-0.2, 0.25, y) + 0.018 * full, 0.452, band), depth = mix(0.225 + 0.02 * step(-0.3, 0.25, y) + front * 0.02 * Math.exp(-(((y - 0.1) / 0.5) ** 2)) + 0.014 * full, 0.2, band);
  const p = 2.5, r = ((ax / w) ** p + (abs(z) / depth) ** p) ** (1 / p), body = (r - 1) * depth * (1 + 0.9 * (ax / (ax + abs(z) + 1e-6)) ** 2);
  const torso = smax(body, (ax - 0.2) * 0.31 + (y - 0.6 + 0.05 * step(0.08, 0.26, abs(z))) * 0.95 + 0.3 * max(0, ax - 0.4) ** 2, 0.15);
  const [t, q] = arm(ax, y), cuff = step(END - 0.095, END - 0.15, t), puff = Math.exp(-(((t - END + 0.17) / 0.06) ** 2)), rq = mix(0.094, mix(0.172, 0.138, clamp(t / END)) + 0.008 * puff, cuff), rz = mix(0.084, mix(0.178, 0.132, clamp(t / END)) + 0.008 * puff, cuff);
  const sleeve = smax((hypot(q / rq, (z - 0.03 * step(0.3, 1, t)) / rz) - 1) * min(rq, rz), -t - 0.12, 0.12);
  const up = y - 0.66, rx = mix(0.4, 0.31, step(-0.02, 0.27, up)), cz = -0.05 - 0.07 * step(-0.1, 0.27, up), g = 2.4; // the hood: wide where it rests on the shoulders, narrower and a little further back at the top
  const hood = (((ax / rx) ** g + (abs(up) / 0.275) ** g + (abs(z - cz) / (z > cz ? 0.285 : 0.27)) ** g) ** (1 / g) - 1) * 0.26;
  return smin(smin(torso, sleeve, 0.045), hood, 0.03) + folds(x, y, z);
}
const hem = (p) => -1 - p[1] + 0.012 * cos(p[0] * 4), cuffs = (p) => min(arm(abs(p[0]), p[1])[0] - END, abs(p[0]) - 0.6);
/** The opening of the hood: a wide arch above, closing to a point below the chin */
const face = ([x, y, z]) => { const v = y - 0.77, p = v > 0 ? 2.5 : 1.5; return min((1 - ((abs(x) / 0.3) ** p + (abs(v) / (v > 0 ? 0.135 : 0.23)) ** p) ** (1 / p)) * 0.2, (z + 0.03) * 2); };
make({ name: "hoodie", field, cuts: [[cuffs, "turned"], [hem, "turned"], [face, "rim"]], lo: [-1.05, -1.14, -0.42], N: [73, 75, 29], inside: ([, y]) => step(0.32, 0.42, y) });
