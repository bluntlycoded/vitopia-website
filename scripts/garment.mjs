// Turns a garment described as a distance field into the small mesh the vote page draws: surface nets, cut open at the edges, then finished with turned or ribbed edges and soft shade.
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const { sin, abs, max, min, hypot, sqrt } = Math;
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smin = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return mix(b, a, h) - k * h * (1 - h); }, smax = (a, b, k) => -smin(-a, -b, k);
/** A crease, as cloth really makes them: a soft ridge with a start, an end and a shallow valley beside it. x, y, x, y, width, height. */
export function crease(x, y, [ax, ay, bx, by, w, h]) {
  const dx = bx - ax, dy = by - ay, t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy); if (t < -0.25 || t > 1.25) return 0;
  const c = clamp(t), side = ((x - ax) * dy - (y - ay) * dx) / hypot(dx, dy) + 0.022 * sin(t * 4.2 + ax * 9), end = Math.max(0, abs(t - 0.5) - 0.5) * hypot(dx, dy), d = side / (w * (0.8 + 0.6 * c));
  return 1.75 * h * (1 - 0.45 * c) * step(-0.25, 0.12, t) * step(1.25, 0.72, t) * (Math.exp(-d * d) - 0.55 * Math.exp(-(((d - 1.5) / 1.2) ** 2))) * Math.exp(-((end / 0.1) ** 2));
}
/** How an edge is finished, as seen when it is sliced: along the cloth past the edge, and outwards. */
const PROFILES = {
  collar: [[-0.014, -0.002], [-0.012, 0.01], [0.004, 0.015], [0.03, 0.017], [0.052, 0.013], [0.062, 0.003], [0.058, -0.008], [0.03, -0.012], [-0.006, -0.012]],
  turned: [[-0.05, -0.014], [-0.02, -0.013], [0.002, -0.011], [0.007, -0.004], [0.004, 0.0015], [-0.004, 0.002]],
  rim: [[-0.07, -0.02], [-0.03, -0.021], [0.004, -0.02], [0.016, -0.012], [0.018, -0.002], [0.01, 0.005], [-0.006, 0.004]],
};
/** field: distance to the cloth. cuts: [test, how that edge is finished], where a test is negative on the part that is kept. lo and N: the corner and size of the grid. inside: how much of the front picture the inside of each point shows (0 to 1). */
export function make({ name, field, cuts, lo, N, H = 0.029, inside = () => 0 }) {
const grad = (x, y, z, e = 0.006) => { const g = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)], l = hypot(...g) || 1; return { n: g.map((v) => v / l), m: l / (2 * e) }; };
const settle = (p) => { for (let i = 0; i < 5; i++) { const g = grad(...p), d = field(...p) / max(g.m, 0.3); p = p.map((v, k) => v - g.n[k] * clamp(d, -0.03, 0.03)); } return p; };
  /* ---------- surface nets ---------- */
  const id = (i, j, k) => i + N[0] * (j + N[1] * k), val = new Float32Array(N[0] * N[1] * N[2]);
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
  for (const [cut, finish] of cuts) {
    // points almost on the line slide onto it, so no sliver triangles are left behind
    const near = new Set(); for (const [i, p] of P.entries()) { const c = cut(p); if (abs(c) < 0.03) { const e = 0.004, g = [0, 1, 2].map((a) => { const q = [...p], r = [...p]; q[a] += e; r[a] -= e; return (cut(q) - cut(r)) / (2 * e); }), l = g.reduce((s, v) => s + v * v, 0); if (l && abs(c) / sqrt(l) < H * 0.3) { let q = p.map((v, a) => v - (g[a] * c) / l); for (let r = 0; r < 4; r++) { q = settle(q); const cc = cut(q); q = q.map((v, a) => v - (g[a] * cc) / l); } P[i] = q; near.add(i); } } }
    const c = P.map((p, i) => (near.has(i) ? 0 : cut(p))), made = new Map(), out = [];
    const between = (a, b) => { const key = a < b ? `${a},${b}` : `${b},${a}`; if (!made.has(key)) { let A = P[a], B = P[b], ca = c[a]; for (let r = 0; r < 18; r++) { const M = settle(A.map((v, m) => (v + B[m]) / 2)), cm = cut(M); if (cm < 0 === ca < 0) { A = M; ca = cm; } else B = M; } made.set(key, P.length); P.push(A); c.push(0); } return made.get(key); };
    for (const t of T) { const poly = []; for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; if (c[a] <= 0) poly.push(a); if ((c[a] < 0 && c[b] > 0) || (c[a] > 0 && c[b] < 0)) poly.push(between(a, b)); } if (!poly.some((v) => c[v] < 0)) continue; for (let i = 1; i < poly.length - 1; i++) out.push([poly[0], poly[i], poly[i + 1]]); }
    T = out; const next = new Map(), seen = new Set(); for (const t of T) for (let i = 0; i < 3; i++) seen.add(`${t[i]},${t[(i + 1) % 3]}`);
    for (const e of seen) { const [a, b] = e.split(",").map(Number); if (c[a] === 0 && c[b] === 0 && !seen.has(`${b},${a}`)) next.set(a, b); }
    while (next.size) { const loop = []; let a = next.keys().next().value; while (next.has(a)) { loop.push(a); const b = next.get(a); next.delete(a); a = b; } if (loop.length > 12) edges.push({ loop, finish }); }
  }
  const used = new Map(), V = [], tri = []; for (const t of T) tri.push(...t.map((v) => { if (!used.has(v)) { used.set(v, V.length); V.push({ p: P[v], n: grad(...P[v], 0.012).n, rib: 0 }); } return used.get(v); }));
  /* ---------- collar and turned edges ---------- */
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
  for (const { loop, finish } of edges) {
    const collar = finish === "collar", rim = finish === "rim";
    let pts = loop.map((i) => P[i]); const total = pts.reduce((s, p, i) => s + hypot(...sub(pts[(i + 1) % pts.length], p)), 0), M = collar || rim ? 72 : 56, even = [];
    for (let i = 0, d = 0, k = 0; k < M; ) { const a = pts[i % pts.length], b = pts[(i + 1) % pts.length], l = hypot(...sub(b, a)), want = (k * total) / M; if (d + l >= want) { even.push(a.map((v, m) => mix(v, b[m], l ? (want - d) / l : 0))); k++; } else { d += l; i++; } }
    for (let r = 0; r < (collar || rim ? 6 : 2); r++) pts = (r ? pts : even).map((p, i, a) => p.map((v, m) => v * 0.5 + 0.25 * (a[(i + M - 1) % M][m] + a[(i + 1) % M][m])));
    const profile = PROFILES[finish];
    const start = V.length, rows = pts.map((p, i) => { const t = unit(sub(pts[(i + 1) % M], pts[(i + M - 1) % M])); let n = grad(...p, 0.02).n; n = unit(sub(n, t.map((v) => v * dot(n, t)))); let b = cross(t, n); if (collar) b = unit([b[0] * 0.75, b[1] * 0.75 + 0.42, b[2] * 0.75]); return { p, n: collar ? unit(sub(n, b.map((v) => v * dot(n, b)))) : n, b }; });
    if (rows.reduce((s, r) => s + r.b[collar ? 1 : 0] * (collar ? 1 : 0), 0) < 0) for (const r of rows) r.b = r.b.map((v) => -v);
    for (const r of rows) for (const [i, [u, w]] of profile.entries()) { const A = profile[max(0, i - 1)], B = profile[min(profile.length - 1, i + 1)], du = B[0] - A[0], dw = B[1] - A[1]; V.push({ p: r.p.map((v, m) => v + r.b[m] * u + r.n[m] * w), n: unit(r.b.map((v, m) => -v * dw + r.n[m] * du)), rib: collar ? 1 : 0.5 }); }
    const L = profile.length; for (let i = 0; i < M; i++) for (let j = 0; j < L - 1; j++) { const a = start + i * L + j, b = start + ((i + 1) % M) * L + j; tri.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  /* ---------- soft shade where cloth is close to cloth ---------- */
  const shade = ({ p, n }) => { let o = 0; for (const [d, w] of [[0.05, 0.4], [0.12, 0.35], [0.24, 0.25]]) o += w * clamp(1 - field(...p.map((v, m) => v + n[m] * d)) / d); return clamp(1 - o * 0.95, 0.25); };
  if (V.length > 65535) throw new Error("Too many points for 16-bit indices");
  const head = Buffer.alloc(8); head.writeUInt32LE(V.length, 0); head.writeUInt32LE(tri.length, 4);
  const pos = new Int16Array(V.flatMap(({ p }) => [...p.map((v) => Math.round((v / 1.25) * 32767)), 0])), nor = new Int8Array(V.flatMap((v) => [...v.n.map((q) => Math.round(q * 127)), 0])), inf = new Uint8Array(V.flatMap((v) => [Math.round(shade(v) * 255), Math.round(v.rib * 255), Math.round(inside(v.p) * 255), 0]));
  const packed = gzipSync(Buffer.concat([head, ...[pos, nor, inf, new Uint16Array(tri)].map((a) => Buffer.from(a.buffer))]), { level: 9 });
  writeFileSync(`public/vote/${name}.bin`, packed); // the page unpacks it, so no host has to know how
  console.log({ points: V.length, triangles: tri.length / 3, openings: edges.map((e) => e.loop.length), bytes: packed.length, y: [min(...V.map((v) => v.p[1])), max(...V.map((v) => v.p[1]))], x: max(...V.map((v) => v.p[0])) });
}
