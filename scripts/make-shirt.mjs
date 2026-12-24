// Makes public/vote/shirt.bin, the T-shirt used by the vote page. Run: node scripts/make-shirt.mjs
// The shirt is described as a distance field (tubes for the body and sleeves, melted together, with folds), turned into
// a mesh, then cut open at the neck, cuffs and hem and finished with a ribbed collar and turned edges.
import { writeFileSync } from "node:fs";
const { sin, cos, abs, max, min, hypot, sqrt } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return mix(b, a, h) - k * h * (1 - h); }, smax = (a, b, k) => -smin(-a, -b, k);
const S = { at: [0.385, 0.555], dir: [0.7, -0.714], len: 0.56 }; // right sleeve, hanging at a natural angle; the left one mirrors it
const along = (x, y) => (x - S.at[0]) * S.dir[0] + (y - S.at[1]) * S.dir[1], across = (x, y) => (x - S.at[0]) * -S.dir[1] + (y - S.at[1]) * S.dir[0];
// Creases, as cloth really makes them: a few soft ridges, each with a start, an end and a shallow valley beside it. x, y, x, y, width, height.
const FRONT = [
  [0.5, 0.33, 0.2, 0.1, 0.035, 0.017], [0.5, 0.26, 0.26, -0.06, 0.035, 0.015], [0.52, 0.18, 0.4, -0.18, 0.032, 0.013], [-0.5, 0.34, -0.17, 0.16, 0.036, 0.016], [-0.51, 0.25, -0.27, -0.03, 0.034, 0.016], [-0.52, 0.15, -0.37, -0.24, 0.032, 0.012],
  [0.27, 0.8, 0.44, 0.42, 0.045, 0.011], [-0.27, 0.8, -0.45, 0.44, 0.045, 0.012], [0.54, -0.28, 0.18, -0.4, 0.045, 0.013], [0.54, -0.42, 0.26, -0.5, 0.04, 0.012], [-0.54, -0.32, -0.12, -0.46, 0.048, 0.014], [-0.54, -0.5, -0.27, -0.55, 0.04, 0.011],
  [0.13, -0.42, 0.2, -1.05, 0.06, 0.013], [0.36, -0.5, 0.34, -1.05, 0.055, 0.015], [-0.08, -0.5, -0.11, -1.05, 0.065, 0.012], [-0.33, -0.55, -0.29, -1.05, 0.055, 0.015], [0.06, 0.3, -0.12, -0.3, 0.08, 0.006]];
const BACK = [
  [0.5, 0.36, 0.14, 0.3, 0.04, 0.014], [0.5, 0.26, 0.22, 0.06, 0.036, 0.014], [-0.5, 0.36, -0.16, 0.27, 0.04, 0.015], [-0.51, 0.24, -0.25, -0.02, 0.036, 0.014], [0.52, -0.35, 0.06, -0.44, 0.05, 0.016], [-0.52, -0.3, -0.1, -0.42, 0.05, 0.015], [0.4, -0.5, -0.05, -0.56, 0.045, 0.012],
  [0.22, -0.5, 0.25, -1.05, 0.06, 0.015], [-0.03, -0.55, -0.05, -1.05, 0.065, 0.012], [-0.29, -0.5, -0.32, -1.05, 0.06, 0.015], [0.24, 0.8, 0.42, 0.45, 0.05, 0.01], [-0.24, 0.8, -0.42, 0.45, 0.05, 0.01]];
const SLEEVE = [[0.12, -0.19, 0.4, 0.05, 0.034, 0.014], [0.2, -0.19, 0.52, -0.02, 0.032, 0.013], [0.33, -0.17, 0.6, -0.08, 0.03, 0.01], [0.06, 0.12, 0.44, 0.15, 0.04, 0.009]]; // along and across the sleeve
function crease(x, y, [ax, ay, bx, by, w, h]) {
  const dx = bx - ax, dy = by - ay, t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy); if (t < -0.25 || t > 1.25) return 0;
  const c = clamp(t), side = ((x - ax) * dy - (y - ay) * dx) / hypot(dx, dy) + 0.022 * sin(t * 4.2 + ax * 9), end = Math.max(0, abs(t - 0.5) - 0.5) * hypot(dx, dy), d = side / (w * (0.8 + 0.6 * c));
  return 1.75 * h * (1 - 0.45 * c) * step(-0.25, 0.12, t) * step(1.25, 0.72, t) * (Math.exp(-d * d) - 0.55 * Math.exp(-(((d - 1.5) / 1.2) ** 2))) * Math.exp(-((end / 0.1) ** 2));
}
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
const grad = (x, y, z, e = 0.006) => { const g = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)], l = hypot(...g) || 1; return { n: g.map((v) => v / l), m: l / (2 * e) }; };
const settle = (p) => { for (let i = 0; i < 5; i++) { const g = grad(...p), d = field(...p) / max(g.m, 0.3); p = p.map((v, k) => v - g.n[k] * clamp(d, -0.03, 0.03)); } return p; };
// Negative inside the part that is kept.
const neck = ([x, y, z]) => 1 - hypot(x / 0.232, (y - 0.94) / mix(0.115, 0.265, step(-0.1, 0.13, z)), (z - 0.02) / 1.1);
const CUTS = [(p) => -1 - p[1] + 0.016 * cos(p[0] * 4), (p) => min(along(abs(p[0]), p[1]) - S.len, across(abs(p[0]), p[1]) + 0.265), neck];

