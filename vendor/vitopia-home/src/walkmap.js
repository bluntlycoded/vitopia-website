/* The ground of the campus for someone on foot: a grid of one-metre squares made from the model's own roofs, roads and
   water, and the shortest way over it that keeps to the roads. No drawing here, so tests/unit/walkmap.test.ts can run it.
   x east, z south, in metres. A square is 0 open ground, 1 road or paving, 2 something low in the way, 3 a building. */
export const AREA = { x0: -470, z0: -330, w: 780, h: 640 };

export function makeGrid() {
  const { x0, z0, w, h } = AREA, g = new Uint8Array(w * h);
  const at = (x, z) => { const i = Math.floor(x - x0), j = Math.floor(z - z0); return i < 0 || j < 0 || i >= w || j >= h ? 2 : g[j * w + i]; };
  // every square whose middle is inside the outline gets v, unless it already holds something higher
  const poly = (P, v) => {
    let lo = Infinity, hi = -Infinity; for (const [, z] of P) { lo = Math.min(lo, z); hi = Math.max(hi, z); }
    for (let j = Math.max(0, Math.floor(lo - z0)); j <= Math.min(h - 1, Math.ceil(hi - z0)); j++) {
      const z = z0 + j + .5, X = []; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const [a, b] = P[i], [p, q] = P[k]; if ((b > z) !== (q > z)) X.push(a + (z - b) / (q - b) * (p - a)); }
      X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let c = Math.max(0, Math.ceil(X[i] - x0 - .5)); c <= Math.min(w - 1, Math.floor(X[i + 1] - x0 - .5)); c++) if (v > g[j * w + c]) g[j * w + c] = v;
    }
  };
  const disc = (x, z, r, v) => poly(Array.from({ length: 16 }, (_, i) => [x + Math.cos(i * Math.PI / 8) * r, z + Math.sin(i * Math.PI / 8) * r]), v);
  // is there room to stand?
  const free = (x, z, r = .45) => at(x, z) < 2 && at(x - r, z) < 2 && at(x + r, z) < 2 && at(x, z - r) < 2 && at(x, z + r) < 2;

  // ---- the way: squares of two metres, roads cheap, open ground dearer, close to a wall dearer still
  const C = 2, cw = w / C, ch = h / C; let cost = null;
  const prepare = () => {
    cost = new Float32Array(cw * ch); const shut = new Uint8Array(cw * ch);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { let road = 0; for (let b = 0; b < C; b++) for (let a = 0; a < C; a++) { const v = g[(j * C + b) * w + i * C + a]; if (v > 1) shut[j * cw + i] = 1; road += v === 1; } cost[j * cw + i] = road === 4 ? 1 : road ? 1.4 : 2.3; }
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const k = j * cw + i; if (shut[k] || !i || !j || i === cw - 1 || j === ch - 1) { cost[k] = 0; continue; } for (const d of [-1, 1, -cw, cw, -cw - 1, 1 - cw, cw - 1, cw + 1]) if (shut[k + d]) { cost[k] += 1.6; break; } }
  };
  const cell = (x, z) => Math.max(0, Math.min(ch - 1, Math.floor((z - z0) / C))) * cw + Math.max(0, Math.min(cw - 1, Math.floor((x - x0) / C)));
  const mid = k => [x0 + (k % cw + .5) * C, z0 + (Math.floor(k / cw) + .5) * C];
  // the open square nearest to a point
  const near = (x, z) => { if (!cost) prepare(); const k = cell(x, z), ci = k % cw, cj = Math.floor(k / cw); if (cost[k]) return k; for (let r = 1; r < 60; r++) { let best = -1, bd = Infinity; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = ci + i, b = cj + j; if (a < 0 || b < 0 || a >= cw || b >= ch || !cost[b * cw + a]) continue; const d = i * i + j * j; if (d < bd) { bd = d; best = b * cw + a; } } if (best >= 0) return best; } return -1; };
  const spot = (x, z) => { if (free(x, z)) return [x, z]; const k = near(x, z); return k < 0 ? null : mid(k); };

  /** The way from a to b as smooth points, or null when there is none. */
  const route = (ax, az, bx, bz) => {
    const s = near(ax, az), e = near(bx, bz); if (s < 0 || e < 0) return null;
    const G = new Float32Array(cw * ch).fill(Infinity), from = new Int32Array(cw * ch).fill(-1), done = new Uint8Array(cw * ch), H = [], F = new Float32Array(cw * ch), ex = e % cw, ey = Math.floor(e / cw);
    const guess = k => { const a = Math.abs(k % cw - ex), b = Math.abs(Math.floor(k / cw) - ey); return Math.max(a, b) + .414 * Math.min(a, b); };
    const push = k => { let i = H.push(k) - 1; while (i) { const p = (i - 1) >> 1; if (F[H[p]] <= F[k]) break; H[i] = H[p]; i = p; } H[i] = k; };
    const pop = () => { const top = H[0], k = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && F[H[c + 1]] < F[H[c]]) c++; if (F[H[c]] >= F[k]) break; H[i] = H[c]; i = c; } H[i] = k; } return top; };
    G[s] = 0; F[s] = guess(s); push(s);
    while (H.length) { const k = pop(); if (done[k]) continue; if (k === e) break; done[k] = 1;
      for (const [d, l] of [[-1, 1], [1, 1], [-cw, 1], [cw, 1], [-cw - 1, 1.414], [1 - cw, 1.414], [cw - 1, 1.414], [cw + 1, 1.414]]) { const n = k + d; if (!cost[n] || done[n] || (l > 1 && (!cost[k + d % cw] && Math.abs(d % cw) === 1))) continue; const c = G[k] + l * (cost[k] + cost[n]) / 2; if (c < G[n]) { G[n] = c; from[n] = k; F[n] = c + guess(n); push(n); } } }
    if (e !== s && from[e] < 0) return null;
    const P = []; for (let k = e; k >= 0; k = from[k]) P.push(k); P.reverse();
    // straight lines wherever they cost no more than the steps they replace
    const line = (a, b) => { const [x, z] = mid(a), [p, q] = mid(b), L = Math.hypot(p - x, q - z), n = Math.ceil(L); let c = 0; for (let i = 0; i <= n; i++) { const v = cost[cell(x + (p - x) * i / n, z + (q - z) * i / n)]; if (!v) return Infinity; c += v; } return c / (n + 1) * L / C; };
    let way = [P[0]]; for (let i = 0; i < P.length - 1;) { let j = Math.min(P.length - 1, i + 70); while (j > i + 1 && line(P[i], P[j]) > (G[P[j]] - G[P[i]]) * 1.02 + .3) j -= j - i > 20 ? 4 : 1; j = Math.max(j, i + 1); way.push(P[j]); i = j; }
    way = way.map(mid); const last = way.length - 1; if (free(ax, az)) way[0] = [ax, az]; if (free(bx, bz) && last) way[last] = [bx, bz];
    // corners rounded, never by more than four metres
    for (let r = 0; r < 3; r++) { const o = [way[0]]; for (let i = 1; i < way.length - 1; i++) { const [a, b, c] = [way[i - 1], way[i], way[i + 1]]; for (const q of [a, c]) { const L = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1, t = Math.min(.3, (r ? 1.5 : 4) / L); o.push([b[0] + (q[0] - b[0]) * t, b[1] + (q[1] - b[1]) * t]); } } if (way.length > 1) o.push(way[way.length - 1]); way = o; }
    return way;
  };
  // how high things are, for someone in the air: each roof as it is, and a fair guess for what has no roof
  const tall = new Float32Array(w * h), roof = (a, b, c, y) => {
    for (let j = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - z0)); j <= Math.min(h - 1, Math.floor(Math.max(a[1], b[1], c[1]) - z0)); j++) for (let i = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - x0)); i <= Math.min(w - 1, Math.floor(Math.max(a[0], b[0], c[0]) - x0)); i++) {
      const x = x0 + i + .5, z = z0 + j + .5, s = (p, q) => (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]), u = s(a, b), v = s(b, c), t = s(c, a); if ((u >= -.8 && v >= -.8 && t >= -.8) || (u <= .8 && v <= .8 && t <= .8)) tall[j * w + i] = Math.max(tall[j * w + i], y); }
  };
  /** The lowest height at which there is nothing in the way over (x, z): 0 on open ground, Infinity outside the campus. */
  const clear = (x, z, r = 1.7) => { let y = 0; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const i = Math.floor(x + a - x0), j = Math.floor(z + b - z0); if (i < 2 || j < 2 || i >= w - 2 || j >= h - 2) return Infinity; const k = j * w + i, v = g[k]; if (v > 1) y = Math.max(y, v === 3 ? (tall[k] || 24) + 8 : tall[k] || 9); } return y; };
  const mast = (x, z, r, y) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const k = Math.floor(z + j - z0) * w + Math.floor(x + i - x0); if (tall[k] < y) tall[k] = y; } };
  return { at, poly, disc, free, spot, route, roof, mast, clear, cells: g };
}

/** A way measured along its length: its total, the point s metres along it, and how far along the point nearest to (x, z) is. */
export function measure(way) {
  const S = [0]; for (let i = 1; i < way.length; i++) S.push(S[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  const len = S[S.length - 1];
  const point = s => { s = Math.max(0, Math.min(len, s)); let i = 1; while (i < S.length - 1 && S[i] < s) i++; if (way.length < 2) return way[0]; const k = (s - S[i - 1]) / (S[i] - S[i - 1] || 1), a = way[i - 1], b = way[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  const along = (x, z) => { let bd = Infinity, bs = 0; for (let i = 1; i < way.length; i++) { const [a, b] = way[i - 1], [p, q] = way[i], dx = p - a, dz = q - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(a + dx * t - x, b + dz * t - z); if (d < bd) { bd = d; bs = S[i - 1] + (S[i] - S[i - 1]) * t; } } return { s: bs, off: bd }; };
  return { way, S, len, point, along };
}
