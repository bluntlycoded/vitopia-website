import * as THREE from 'three';
import { squares } from './kit.js';

/* What makes this campus itself rather than a map of it, drawn after photographs of the place: the white covered walkways that leave the
   avenue in two curves, the stone steps and hedges on the plaza, the red-earth beds with striped agaves before the Central Block, the clipped
   yellow hedges at the gate, and the big white shed of Food Street. Units and directions as in campus.js. */
const AX = -3.5, RX = -1, RZ = -31, RR = 98.5;      // the avenue; the ring road's middle, and the walkways' distance from it
export const SHED = { at: [-92.1, 79], turn: Math.atan2(-.726, -.69), w: 59, d: 32 };
// the middle line of each walkway, a post every few metres: up the avenue, then along the outside of the ring road towards the academic blocks
export const walkways = [-1, 1].map(s => {
  const z0 = RZ - Math.sqrt(RR * RR - 15.6 * 15.6), a0 = Math.asin(15.6 / RR), P = []; for (let z = -234; z < z0 - 15; z += 12) P.push(new THREE.Vector3(AX + s * 15.6, 0, z)); for (let a = a0 + .15; a < a0 + .64; a += .08) P.push(new THREE.Vector3(RX + s * Math.sin(a) * RR, 0, RZ - Math.cos(a) * RR));
  const c = new THREE.CatmullRomCurve3(P, false, 'centripetal'); return c.getSpacedPoints(Math.round(c.getLength() / 4)).map(p => [p.x, p.z]);
});
export const clearOfWalkways = (x, y) => !(y > -RZ && Math.abs(x - RX) < 82 && Math.abs(Math.hypot(x - RX, -y - RZ) - RR) < 5.5);

/** The tall trees that close in the avenue on both sides, up to the academic blocks, as [east, north, height, kind, deep green]. */
export function avenueTrees(blocks) {
  let q = 91; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, out = [], far = (x, y) => blocks.every(b => b.ring.every((p, i) => { const n = b.ring[(i + 1) % b.ring.length], dx = n[0] - p[0], dy = n[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy) > 9; }));
  for (const s of [-1, 1]) for (let y = 138; y < 236; y += 8.6) for (let d = 25.5; d < 64; d += 8.8) { const x = AX + s * (d + (r() - .5) * 4), Y = y + (r() - .5) * 5; if (d > 42 && (r() < .38 || Y < 165) || Math.hypot(x - RX, Y + RZ) < RR + 9 || !far(x, Y)) continue; out.push([x, Y, 10.5 + r() * 4.5, 0, 1]); }
  return out;
}
/** Where the garden's strings of light hang in the evening (walk.js), as [x, height, z, colour]. */
export const lights = [];

// a low tuft of petals
function flower() { const g = new THREE.BufferGeometry(), P = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, t = .35 + i * .12, c = Math.cos(a), s = Math.sin(a), w = .3; P.push(0, .05, 0, c * Math.cos(t) - s * w, Math.sin(t), s * Math.cos(t) + c * w, c * Math.cos(t) + s * w, Math.sin(t), s * Math.cos(t) - c * w); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }

export function buildReal(kit, scene, { lite, rand, M }) {
  lights.length = 0; const { put, within, bit, cube, ground, ext, bar, V } = kit, dm = new THREE.Object3D();
  for (const P of walkways) for (let i = 0; i + 1 < P.length; i++) {
    const [x0, z0] = P[i], [x1, z1] = P[i + 1], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    within(x, 0, z, ry, () => { bit(M.roof, 4.7, .16, L + .25, 0, 3.32, 0); bit(M.kerb, 3.6, .14, L + .2, 0, .09, 0); for (const q of [-1, 1]) { bit(M.white, .1, .3, L + .25, q * 2.32, 3.26, 0); bit(M.white, .2, 3.1, .2, q * 1.75, 1.6, -L / 2); } if (!lite) for (let k = 0; k < 3; k++) bit(M.tan, 4.74, .06, .12, 0, 3.42, (k - 1) * L / 3); });
  }

  // planting
  const shrub = [], spiky = [], leafy = [0x4d7a2c, 0x5f8c34, 0x3f6b28], gold = [0xa9ab3c, 0x98a338, 0xb9b04a], put1 = (list, x, z, w, h, c) => { dm.position.set(x, 0, z); dm.rotation.set(0, rand() * 6.28, 0); dm.scale.set(w * (.85 + rand() * .3), h * (.8 + rand() * .4), w * (.85 + rand() * .3)); dm.updateMatrix(); list.push([dm.matrix.clone(), new THREE.Color(c[Math.floor(rand() * c.length)])]); };
  const oval = (r0, r1, a0 = 0, a1 = Math.PI * 2) => { const s = new THREE.Shape(); if (a1 - a0 > 6.28) { s.absarc(0, 0, r1, 0, a1, false); if (r0) { const h = new THREE.Path(); h.absarc(0, 0, r0, 0, a1, true); s.holes.push(h); } } else { s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); } return s; };
  // on the plaza, as it was for the 2026 rally: a grey plinth in two steps with a paved way to the road, and clipped hedges drawn on the lawn behind it in scrolls
  const FZ = -95; within(AX, 0, FZ, 0, () => { cube(13, .42, 6.4, M.grey, 0, .1, 0); cube(11, .4, 4.6, M.conc, 0, .5, 0); cube(5, .12, 16, M.grey, 0, .1, -10.6);
    const curl = (x, y, r, a0, a1, w = .55) => put(ext(oval(r - w, r, a0, a1), .42, 20), M.hedge, x, .08, -y);
    for (const s of [-1, 1]) { const m = (a, b) => s > 0 ? [a, b] : [Math.PI - b, Math.PI - a]; curl(s * 14.5, 1.5, 6, ...m(-1.9, 1.9)); curl(s * 14.5, 1.5, 4, ...m(-.6, 3.1)); curl(s * 14.5, 1.5, 2, 0, 6.2); curl(s * 25, 6.5, 4, ...m(-1.2, 2.3)); curl(s * 25, 6.5, 2.1, 0, 6.2); curl(s * 7, -9.5, 3.2, ...m(-.8, 2.8)); curl(s * 7, -9.5, 1.5, 0, 6.2); }
    for (let i = 0; i < 46; i++) { const a = Math.PI + .5 + i * (Math.PI - 1) / 45; lights.push([AX + Math.cos(a) * 16, .7, FZ - Math.sin(a) * 9 + 4, 1]); }
  });
  // the small round lawn in the middle: a hedge, flowers, a hedge
  within(-2.6, 0, -59, 0, () => { put(ext(oval(9.6, 10.3), .4, 40), M.hedge, 0, .08, 0); ground(oval(0, 6), M.soil, .12); put(ext(oval(6, 6.5), .35, 32), M.hedge, 0, .08, 0); });
  const violet = [0x6a4fb0, 0x7d63c4, 0x5b54a8, 0x8f78cf], bloom = []; for (let r = .7; r < 5.8; r += lite ? 1.1 : .75) for (let a = 0; a < 6.28; a += (lite ? 1.1 : .75) / r) put1(bloom, -2.6 + Math.cos(a) * r, -59 + Math.sin(a) * r, .5, .5, violet);
  // the wide violet beds before both wings, edged in pale stone
  for (const s of [-1, 1]) { const B = [[33, 46.6], [78.5, 48], [75, 60.4], [61, 56.8]], C = B.map(([x, z]) => [-2.6 + s * x, -z]), sh = new THREE.Shape(C.map(([x, z]) => new THREE.Vector2(x, -z))); ground(sh, M.soil, .12);
    C.forEach(([x, z], i) => { const [p, q] = C[(i + 1) % 4], l = Math.hypot(p - x, q - z); bit(M.kerb, .45, .3, l + .3, (x + p) / 2, .15, (z + q) / 2, Math.atan2(p - x, q - z)); });
    const inB = (x, z) => C.every(([a, b], i) => { const [p, q] = C[(i + 1) % 4]; return s * ((p - a) * (z - b) - (q - b) * (x - a)) < -.5 * Math.hypot(p - a, q - b); }), g = lite ? 1.35 : .85;
    for (let x = 34; x < 79; x += g) for (let z = 47; z < 61; z += g) { const X = -2.6 + s * (x + (rand() - .5) * g * .6), Z = -(z + (rand() - .5) * g * .6); if (!inB(X, Z)) continue; put1(bloom, X, Z, lite ? .75 : .55, .55, violet); if (rand() < .3) lights.push([X, .75, Z, 0]); } }
  squares(scene, flower(), M.agave, bloom, 60, o => { o.receiveShadow = true; });
  // pale kerbs along both edges of the ring road, on the garden's side of the campus
  for (const r of [82.6, 92.6]) for (const [a, b] of r > 90 ? [[.12, 1.36], [1.78, 3.02]] : [[.16, 1.44], [1.7, 2.98]]) within(RX, 0, RZ, 0, () => put(ext(oval(r, r + .4, a, b), .24, 90), M.kerb, 0, .04, 0));
  // the red carpet, from the garden's edge over the ring road into the avenue, in lengths laid side by side
  within(AX, 0, -135, 0, () => { const f = (w, d, m, x, y) => ground(new THREE.Shape([[x - w / 2, -d / 2], [x + w / 2, -d / 2], [x + w / 2, d / 2], [x - w / 2, d / 2]].map(p => new THREE.Vector2(...p))), m, y); f(21, 42, M.carpet, 0, .2); for (let i = 1; i < 7; i++) f(.09, 42, M.seam, -10.5 + i * 3, .215); });
  // strings of light round the paths and in the trees at the avenue's mouth
  for (let i = 0; i < 260; i++) { const a = .1 + (Math.PI - .2) * i / 259; lights.push([RX + Math.cos(a) * 82, .5, RZ - Math.sin(a) * 82, 2]); } for (let i = 0; i < 150; i++) { const a = rand() * 6.28, r = 10.8 + rand() * 1.2; lights.push([-2.6 + Math.cos(a) * r, .6, -59 + Math.sin(a) * r, i % 3 ? 1 : 0]); }
  for (let i = 0; i < 520; i++) { const a = rand() * Math.PI, r = Math.sqrt(rand()); lights.push([AX + Math.cos(a) * r * 34, .45, -84 - Math.sin(a) * r * 26, i % 4 ? 1 : 0]); }
  // the power line over the plain beyond the gate
  for (const [x, z] of [[250, -470], [470, -560], [690, -650], [60, -400]]) within(x, 0, z, .4, () => { const w = y => 4.6 * (1 - y / 46) + .7, H = [0, 11, 21, 30, 38, 46]; for (let i = 0; i < 5; i++) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = w(H[i]), q = w(H[i + 1]), n = [-b, a]; bar(V(a * p, H[i], b * p), V(a * q, H[i + 1], b * q), .16, M.steel); bar(V(a * p, H[i], b * p), V(n[0] * q, H[i + 1], n[1] * q), .09, M.steel); } for (const y of [31, 37, 43]) for (const q of [-1, 1]) bar(V(q * (y > 40 ? 5 : 7), y, 0), V(0, y + 1.6, 0), .14, M.steel); });
  // red-earth beds on both sides of the fountain, in the arms of the Central Block
  for (const s of [-1, 1]) { const a0 = s > 0 ? -.42 : Math.PI - .5, a1 = a0 + .92; within(-2.5, 0, -33, 0, () => { ground(oval(17, 27.5, a0, a1), M.earth, .13); ground(oval(27.5, 28.1, a0, a1), M.kerb, .2); }); for (let r = 18.2; r < 27; r += lite ? 2.6 : 1.7) for (let a = a0 + .05; a < a1 - .03; a += (lite ? 2.8 : 1.8) / r) put1(rand() < .85 ? spiky : shrub, -2.5 + Math.cos(a) * r, -33 - Math.sin(a) * r, .55, .65, rand() < .75 ? gold : leafy); }
  // clipped hedges: along both walkways, at the gate's pylons and on the pillar's island
  for (const [j, P] of walkways.entries()) { const s = j ? 1 : -1; for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < (lite ? 2 : 4); k++) { const u = (k + .5) / (lite ? 2 : 4), x = P[i][0] + (P[i + 1][0] - P[i][0]) * u, z = P[i][1] + (P[i + 1][1] - P[i][1]) * u, dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], l = Math.hypot(dx, dz); put1(shrub, x + s * -dz / l * -3.1, z + s * dx / l * -3.1, lite ? 1 : .6, .75, i % 11 < 2 ? gold : leafy); } }
  for (const s of [-1, 1]) for (let i = 0; i < (lite ? 12 : 26); i++) { const a = .62 + i * .52 / (lite ? 12 : 26); put1(shrub, AX - .5 - s * Math.cos(a) * 32.6, -286 + Math.sin(a) * 32.6, .5, .75, gold); }
  for (let i = 0; i < (lite ? 14 : 40); i++) { const a = i * 6.283 / (lite ? 14 : 40); put1(shrub, AX - .5 + Math.cos(a) * 6.4, -290 + Math.sin(a) * 3.5, .42, .5, i % 3 ? leafy : gold); }
  const bush = new THREE.IcosahedronGeometry(1, lite ? 1 : 2); { const p = bush.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .3 * Math.sin(x * 9.1 + y * 7.3) * Math.cos(z * 8.7 - y * 5); p.setXYZ(i, x * k, Math.max(0, y * k * .75 + .35), z * k); } bush.computeVertexNormals(); }
  const agave = new THREE.BufferGeometry(); { const P = [], n = lite ? 8 : 14; for (let i = 0; i < n; i++) { const a = i * 2.4, t = .45 + (i / n) * .8, c = Math.cos(a), s = Math.sin(a), w = .09, L = 1.05, tip = [c * Math.cos(t) * L, Math.sin(t) * L, s * Math.cos(t) * L]; P.push(-s * w, .02, c * w, s * w, .02, -c * w, ...tip); } agave.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); agave.computeVertexNormals(); }
  for (const [g, m, l] of [[bush, M.bush, shrub], [agave, M.agave, spiky]]) if (l.length) squares(scene, g, m, l, 60, o => { o.receiveShadow = true; });

  // Food Street: a wide low gable of white corrugated sheet, open underneath
  within(SHED.at[0], 0, SHED.at[1], SHED.turn, () => {
    const w = SHED.w / 2, d = SHED.d / 2 + .4, g = new THREE.ExtrudeGeometry(new THREE.Shape([[-w, 3.5], [w, 3.5], [w, 5.6], [0, 8.9], [-w, 5.6]].map(p => new THREE.Vector2(...p))), { depth: d * 2, bevelEnabled: false }).translate(0, 0, -d); put(g, M.sheet);
    for (const q of [-1, 1]) { put(new THREE.BoxGeometry(w * 1.02, .16, d * 2 + 1.4), M.pale, q * w / 2, 7.33, 0, 0, 0, q * -Math.atan2(3.3, w)); put(new THREE.BoxGeometry(w * .72, .14, 2.2), M.pale, q * w * .62, 3.55, d + .9, 0, .16); }
    cube(SHED.w - .4, 3.5, .3, M.dark, 0, 0, d - .1); for (let i = 0; i <= 8; i++) cube(.35, 3.6, .35, M.steelBlue, -w + .4 + i * (SHED.w - .8) / 8, 0, d + .1); cube(18, 1.3, .3, M.white, 0, 0, d + .25);
  });
}
