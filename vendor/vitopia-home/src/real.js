import * as THREE from 'three';
import { squares } from './kit.js';

/* What makes this campus itself rather than a map of it, drawn after photographs of the place: the white covered walkways that leave the
   avenue in two curves, the flower bed round the flag, the red-earth beds with striped agaves before the Central Block, the clipped
   yellow hedges at the gate, and the big white shed of Food Street. Units and directions as in campus.js. */
const AX = -3.5, RX = -1, RZ = -31, RR = 98.5;      // the avenue; the ring road's middle, and the walkways' distance from it
export const SHED = { at: [-92.1, 79], turn: Math.atan2(-.726, -.69), w: 59, d: 32 };
// the middle line of each walkway, a post every few metres: up the avenue, then along the outside of the ring road towards the academic blocks
export const walkways = [-1, 1].map(s => {
  const z0 = RZ - Math.sqrt(RR * RR - 15.6 * 15.6), a0 = Math.asin(15.6 / RR), P = []; for (let z = -234; z < z0 - 15; z += 12) P.push(new THREE.Vector3(AX + s * 15.6, 0, z)); for (let a = a0 + .15; a < a0 + .64; a += .08) P.push(new THREE.Vector3(RX + s * Math.sin(a) * RR, 0, RZ - Math.cos(a) * RR));
  const c = new THREE.CatmullRomCurve3(P, false, 'centripetal'); return c.getSpacedPoints(Math.round(c.getLength() / 4)).map(p => [p.x, p.z]);
});
export const clearOfWalkways = (x, y) => !(y > -RZ && Math.abs(x - RX) < 82 && Math.abs(Math.hypot(x - RX, -y - RZ) - RR) < 5.5);

export function buildReal(kit, scene, { lite, rand, M }) {
  const { put, within, bit, cube, ground, ext } = kit, dm = new THREE.Object3D();
  for (const P of walkways) for (let i = 0; i + 1 < P.length; i++) {
    const [x0, z0] = P[i], [x1, z1] = P[i + 1], dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    within(x, 0, z, ry, () => { bit(M.white, 4.3, .16, L + .25, 0, 3.28, 0); bit(M.kerb, 3.6, .14, L + .2, 0, .09, 0); for (const q of [-1, 1]) { bit(M.white, .12, .34, L + .25, q * 2.12, 3.2, 0); bit(M.white, .2, 3.1, .2, q * 1.75, 1.6, -L / 2); } if (!lite) for (let k = 0; k < 3; k++) bit(M.pale, 4.34, .1, .12, 0, 3.4, (k - 1) * L / 3); });
  }

  // planting
  const shrub = [], spiky = [], leafy = [0x4d7a2c, 0x5f8c34, 0x3f6b28], gold = [0xa9ab3c, 0x98a338, 0xb9b04a], put1 = (list, x, z, w, h, c) => { dm.position.set(x, 0, z); dm.rotation.set(0, rand() * 6.28, 0); dm.scale.set(w * (.85 + rand() * .3), h * (.8 + rand() * .4), w * (.85 + rand() * .3)); dm.updateMatrix(); list.push([dm.matrix.clone(), new THREE.Color(c[Math.floor(rand() * c.length)])]); };
  const oval = (r0, r1, a0 = 0, a1 = Math.PI * 2) => { const s = new THREE.Shape(); if (a1 - a0 > 6.28) { s.absarc(0, 0, r1, 0, a1, false); if (r0) { const h = new THREE.Path(); h.absarc(0, 0, r0, 0, a1, true); s.holes.push(h); } } else { s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); } return s; };
  // round the flag: a bed of low shrubs in rings
  within(AX, 0, -95, 0, () => ground(oval(5.2, 11.5), M.earth, .13)); for (const [r, n, c] of [[6, 44, leafy], [7.6, 56, gold], [9.2, 66, leafy], [10.8, 78, leafy]]) for (let i = 0; i < n; i += lite ? 2 : 1) put1(shrub, AX + Math.cos(i * 6.283 / n) * r, -95 + Math.sin(i * 6.283 / n) * r, lite ? .5 : .36, .5, c);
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