/* ---------- surface nets ---------- */
const H = 0.029, lo = [-1.05, -1.12, -0.4], N = [73, 74, 28], id = (i, j, k) => i + N[0] * (j + N[1] * k), val = new Float32Array(N[0] * N[1] * N[2]);
for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) val[id(i, j, k)] = field(lo[0] + i * H, lo[1] + j * H, lo[2] + k * H);
let P = [], T = []; const cell = new Map();
for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) {
  let s = [0, 0, 0], n = 0; const c = (a) => [i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2)];
  for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const A = c(a), B = c(a | b), u = val[id(...A)], v = val[id(...B)]; if (u < 0 !== v < 0) { const t = u / (u - v); s = s.map((q, m) => q + mix(A[m], B[m], t)); n++; } }
  if (n) { cell.set(id(i, j, k), P.length); P.push(settle(s.map((q, m) => lo[m] + (q / n) * H))); }
}
for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) {
  const o = [i, j, k], u = val[id(i, j, k)];
  for (let a = 0; a < 3; a++) { const e = [...o]; e[a]++; const v = val[id(...e)]; if (u < 0 === v < 0) continue;
    const b = (a + 1) % 3, c = (a + 2) % 3, q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([m, n]) => { const g = [...o]; g[b] -= m; g[c] -= n; return cell.get(id(...g)); });
    if (q.includes(undefined)) continue; if (u >= 0) q.reverse(); T.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); }
}
/* ---------- cut it open ---------- */
const edges = [];
for (const cut of CUTS) {
  // points almost on the line slide onto it, so no sliver triangles are left behind
  const near = new Set(); for (const [i, p] of P.entries()) { const c = cut(p); if (abs(c) < 0.03) { const e = 0.004, g = [0, 1, 2].map((a) => { const q = [...p], r = [...p]; q[a] += e; r[a] -= e; return (cut(q) - cut(r)) / (2 * e); }), l = g.reduce((s, v) => s + v * v, 0); if (l && abs(c) / sqrt(l) < H * 0.3) { let q = p.map((v, a) => v - (g[a] * c) / l); for (let r = 0; r < 4; r++) { q = settle(q); const cc = cut(q); q = q.map((v, a) => v - (g[a] * cc) / l); } P[i] = q; near.add(i); } } }
  const c = P.map((p, i) => (near.has(i) ? 0 : cut(p))), made = new Map(), out = [];
  const between = (a, b) => { const key = a < b ? `${a},${b}` : `${b},${a}`; if (!made.has(key)) { let A = P[a], B = P[b], ca = c[a]; for (let r = 0; r < 18; r++) { const M = settle(A.map((v, m) => (v + B[m]) / 2)), cm = cut(M); if (cm < 0 === ca < 0) { A = M; ca = cm; } else B = M; } made.set(key, P.length); P.push(A); c.push(0); } return made.get(key); };
  for (const t of T) { const poly = []; for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; if (c[a] <= 0) poly.push(a); if ((c[a] < 0 && c[b] > 0) || (c[a] > 0 && c[b] < 0)) poly.push(between(a, b)); } if (!poly.some((v) => c[v] < 0)) continue; for (let i = 1; i < poly.length - 1; i++) out.push([poly[0], poly[i], poly[i + 1]]); }
  T = out; const next = new Map(), seen = new Set(); for (const t of T) for (let i = 0; i < 3; i++) seen.add(`${t[i]},${t[(i + 1) % 3]}`);
  for (const e of seen) { const [a, b] = e.split(",").map(Number); if (c[a] === 0 && c[b] === 0 && !seen.has(`${b},${a}`)) next.set(a, b); }
  while (next.size) { const loop = []; let a = next.keys().next().value; while (next.has(a)) { loop.push(a); const b = next.get(a); next.delete(a); a = b; } if (loop.length > 12) edges.push({ loop, collar: cut === neck, cut }); }
}
const used = new Map(), V = [], tri = []; for (const t of T) tri.push(...t.map((v) => { if (!used.has(v)) { used.set(v, V.length); V.push({ p: P[v], n: grad(...P[v], 0.012).n, rib: 0 }); } return used.get(v); }));
/* ---------- collar and turned edges ---------- */
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
for (const { loop, collar } of edges) {
  let pts = loop.map((i) => P[i]); const total = pts.reduce((s, p, i) => s + hypot(...sub(pts[(i + 1) % pts.length], p)), 0), M = collar ? 72 : 56, even = [];
  for (let i = 0, d = 0, k = 0; k < M; ) { const a = pts[i % pts.length], b = pts[(i + 1) % pts.length], l = hypot(...sub(b, a)), want = (k * total) / M; if (d + l >= want) { even.push(a.map((v, m) => mix(v, b[m], l ? (want - d) / l : 0))); k++; } else { d += l; i++; } }
  for (let r = 0; r < (collar ? 6 : 2); r++) pts = (r ? pts : even).map((p, i, a) => p.map((v, m) => v * 0.5 + 0.25 * (a[(i + M - 1) % M][m] + a[(i + 1) % M][m])));
  const profile = collar ? [[-0.014, -0.002], [-0.012, 0.01], [0.004, 0.015], [0.03, 0.017], [0.052, 0.013], [0.062, 0.003], [0.058, -0.008], [0.03, -0.012], [-0.006, -0.012]] : [[-0.05, -0.014], [-0.02, -0.013], [0.002, -0.011], [0.007, -0.004], [0.004, 0.0015], [-0.004, 0.002]];
  const start = V.length, rows = pts.map((p, i) => { const t = unit(sub(pts[(i + 1) % M], pts[(i + M - 1) % M])); let n = grad(...p, 0.02).n; n = unit(sub(n, t.map((v) => v * dot(n, t)))); let b = cross(t, n); if (collar) b = unit([b[0] * 0.75, b[1] * 0.75 + 0.42, b[2] * 0.75]); return { p, n: collar ? unit(sub(n, b.map((v) => v * dot(n, b)))) : n, b }; });
  if (rows.reduce((s, r) => s + r.b[collar ? 1 : 0] * (collar ? 1 : 0), 0) < 0) for (const r of rows) r.b = r.b.map((v) => -v);
  for (const r of rows) for (const [i, [u, w]] of profile.entries()) { const A = profile[max(0, i - 1)], B = profile[min(profile.length - 1, i + 1)], du = B[0] - A[0], dw = B[1] - A[1]; V.push({ p: r.p.map((v, m) => v + r.b[m] * u + r.n[m] * w), n: unit(r.b.map((v, m) => -v * dw + r.n[m] * du)), rib: collar ? 1 : 0.5 }); }
  const L = profile.length; for (let i = 0; i < M; i++) for (let j = 0; j < L - 1; j++) { const a = start + i * L + j, b = start + ((i + 1) % M) * L + j; tri.push(a, a + 1, b, b, a + 1, b + 1); }
}
/* ---------- soft shade where cloth is close to cloth ---------- */
const shade = ({ p, n }) => { let o = 0; for (const [d, w] of [[0.05, 0.4], [0.12, 0.35], [0.24, 0.25]]) o += w * clamp(1 - field(...p.map((v, m) => v + n[m] * d)) / d); return clamp(1 - o * 0.95, 0.25); };
if (V.length > 65535) throw new Error("Too many points for 16-bit indices");
const head = Buffer.alloc(8); head.writeUInt32LE(V.length, 0); head.writeUInt32LE(tri.length, 4);
const pos = new Int16Array(V.flatMap(({ p }) => [...p.map((v) => Math.round((v / 1.25) * 32767)), 0])), nor = new Int8Array(V.flatMap((v) => [...v.n.map((q) => Math.round(q * 127)), 0])), inf = new Uint8Array(V.flatMap((v) => [Math.round(shade(v) * 255), Math.round(v.rib * 255), 0, 0]));
const { gzipSync } = await import("node:zlib"), packed = gzipSync(Buffer.concat([head, ...[pos, nor, inf, new Uint16Array(tri)].map((a) => Buffer.from(a.buffer))]), { level: 9 });
writeFileSync("public/vote/shirt.bin", packed); // the page unpacks it, so no host has to know how
console.log({ points: V.length, triangles: tri.length / 3, openings: edges.map((e) => e.loop.length), bytes: packed.length, y: [min(...V.map((v) => v.p[1])), max(...V.map((v) => v.p[1]))], x: max(...V.map((v) => v.p[0])) });
