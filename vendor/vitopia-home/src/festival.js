import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { unpack, crowdModels, fillCrowd, makeCrowd } from './crowd.js';
import { makeKit } from './kit.js';
import { VIDEOS } from './data.js';
import { grab } from './grab.js';

/* VITopia on the real campus: the main stage and its crowd on the plaza in front of the Central Block,
   the Vasudaikam rally coming down the avenue under festival banners, marquees, the national flag,
   the fountain, the main gate with the name pillar on the entrance island, and cars in the two car parks.
   Where the stage stands is illustrative. Units are metres: x east, y up, z south; the avenue runs
   north along x = -3.5. Much of it was first drawn for the earlier campus model, whose avenue pointed
   the other way, so those parts are placed with a half turn (see region()). People: Microsoft Rocketbox (MIT). */

const AX = -3.5;                                      // avenue centre line
export const FEST_MARKS = { stage: [AX, 22, -58], vasudaikam: [AX, 13, -182] };
// stops that show the festival; keys match pages.js
export const FEST_STOPS = {
  crowd: { cam: [-12, 2.4, -90], at: [-3, 4.5, -62] },
  parade: { cam: [-9, 2.2, -150], at: [-3.5, 2.2, -200] },
  gate: { cam: [-15, 4.6, -322], at: [-2, 9.2, -284] },
  entrance: { cam: [-7.5, 8, -58], at: [-2.5, 6, -20] },
};
// keep trees off the festival ground
export const clearOfTrees = (x, y) => !((x > -62 && x < 58 && y > 38 && y < 118) || (x > -24 && x < 16 && y > 112 && y < 305) || (x > -48 && x < 42 && y > 238 && y < 312) || (x > -40 && x < 34 && y > -6 && y < 40));

export async function buildFestival(scene, { lite, sun, aniso, alive, lots = [] }) {
  const U = lite && 'DecompressionStream' in window ? '/campus3d/people/m/' : '/campus3d/people/';
  let seed = 4242; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rand() * a.length)];
  const tl = new THREE.TextureLoader(), tex = async u => { const src = URL.createObjectURL(await grab(u)), t = await tl.loadAsync(src); URL.revokeObjectURL(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const [meta, led, mark, sealT, nameT] = await Promise.all([grab(U + 'people.json').then(b => b.text()).then(JSON.parse), tex('/art/poster.webp'), tex('/art/mark.webp'), tex(U + 'seal.webp'), tex(U + 'name.webp')]);
  const crowdData = crowdModels(meta, lite && !U.endsWith('/m/'));

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
  const M = {
    white: std(0xf7f5ef), cream: std(0xeed9ba), conc: std(0x9d9b96), kerb: std(0xd9d5cc), stone: std(0xe4dfd2, { roughness: .8 }), lawn: std(0x6f8f3e, { roughness: 1 }),
    glass: std(0x4d6e88, { roughness: .07, metalness: .72, envMapIntensity: 1.7, emissive: 0x16293a, emissiveIntensity: .55 }), cbGlass: std(0x34424f, { roughness: .08, metalness: .68, envMapIntensity: 1.55 }),
    steel: std(0x9a9ea3, { roughness: .4, metalness: .8 }), dark: std(0x17181b, { roughness: .6 }), gold: std(0xd9a53a, { roughness: .25, metalness: .9 }),
    rubber: std(0x141414, { roughness: .95 }), tail: std(0x8e1010, { roughness: .3 }), head: std(0xffffff, { roughness: .1, metalness: .3 }),
  };
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  const kit = makeKit(), { put, within, region, boxGeo, cube, ground, ext, bit, bar, V, noShadow } = kit, at = (tx, tz) => (x, z) => [tx - x, tz - z];
  const oval = (x, z, rx, rz) => new THREE.Shape().absellipse(x, -z, rx, rz, 0, Math.PI * 2);
  const ringS = (x, z, rx, rz, t) => { const s = oval(x, z, rx, rz); s.holes.push(new THREE.Path().absellipse(x, -z, rx - t, rz - t, 0, Math.PI * 2)); return s; };

  // ---- fountain between four leaning white blades, at the mapped fountain in front of the Central Block
  region(-2.5, -35, () => {
    for (const s of [-1, 1]) for (const [x, z, h] of [[7.4, 4.2, 8], [6.2, -2.6, 8.6]]) { const sh = new THREE.Shape([[-.95, 0], [.95, 0], [.95, h], [-.95, h - .9]].map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(sh, { depth: .8, bevelEnabled: false }).translate(0, 0, -.4); put(g, M.white, s * x, .1, z, s > 0 ? 0 : Math.PI, 0, -.2); }
    const jetM = std(0xffffff, { transparent: true, opacity: .34, roughness: .3, depthWrite: false }); noShadow.add(jetM); for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 8, c = i === 8, h = c ? 3.6 : 1.7; put(new THREE.ConeGeometry(c ? .26 : .13, h, 10, 1, true), jetM, c ? 0 : Math.cos(a) * 4, .34 + h / 2, 1 + (c ? 0 : Math.sin(a) * 2.2)); }
  });

  // ---- festival stage: deck, lattice towers, line arrays and a live LED wall, facing north up the avenue
  let ledM; const PZ = -18, stageAt = at(AX, PZ);
  region(AX, PZ, () => {
    const truss = (a, b) => { const d = b.clone().sub(a), n = Math.round(d.length() / 1.1), up = Math.abs(d.y) > .5 ? [V(.35, 0, .35), V(-.35, 0, .35), V(-.35, 0, -.35), V(.35, 0, -.35)] : Math.abs(d.x) > .5 ? [V(0, .35, .35), V(0, -.35, .35), V(0, -.35, -.35), V(0, .35, -.35)] : [V(.35, .35, 0), V(-.35, .35, 0), V(-.35, -.35, 0), V(.35, -.35, 0)]; up.forEach((o, i) => { bar(a.clone().add(o), b.clone().add(o), .05, M.steel); for (let k = 0; k < n; k++) bar(a.clone().addScaledVector(d, k / n).add(o), a.clone().addScaledVector(d, (k + 1) / n).add(up[(i + 1) % 4]), .025, M.steel); }); };
    within(0, 0, 14, 0, () => {
      cube(30, 1.5, 13, M.dark, 0, .15, 24.5); cube(30.2, .12, 13.2, std(0x2a2b30, { roughness: .35 }), 0, 1.65, 24.5);
      for (const x of [-15.5, 15.5]) { truss(V(x, 0, 18.5), V(x, 13, 18.5)); truss(V(x, 0, 31), V(x, 13, 31)); truss(V(x, 13, 18.5), V(x, 13, 31)); } for (const z of [18.5, 24.7, 31]) truss(V(-15.5, 13, z), V(15.5, 13, z));
      put(boxGeo(33, .12, 15), M.dark, 0, 13.7, 24.7, 0, .05); cube(22.6, 9.7, .5, M.dark, 0, 2.15, 18.6);
      for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) put(boxGeo(1.9, .62, 1.1), M.dark, s * 17.6, 11.2 - i * .68, 30.5 - i * i * .02, 0, i * .05); bar(V(s * 17.6, 11.6, 30.5), V(s * 15.5, 13, 31), .04, M.steel); for (let i = 0; i < 4; i++) cube(1.7, 1.1, 1.3, M.dark, s * (13.4 - i * 1.9), .15, 32.4); cube(1.6, 1.5, 1, M.dark, s * 9, 1.77, 22); for (let i = 0; i < 4; i++) put(new THREE.CylinderGeometry(.18, .24, .5, 12), M.dark, s * (2.5 + i * 3.6), 12.3, 31, 0, -.6); }
      const kit = std(0x9c1c2c, { roughness: .25, metalness: .3 }); for (const [x, y, z, r, h] of [[0, 2.15, 22, .42, .5], [-.75, 2.55, 22.1, .24, .28], [.2, 2.7, 22, .22, .26], [.85, 2.3, 22.2, .28, .4]]) put(new THREE.CylinderGeometry(r, r, h, 24), kit, x, y, z); for (const x of [-1.2, 1.2]) put(new THREE.CylinderGeometry(.34, .34, .02, 24), M.gold, x, 3, 22, 0, .2);
      for (let i = 0; i < 12; i++) { const x = -11.5 + i * 2.1; cube(2, .06, .06, M.steel, x, 1.2, 35.4); cube(2, .06, .06, M.steel, x, .3, 35.4); for (let j = 0; j < 9; j++) bit(M.steel, .035, .9, .035, x - .9 + j * .225, .8, 35.4); }
    });
    // marquees round the lawns
    const tent = (x, z, c) => { const m = std(c, { side: THREE.DoubleSide, roughness: .7 }); for (const a of [-1, 1]) for (const b of [-1, 1]) put(new THREE.CylinderGeometry(.05, .05, 2.6, 8), M.steel, x + a * 1.9, 1.3, z + b * 1.9); put(new THREE.ConeGeometry(2.85, 1.5, 4, 1, true).rotateY(Math.PI / 4), m, x, 3.3, z); for (const [a, b, r] of [[0, 2, 0], [0, -2, 0], [2, 0, Math.PI / 2], [-2, 0, Math.PI / 2]]) put(new THREE.PlaneGeometry(4, .45), m, x + a, 2.4, z + b, r); cube(3.2, .95, .8, M.kerb, x, .15, z + 1); };
    [[-46, 50, 0xe8347f], [-41, 57, 0xf2f0ea], [-35, 63, 0xf08a24], [46, 50, 0xf08a24], [41, 57, 0xf2f0ea], [35, 63, 0x2b7fa8], [-52, 43, 0x2b7fa8], [52, 43, 0xe8347f]].forEach(a => tent(...a));
    // India's flag behind the crowd
    put(new THREE.CylinderGeometry(.11, .22, 30, 16), M.white, 0, 15, 77); cube(3.4, .5, 2.6, M.white, 0, .1, 77); for (const [r, y] of [[.34, 30.1], [.46, 30.5], [.26, 31], [.12, 31.4]]) put(new THREE.SphereGeometry(r, 16, 12), M.gold, 0, y, 77);
  });
  const [wx, wz] = stageAt(0, 32.95); ledM = new THREE.MeshBasicMaterial({ map: led, toneMapped: false });
  if (VIDEOS.stage) { const v = Object.assign(document.createElement('video'), { src: VIDEOS.stage, muted: true, loop: true, playsInline: true, crossOrigin: 'anonymous' }); v.addEventListener('playing', () => { const vt = new THREE.VideoTexture(v); vt.colorSpace = THREE.SRGBColorSpace; ledM.map = vt; ledM.needsUpdate = true; }, { once: true }); v.play().catch(() => {}); } const wall = new THREE.Mesh(new THREE.PlaneGeometry(22, 9.1), ledM); wall.position.set(wx, 7, wz); wall.rotation.y = Math.PI; scene.add(wall);
  const [fx, fz] = stageAt(0, 77), tri = new THREE.Mesh(new THREE.PlaneGeometry(9, 6, 24, 4).translate(4.5, 0, 0), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8, map: canvasTex(480, 320, x => { x.fillStyle = '#ff9933'; x.fillRect(0, 0, 480, 107); x.fillStyle = '#fff'; x.fillRect(0, 107, 480, 106); x.fillStyle = '#138808'; x.fillRect(0, 213, 480, 107); x.strokeStyle = '#000080'; x.lineWidth = 4; x.beginPath(); x.arc(240, 160, 44, 0, 7); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; x.moveTo(240, 160); x.lineTo(240 + Math.cos(a) * 44, 160 + Math.sin(a) * 44); } x.stroke(); }) }));
  tri.position.set(fx + .12, 26.8, fz); scene.add(tri); const tp = tri.geometry.attributes.position, tx = tp.array.slice();

  // ---- lamp posts with festival banners down both sides of the avenue
  const bann = ['#e8347f', '#f08a24', '#5b2a86'].map(c => new THREE.MeshStandardMaterial({ roughness: .8, envMapIntensity: 1.8, map: canvasTex(128, 320, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, c); g.addColorStop(1, '#2a1436'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.save(); x.translate(w / 2, h * .47); x.rotate(-Math.PI / 2); const im = mark.image, iw = 230; x.fillStyle = '#fff3df'; x.fillRect(-iw / 2 - 12, -48, iw + 24, 98); x.drawImage(im, -iw / 2, -iw * im.height / im.width / 2, iw, iw * im.height / im.width); x.restore(); }) }));
  for (let i = 0; i < 10; i++) for (const s of [-1, 1]) { const z = -(124 + i * 12.5), x = AX + s * 12; put(new THREE.CylinderGeometry(.07, .12, 7.5, 10), M.steel, x, 3.9, z); cube(1.8, .09, .09, M.steel, x - s * .8, 7.5, z); cube(.8, .1, .26, M.head, x - s * 1.5, 7.38, z); for (const r of [0, Math.PI]) put(new THREE.PlaneGeometry(.95, 2.5), bann[i % 3], x - s * .62, 5.1, z + (r ? -.02 : .02), r); cube(1.1, .05, .05, M.steel, x - s * .55, 6.36, z); }

  // ---- main gate on the entrance island: rising slotted pylons, slatted pergolas and the name pillar
  region(AX - .5, -60, () => {
    for (const s of [-1, 1]) within(0, 0, 226, 0, () => {
      const at2 = a => [s * Math.cos(a) * 30, -Math.sin(a) * 30], turn = a => s > 0 ? Math.PI / 2 - a : a - Math.PI / 2;
      [[1.1, 12.5], [.97, 9.6], [.84, 7], [.71, 4.8]].forEach(([a, h]) => { const [x, z] = at2(a); within(x, 0, z, turn(a), () => { const n = h > 8 ? 2 : 1, y0 = 1.6, gap = (h - y0 - 1) / n; for (const q of [-1, 1]) cube(.62, h, 1, M.white, q * .84, 0, 0); cube(1.1, y0, 1, M.white, 0, 0, 0); for (let k = 1; k <= n; k++) cube(1.1, .9, 1, M.white, 0, y0 + gap * k - (k < n ? .45 : 0), 0); cube(2.5, .14, 1.2, M.white, 0, h, 0); }); });
      for (const a of [1.035, .905, .775]) { const [x, z] = at2(a); cube(2.2, 2.3 - (1.035 - a), .4, M.white, x, 0, z, turn(a)); }
      const arc = (r, a0, a1, w, h, y) => { const p = new THREE.Shape(), A = s > 0 ? [a0, a1] : [Math.PI - a1, Math.PI - a0]; p.absarc(0, 0, r, ...A, false); p.absarc(0, 0, r - w, A[1], A[0], true); put(ext(p, h, 24), M.white, 0, y, 0); };
      arc(33.2, -.6, .56, .35, .55, 4.1); arc(30.4, -.6, .56, .35, .55, 4.1); arc(34.4, -.6, .62, .4, 1.5, 0); for (let i = 0; i < 24; i++) { const a = -.58 + i * .049; bit(M.white, 4, .3, .26, s * Math.cos(a) * 31.6, 4.75, -Math.sin(a) * 31.6, s * a); } for (let i = 0; i < 6; i++) { const a = -.56 + i * .22; for (const r of [30.2, 33]) bit(M.white, .5, 4.1, .5, s * Math.cos(a) * r, 2.05, -Math.sin(a) * r, s * a); }
      for (let i = 0; i < 22; i++) bit(M.dark, .05, 1.9, .05, s * (9.2 + i * .2), 1.15, -22.6); for (const y of [.3, 1.2, 2.1]) bit(M.dark, 4.4, .08, .08, s * 11.3, y, -22.6); // sliding gate, standing open
    });
    // (no guard house here: OpenStreetMap maps the real one on the island)
    ground(oval(0, 230, 8, 4.6), M.lawn, .2); ground(ringS(0, 230, 8.4, 5, .5), M.kerb, .22);
    // the pillar: plinth, ledge, then the tall slab carrying the seal and the name in raised metal letters
    const taper = (w0, w1, d0, d1, h) => { const g = boxGeo(1, h, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getY(i) / h + .5; p.setX(i, p.getX(i) * (w0 + (w1 - w0) * k)); p.setZ(i, p.getZ(i) * (d0 + (d1 - d0) * k)); } g.computeVertexNormals(); return g; };
    put(taper(4.5, 4.3, 2.3, 2.15, 6), M.stone, 0, 3, 230); cube(4.75, .35, 2.5, M.stone, 0, 6, 230); put(taper(4, 3.75, 1.75, 1.55, 11.6), M.stone, 0, 12.1, 230); cube(3.9, .2, 1.7, M.stone, 0, 17.9, 230); cube(5.4, .5, 3.2, M.stone, 0, .1, 230);
  });
  { // the seal and the name on both faces of the pillar (placed directly: they are single planes)
    const metal = (map, rough) => new THREE.MeshStandardMaterial({ map, alphaTest: .4, roughness: rough, metalness: .45, envMapIntensity: 1.3 }), sm = metal(sealT, .35), nm = metal(nameT, .4);
    const sH = 2.9 * sealT.image.height / sealT.image.width, nH = 3.35 * nameT.image.height / nameT.image.width, px = AX - .5, pz = -60 - 230;
    for (const q of [1, -1]) for (const [m, w, h, y] of [[sm, 2.9, sH, 14.95], [nm, 3.35, nH, 11.5]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), lean = .1 / 11.6, off = .875 - (y - 6.3) * lean + .02; o.position.set(px, y, pz - q * off); o.rotation.order = 'YXZ'; o.rotation.set(-lean, q > 0 ? Math.PI : 0, 0); o.receiveShadow = true; scene.add(o); }
  }

  // ---- cars in the two car parks either side of the entrance (outlines from OpenStreetMap, via labels.json)
  const prof = (p, w, b = .07) => { const s = new THREE.Shape(p.map(q => new THREE.Vector2(...q))); return new THREE.ExtrudeGeometry(s, { depth: w - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3 }).translate(0, 0, -(w - 2 * b) / 2).rotateY(-Math.PI / 2); };
  const carBody = prof([[-2.05, .32], [2.0, .32], [2.12, .62], [2.02, .86], [1.0, 1.0], [-1.75, 1.02], [-2.1, .92]], 1.72), carCab = prof([[-1.62, 1.0], [.95, 1.0], [.3, 1.44], [-1.05, 1.46]], 1.5, .05), carRoof = prof([[-1.08, 1.44], [.28, 1.42], [.2, 1.49], [-1.0, 1.5]], 1.34, .03), wheel = new THREE.CylinderGeometry(.33, .33, .22, 22).rotateZ(Math.PI / 2), hub = new THREE.CylinderGeometry(.2, .2, .24, 12).rotateZ(Math.PI / 2);
  const paints = [0xf1f1ee, 0xf1f1ee, 0xb9bcc0, 0x24272b, 0x8c1a1c, 0x1f3f72, 0x6d7276].map(c => new THREE.MeshPhysicalMaterial({ color: c, roughness: .35, metalness: .25, clearcoat: 1, clearcoatRoughness: .05 }));
  const car = (x, z, ry) => within(x, .2, z, ry, () => { const p = pick(paints); put(carBody, p); put(carRoof, p); put(carCab, M.glass); for (const a of [-1, 1]) for (const b of [-1.28, 1.3]) { put(wheel, M.rubber, a * .78, .33, b); put(hub, M.steel, a * .79, .33, b); } for (const a of [-1, 1]) { cube(.34, .14, .06, M.head, a * .62, .66, 2.1); cube(.32, .16, .06, M.tail, a * .64, .72, -2.12); } });
  const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  for (const lot of lots) {
    const xs = lot.map(p => p[0]), ys = lot.map(p => p[1]);
    for (let y = Math.min(...ys) + 3; y < Math.max(...ys) - 3; y += 6) for (let x = Math.min(...xs) + 2; x < Math.max(...xs) - 2; x += 2.7) {
      if (![[-1.2, -2.6], [1.2, -2.6], [-1.2, 2.6], [1.2, 2.6]].every(([a, b]) => inside(lot, x + a, y + b)) || rand() < .3) continue;
      car(x, -y, rand() > .5 ? 0 : Math.PI);
    }
  }

  // coconut palms on the plaza lawns, up the avenue and along the road outside the gate
  const frondT = canvasTex(256, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.lineCap = 'round'; for (let i = 0; i < 64; i++) { const u = i / 64, l = Math.sin(Math.min(1, u * 1.15 + .12) * Math.PI) * 30 + 3; for (const s of [-1, 1]) { x.strokeStyle = ['#5f7d33', '#7a9640', '#4c6a2b'][i % 3]; x.lineWidth = 2.6; x.beginPath(); x.moveTo(u * w, h / 2); x.lineTo(u * w + 14, h / 2 + s * l); x.stroke(); } } x.strokeStyle = '#a3a85a'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke(); });
  const fr = [], tk = []; for (let i = 0; i < 22; i++) { const g = new THREE.PlaneGeometry(4.2, 1.15, 7, 2), p = g.attributes.position, lift = i % 2 ? .9 : .35; for (let j = 0; j < p.count; j++) { const u = (p.getX(j) + 2.1) / 4.2, y = p.getY(j); p.setXYZ(j, u * 3.9, lift * Math.sin(u * 2) * 1.6 - u * u * (i % 2 ? 1.6 : 2.6) - Math.abs(y) * .55, y * (1 - u * .25)); } g.rotateY(i * 2.4); g.translate(.35, 9, 0); g.computeVertexNormals(); fr.push(g); } for (let i = 0; i < 9; i++) { const c = new THREE.CylinderGeometry(.17 + (8 - i) * .012, .2 + (8 - i) * .014, 1.02, 10); c.translate(Math.sin(i / 9 * 1.4) * .4, .5 + i, 0); tk.push(c); }
  const palms = [], G = at(AX - .5, -60); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) palms.push(stageAt(s * (33 + i * 6), 74 - i * 5)); for (let i = 0; i < 6; i++) palms.push(G(s * (26 + i * 6), 246 - i)); for (const y of [262, 233, 205, 176, 148]) palms.push([AX + s * 17, -y]); }
  const palmLeaf = std(0xffffff, { map: frondT, alphaTest: .35, side: THREE.DoubleSide, roughness: .6 }), barkT = await tex('/campus3d/ez/bark.webp'); barkT.wrapS = barkT.wrapT = THREE.RepeatWrapping;
  for (const [g, m] of [[mergeGeometries(fr), palmLeaf], [mergeGeometries(tk), std(new THREE.Color(2.4, 2.1, 1.75), { map: barkT })]]) { const o = new THREE.InstancedMesh(g, m, palms.length), d = new THREE.Object3D(); palms.forEach(([x, z], i) => { d.position.set(x, .1, z); d.rotation.set(0, i * 1.7, 0); d.scale.setScalar(.8 + (i * 37 % 10) * .035); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); scene.add(o); }

  kit.flush(scene);
  if (!alive()) throw new Error('left the page');

  /* ---- people */
  const { models } = crowdData, TOP = [0xd6246e, 0xf39a1f, 0x1c8a78, 0x2457a8, 0xf4efe4, 0x8e2430, 0xe9c23b, 0x6a3c92, 0x3a8fc4, 0xc7431f].map(c => new THREE.Color(c).toArray()), people = [], dens = lite ? .28 : 1;
  const person = (x, z, ry, clip, o = {}) => { const m = models[people.length * 7 % 10 ^ 0] ?? pick(models), c = m.clips[clip]; const p = { model: m, clip: c, x, z, ry, y: .02, phase: rand() * c.count, rate: .9 + rand() * .2, size: .95 + rand() * .08, tint: rand() > .4 ? pick(TOP) : [-1, 0, 0], ...o }; people.push(p); return p; };
  const path = (x0, z0, x1, z1, clip, off, o = {}) => { const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, p = person(x0, z0, Math.atan2(dx, dz), clip, o), sp = p.clip.speed * p.rate * p.size; p.move = t => { const d = (off + t * sp) % L; p.x = x0 + dx * d; p.z = z0 + dz * d; }; p.move(0); return p; };
  // the audience on the plaza lawns, a shoulder's width apart, facing the stage
  const P = stageAt, spots = [];
  for (let i = 0, tries = 0; i < 400 * dens && tries < 12000; tries++) { const x = (rand() - .5) * 44, z = 50.6 + rand() ** 1.5 * 23; if (((x / 25) ** 2 + ((z - 48) / 29) ** 2) > 1 || Math.hypot(x, z - 77) < 3) continue; if (spots.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < .95)) continue; spots.push([x, z]); const [X, Z] = P(x, z); person(X, Z, Math.atan2(-x * .6, 36 - z) + Math.PI + (rand() - .5) * .3, pick(['dance', 'dance2', 'cheer', 'cheer', 'clap', 'idle', 'dance']), { y: .22 }); }
  // performers on the deck
  for (let i = 0; i < 7; i++) { const [X, Z] = P(-7.5 + i * 2.5, 41.4 + (i % 2) * 1.4); person(X, Z, Math.PI, i % 2 ? 'dance' : 'dance2', { y: 1.78, tint: TOP[i % 2 ? 0 : 1], rate: 1 }); }
  // the Vasudaikam rally comes down the avenue towards the stage in loose rows, flags up
  const walkers = [], N0 = -246, N1 = -100, LEN = N0 - N1;
  for (let i = 0; i < 234 * dens; i++) { const r = Math.floor(i / 6), x = AX + (i % 6 - 2.5) * 1.9 + (rand() - .5) * .7; walkers.push(path(x, N0, x, N1, 'stroll', (r * 2.85 / dens + rand() * 1.1) % -LEN, { tint: TOP[(r * 3 + (i % 2)) % 10], rate: 1 })); }
  for (let i = 0; i < 46 * dens; i++) { const s = i % 2 ? 1 : -1, u = rand() > .5, x = AX + s * (10 + rand() * 1.4); path(x, u ? N1 : N0, x, u ? N0 : N1, rand() > .5 ? 'walk' : 'stroll', rand() * -LEN, { y: .18 }); }
  // around the fountain and the marquees
  for (let i = 0; i < 26 * dens; i++) { const s = i % 2 ? 1 : -1, r = i % 4 > 1, w = (i % 3 - 1) * 1.1, a = P(s * 17 + w, 30.6 - w), b = P(s * 52 + w, 45.4 - w); path(...(r ? a : b), ...(r ? b : a), 'walk', i * 5.3, { y: .2 }); }
  for (let i = 0; i < 22 * dens; i++) { const s = i % 2 ? 1 : -1, [X, Z] = P(s * (9.5 + rand() * 14), 26 + rand() * 4); person(X, Z, rand() * 6, 'idle', { y: .22 }); }
  for (let i = 0; i < 26 * dens; i++) { const s = i % 2 ? 1 : -1, t = [[-46, 50], [-41, 57], [-35, 63], [-52, 43]][i % 4], [X, Z] = P(s * -t[0] + (rand() - .5) * 3, t[1] + 2.2 + rand() * 1.6); person(X, Z, (rand() - .5), 'idle', { y: .18 }); }
  // at the courts west of the Central Block and outside the academic blocks
  for (let i = 0; i < 18 * dens; i++) person(-137 + Math.cos(i * 2.4) * (9 + i * .9), 29 + Math.sin(i * 2.4) * (8 + i * .6), rand() * 6, pick(['idle', 'clap', 'idle']), { tint: TOP[i % 2 ? 3 : 4] });
  for (let i = 0; i < 16 * dens; i++) person(-120 + rand() * 10, 16 + rand() * 10, rand() * 6, pick(['idle', 'dance2']), { tint: TOP[i % 4 > 1 ? 0 : 8] });
  for (const s of [-1, 1]) for (let i = 0; i < 14 * dens; i++) person(AX + s * (40 + rand() * 30), -(122 + rand() * 18), rand() * 6, 'idle', { y: .1 });

  // flags carried in the rally
  const uT = { value: 0 }, tc = new THREE.Color(), dm = new THREE.Object3D(), FL = Math.min(24, walkers.length), flagG = new THREE.PlaneGeometry(1.35, .85, 8, 2).translate(.69, 0, 0), flagM = std(0xffffff, { side: THREE.DoubleSide }), flags = new THREE.InstancedMesh(flagG, flagM, FL), poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(.018, .018, 2.9, 6), M.kerb, FL);
  flagM.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.z += sin(uT * 6. - position.x * 3.4 + instanceMatrix[3].x * 3.) * .14 * position.x; transformed.y -= position.x * .08;'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .5;'); };
  flags.frustumCulled = poles.frustumCulled = false; for (let i = 0; i < FL; i++) flags.setColorAt(i, tc.setRGB(...TOP[i % 10])); scene.add(flags, poles);

  // the bodies and their motion (the largest download) come after the campus is on screen
  let crowd = { update() {} };
  const ready = (async () => {
    const buf = await unpack(grab(U + 'people.bin'));
    await fillCrowd(crowdData, buf, U, u => tex(u)); if (!alive()) return;
    const c = makeCrowd(scene, crowdData, people, sun); c.reach = lite ? 90 : 260; c.detail = lite ? 18 : 60; crowd = c;
  })().catch(e => console.warn('crowd unavailable', e));

  return {
    ready,
    update(t, cam) {
      uT.value = t; crowd.update(t, cam); ledM.color.setScalar(1.05 + Math.sin(t * 5) * .05);
      for (let i = 0; i < FL; i++) { const p = walkers[Math.floor(i * walkers.length / FL)]; dm.position.set(p.x - .32, 1.95, p.z - .2); dm.updateMatrix(); poles.setMatrixAt(i, dm.matrix); dm.position.y = 2.85; dm.updateMatrix(); flags.setMatrixAt(i, dm.matrix); }
      flags.instanceMatrix.needsUpdate = poles.instanceMatrix.needsUpdate = true;
      if (cam.position.distanceTo(tri.position) < 400) { for (let i = 0; i < tp.count; i++) tp.setZ(i, Math.sin(t * 3.4 - tx[i * 3] * .9 + tx[i * 3 + 1] * .3) * .07 * tx[i * 3]); tp.needsUpdate = true; tri.geometry.computeVertexNormals(); }
    },
  };
}
