import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { unpack, crowdModels, fillCrowd, makeCrowd } from './crowd.js';
import { makeKit } from './kit.js';
import { makeBody } from './body.js';
import { buildStage, fenced, DECK, TIP, DESK } from './stage.js';
import { makeField } from './audience.js';
import { VIDEOS } from './data.js';
import { grab } from './grab.js';
import { clearOfWalkways, SHED } from './real.js';

/* VITopia on the real campus: the main stage and its crowd on the sports ground by the ladies' hostels,
   the Vasudaikam rally coming down the avenue under festival banners, marquees and the national flag on the plaza
   in front of the Central Block,
   the fountain, the main gate with the name pillar on the entrance island, and cars in the two car parks.
   Units are metres: x east, y up, z south; the avenue runs
   north along x = -3.5. Much of it was first drawn for the earlier campus model, whose avenue pointed
   the other way, so those parts are placed with a half turn (see region()). People: Microsoft Rocketbox (MIT). */

const AX = -3.5;                                      // avenue centre line
// the middle of the stage's back edge: it faces north from here, and the audience fans out before it, on the big red ground west of
// the ladies' hostels (OpenStreetMap's "Sports Triangle 2", x east and y north): behind the three small houses by the road, with the
// two-storey building at the stage's back
export const STAGE = [-374, 246];
const GROUND = [[-450.9, -48], [-452.3, -115.9], [-443.6, -126.2], [-442.5, -137.5], [-452.2, -141.8], [-452.6, -283.7], [-411.7, -283], [-381.4, -253.1], [-345.4, -290.7], [-260.8, -202.9], [-320.6, -145], [-301.7, -125.4], [-401.1, -29.4]];
// where the eye of "In the crowd" is, in the stage's metres: nobody stands on it
export const EYE = [10, 3.1, 69];
// the stalls along the front of Food Street: [x, z] of each, and the way they face
export const STALLS = Array.from({ length: 6 }, (_, i) => [-90.6 - i * 5.7, 48.6 + i * 6.12]), STALL_TURN = Math.atan2(-.732, -.681);
export const FEST_MARKS = { stage: [STAGE[0], 25, STAGE[1] - 19], vasudaikam: [AX, 13, -182] };
// keep trees off the festival ground
export const clearOfTrees = (x, y) => !((x > -62 && x < 58 && y > 38 && y < 118) || (x > -24 && x < 16 && y > 112 && y < 305) || (x > -48 && x < 42 && y > 238 && y < 312) || (x > -40 && x < 34 && y > -6 && y < 40) || (x > -456 && x < -258 && y > -292 && y < -28)) && clearOfWalkways(x, y);

// is a place in the stage's own metres on the ground, and 4 m or more from its edges?
const onGround = (x, z) => { const X = STAGE[0] - x, Y = z - STAGE[1]; let c = false; for (let i = 0, j = GROUND.length - 1; i < GROUND.length; j = i++) { const [a, b] = GROUND[i], [p, q] = GROUND[j], dx = p - a, dy = q - b, t = Math.max(0, Math.min(1, ((X - a) * dx + (Y - b) * dy) / (dx * dx + dy * dy))); if (Math.hypot(X - a - t * dx, Y - b - t * dy) < 4) return false; if ((b > Y) !== (q > Y) && X < dx * (Y - b) / dy + a) c = !c; } return c; };

export async function buildFestival(scene, { lite, sun, aniso, alive, lots = [] }) {
  const U = lite && 'DecompressionStream' in window ? '/campus3d/people/m/' : '/campus3d/people/';
  let seed = 4242; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rand() * a.length)];
  const tl = new THREE.TextureLoader(), tex = async u => { const src = URL.createObjectURL(await grab(u)), t = await tl.loadAsync(src); URL.revokeObjectURL(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const [meta, led, mark, sealT, nameT] = await Promise.all([grab(U + 'people.json').then(b => b.text()).then(JSON.parse), tex('/art/poster.webp'), tex('/art/mark-2027.webp'), tex(U + 'seal.webp'), tex(U + 'name.webp')]);
  const crowdData = crowdModels(meta, lite && !U.endsWith('/m/'));

  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
  const M = {
    white: std(0xf7f5ef), cream: std(0xeed9ba), conc: std(0x9d9b96), kerb: std(0xd9d5cc), stone: std(0xd9ceb6, { roughness: .85 }), lawn: std(0x6f8f3e, { roughness: 1 }),
    glass: std(0x4d6e88, { roughness: .07, metalness: .72, envMapIntensity: 1.7, emissive: 0x16293a, emissiveIntensity: .55 }), cbGlass: std(0x34424f, { roughness: .08, metalness: .68, envMapIntensity: 1.55 }),
    steel: std(0x9a9ea3, { roughness: .4, metalness: .8 }), dark: std(0x17181b, { roughness: .6 }), gold: std(0xd9a53a, { roughness: .25, metalness: .9 }),
    rubber: std(0x141414, { roughness: .95 }), tail: std(0x8e1010, { roughness: .3 }), head: std(0xffffff, { roughness: .1, metalness: .3 }),
  };
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

  const kit = makeKit(), { put, within, region, boxGeo, cube, ground, ext, bit, noShadow } = kit, at = (tx, tz) => (x, z) => [tx - x, tz - z];
  const oval = (x, z, rx, rz) => new THREE.Shape().absellipse(x, -z, rx, rz, 0, Math.PI * 2);
  const ringS = (x, z, rx, rz, t) => { const s = oval(x, z, rx, rz); s.holes.push(new THREE.Path().absellipse(x, -z, rx - t, rz - t, 0, Math.PI * 2)); return s; };

  // ---- fountain between four leaning white blades, at the mapped fountain in front of the Central Block
  region(-2.5, -35, () => {
    for (const s of [-1, 1]) for (const [x, z, h] of [[7.4, 4.2, 8], [6.2, -2.6, 8.6]]) { const sh = new THREE.Shape([[-.95, 0], [.95, 0], [.95, h], [-.95, h - .9]].map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(sh, { depth: .8, bevelEnabled: false }).translate(0, 0, -.4); put(g, M.white, s * x, .1, z, s > 0 ? 0 : Math.PI, 0, -.2); }
    const jetM = std(0xffffff, { transparent: true, opacity: .34, roughness: .3, depthWrite: false }); noShadow.add(jetM); for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 8, c = i === 8, h = c ? 3.6 : 1.7; put(new THREE.ConeGeometry(c ? .26 : .13, h, 10, 1, true), jetM, c ? 0 : Math.cos(a) * 4, .34 + h / 2, 1 + (c ? 0 : Math.sin(a) * 2.2)); }
  });

  // ---- the main stage on the sports ground
  const PZ = -18, plazaAt = at(AX, PZ), stageAt = at(...STAGE), stage = buildStage({ scene, kit, M, std, led, canvasTex, origin: STAGE, lite }), ledM = stage.wall;
  region(AX, PZ, () => {
    // marquees round the plaza lawns
    const tent = (x, z, c) => { const m = std(c, { side: THREE.DoubleSide, roughness: .7 }); for (const a of [-1, 1]) for (const b of [-1, 1]) put(new THREE.CylinderGeometry(.05, .05, 2.6, 8), M.steel, x + a * 1.9, 1.3, z + b * 1.9); put(new THREE.ConeGeometry(2.85, 1.5, 4, 1, true).rotateY(Math.PI / 4), m, x, 3.3, z); for (const [a, b, r] of [[0, 2, 0], [0, -2, 0], [2, 0, Math.PI / 2], [-2, 0, Math.PI / 2]]) put(new THREE.PlaneGeometry(4, .45), m, x + a, 2.4, z + b, r); cube(3.2, .95, .8, M.kerb, x, .15, z + 1); };
    [[-46, 50, 0xe8347f], [-41, 57, 0xf2f0ea], [-35, 63, 0xf08a24], [46, 50, 0xf08a24], [41, 57, 0xf2f0ea], [35, 63, 0x2b7fa8], [-52, 43, 0x2b7fa8], [52, 43, 0xe8347f]].forEach(a => tent(...a));
    // India's flag
    put(new THREE.CylinderGeometry(.11, .22, 30, 16), M.white, 0, 15, 77); for (const [r, y] of [[.34, 30.1], [.46, 30.5], [.26, 31], [.12, 31.4]]) put(new THREE.SphereGeometry(r, 16, 12), M.gold, 0, y, 77);
  });
  if (VIDEOS.stage) { const v = Object.assign(document.createElement('video'), { src: VIDEOS.stage, muted: true, loop: true, playsInline: true, crossOrigin: 'anonymous' }); v.addEventListener('playing', () => { const vt = new THREE.VideoTexture(v); vt.colorSpace = THREE.SRGBColorSpace; ledM.map = vt; ledM.needsUpdate = true; }, { once: true }); v.play().catch(() => {}); }
  const [fx, fz] = plazaAt(0, 77), tri = new THREE.Mesh(new THREE.PlaneGeometry(9, 6, 24, 4).translate(4.5, 0, 0), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8, map: canvasTex(480, 320, x => { x.fillStyle = '#ff9933'; x.fillRect(0, 0, 480, 107); x.fillStyle = '#fff'; x.fillRect(0, 107, 480, 106); x.fillStyle = '#138808'; x.fillRect(0, 213, 480, 107); x.strokeStyle = '#000080'; x.lineWidth = 4; x.beginPath(); x.arc(240, 160, 44, 0, 7); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; x.moveTo(240, 160); x.lineTo(240 + Math.cos(a) * 44, 160 + Math.sin(a) * 44); } x.stroke(); }) }));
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
    put(taper(4.5, 4.3, 2.3, 2.15, 6), M.stone, 0, 3, 230); cube(4.75, .35, 2.5, M.stone, 0, 6, 230);
    { const slab = new THREE.Shape([[-2, 0], [2, 0], [1.875, 11.6], [-1.875, 11.6]].map(q => new THREE.Vector2(...q))); slab.holes.push(new THREE.Path([[-1.05, 9.1], [-1.05, 10.9], [1.05, 10.9], [1.05, 9.1]].map(q => new THREE.Vector2(...q)))); const g = new THREE.ExtrudeGeometry(slab, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1.75 - .2 * p.getY(i) / 11.6)); g.computeVertexNormals(); put(g, M.stone, 0, 6.3, 230); } cube(3.9, .2, 1.7, M.stone, 0, 17.9, 230); cube(5.4, .5, 3.2, M.stone, 0, .1, 230);   // with the open window at its top
  });
  { // the seal and the name on both faces of the pillar (placed directly: they are single planes)
    const metal = (map, rough) => new THREE.MeshStandardMaterial({ map, alphaTest: .4, roughness: rough, metalness: .45, envMapIntensity: 1.3 }), sm = metal(sealT, .35), nm = metal(nameT, .4);
    const sH = 2.9 * sealT.image.height / sealT.image.width, nH = 3.35 * nameT.image.height / nameT.image.width, px = AX - .5, pz = -60 - 230;
    for (const q of [1, -1]) for (const [m, w, h, y] of [[sm, 2.9, sH, 13.35], [nm, 3.35, nH, 10.1]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), lean = .1 / 11.6, off = .875 - (y - 6.3) * lean + .02; o.position.set(px, y, pz - q * off); o.rotation.order = 'YXZ'; o.rotation.set(-lean, q > 0 ? Math.PI : 0, 0); o.receiveShadow = true; scene.add(o); }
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
  const palms = [], G = at(AX - .5, -60); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) palms.push(plazaAt(s * (33 + i * 6), 74 - i * 5)); for (let i = 0; i < 6; i++) palms.push(G(s * (26 + i * 6), 246 - i)); for (const y of [262, 233, 205, 176, 148]) palms.push([AX + s * 20.5, -y]); for (let i = 0; i < 6; i++) palms.push([-3 + s * (36 + i * 5.6), -45 - (i % 2) * .8]); }
  const palmLeaf = std(0xffffff, { map: frondT, alphaTest: .35, side: THREE.DoubleSide, roughness: .6 }), barkT = await tex('/campus3d/ez/bark.webp'); barkT.wrapS = barkT.wrapT = THREE.RepeatWrapping;
  for (const [g, m] of [[mergeGeometries(fr), palmLeaf], [mergeGeometries(tk), std(new THREE.Color(2.4, 2.1, 1.75), { map: barkT })]]) { const o = new THREE.InstancedMesh(g, m, palms.length), d = new THREE.Object3D(); palms.forEach(([x, z], i) => { d.position.set(x, .1, z); d.rotation.set(0, i * 1.7, 0); d.scale.setScalar(.8 + (i * 37 % 10) * .035); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); scene.add(o); }

  // ---- Food Street: stalls with striped awnings, counters and strings of lamps along its front, and its name over them
  { const [sx, sz] = STALLS[0], [ex, ez] = STALLS[5], bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd08a).multiplyScalar(1.5), toneMapped: false }); noShadow.add(bulb);
    const awn = ['#e8347f', '#f08a24', '#1c8a78'].map(c => std(0xffffff, { side: THREE.DoubleSide, map: canvasTex(256, 64, (x, w, h) => { for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? '#fff6e6' : c; x.fillRect(i * w / 10, 0, w / 10 + 1, h); } }) })), pots = [0xd9a53a, 0xc7431f, 0xf4efe4, 0x6f8f3e].map(c => std(c, { roughness: .5 }));
    STALLS.forEach(([x, z], i) => within(x, .02, z, STALL_TURN, () => { for (const a of [-2.3, 2.3]) for (const [b, h] of [[-1.1, 3.1], [1.3, 2.5]]) cube(.09, h, .09, M.steel, a, 0, b); put(new THREE.PlaneGeometry(5.1, 3.05), awn[i % 3], 0, 2.82, .12, 0, -Math.PI / 2 + .24); put(new THREE.PlaneGeometry(5.1, .42), awn[i % 3], 0, 2.24, 1.6);
      cube(4.5, .95, .8, M.white, 0, 0, .7); cube(4.7, .07, 1, M.cream, 0, .95, .7); for (let k = 0; k < 4; k++) put(new THREE.CylinderGeometry(.2, .16, .22, 14), pots[(k + i) % 4], -1.6 + k * 1.05, 1.13, .65); for (let k = 0; k < 7; k++) put(new THREE.SphereGeometry(.065, 8, 6), bulb, -2.3 + k * .77, 2 - Math.sin(k / 6 * Math.PI) * .16, 1.62); }));
    // the sign on the shed's gable (real.js): pale script on a dark board
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(13, 3), new THREE.MeshStandardMaterial({ roughness: .6, emissive: 0xffffff, emissiveIntensity: .25, map: canvasTex(1024, 236, (x, w, h) => { x.fillStyle = '#4a4650'; x.fillRect(0, 0, w, h); x.strokeStyle = '#77727e'; x.lineWidth = 8; x.strokeRect(5, 5, w - 10, h - 10); x.fillStyle = '#efe9ff'; x.font = "italic 700 150px 'Brush Script MT', 'Segoe Script', 'Snell Roundhand', 'Dancing Script', cursive, Georgia, serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Food Street', w / 2, h / 2 + 6, w - 90); }) })), out = SHED.d / 2 + .55; sign.material.emissiveMap = sign.material.map; sign.position.set(SHED.at[0] + Math.sin(SHED.turn) * out, 6.3, SHED.at[1] + Math.cos(SHED.turn) * out); sign.rotation.y = SHED.turn; scene.add(sign); }

  kit.flush(scene);
  if (!alive()) throw new Error('left the page');

  /* ---- people */
  const { models } = crowdData, TOP = [0xd6246e, 0xf39a1f, 0x1c8a78, 0x2457a8, 0xf4efe4, 0x8e2430, 0xe9c23b, 0x6a3c92, 0x3a8fc4, 0xc7431f].map(c => new THREE.Color(c).toArray()), people = [], dens = lite ? .28 : 1;
  const person = (x, z, ry, clip, o = {}) => { const m = models[people.length * 7 % 10 ^ 0] ?? pick(models), c = m.clips[clip]; const p = { model: m, clip: c, x, z, ry, y: .02, phase: rand() * c.count, rate: .9 + rand() * .2, size: .95 + rand() * .08, tint: rand() > .4 ? pick(TOP) : [-1, 0, 0], ...o }; people.push(p); return p; };
  const path = (x0, z0, x1, z1, clip, off, o = {}) => { const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, p = person(x0, z0, Math.atan2(dx, dz), clip, o), sp = p.clip.speed * p.rate * p.size; p.move = t => { const d = (off + t * sp) % L; p.x = x0 + dx * d; p.z = z0 + dz * d; }; p.move(0); return p; };
  // the audience: rows about a metre apart, shoulder to shoulder by the runway and looser towards the edges of the ground
  const P = plazaAt, spots = [], S1 = lite ? 1.12 : .92;
  for (let z = 23.8; z < 119; z += S1 * 1.06) for (let x = -84; x < 84; x += S1) {
    const a = x + (rand() - .5) * .5, b = z + (rand() - .5) * .44, far = Math.hypot(a / 78, Math.max(0, b - 30) / 90); if (rand() > 1.32 - far * 1.25 || (b < 34 && Math.abs(a) > 30 + (b - 23.8) * 2.4) || Math.abs(Math.abs(a) - 34) < 2 && Math.abs(b - 64) < 2 || Math.hypot(a - EYE[0], b - EYE[2]) < 1.5 || fenced(a, b) || !onGround(a, b)) continue;
    spots.push([a, b, far]);
  }
  const mood = { 0: ['idle', 'clap'], 1: ['dance', 'dance2'], 2: ['cheer', 'dance'] };
  const audience = spots.map(([a, b, far]) => { const [x, z] = stageAt(a, b), [tx2, tz2] = stageAt(0, b < TIP ? Math.max(12, b - 9) : 38), m = rand() < .4 - far * .25 ? 2 : rand() < .62 ? 1 : 0, who = Math.floor(rand() * 1e4), model = crowdData.models[who % crowdData.models.length], clip = model.clips[pick(mood[m])], tint = rand() > .12 ? pick(TOP) : [.62, .62, .6]; return { x, z, y: .1, ry: Math.atan2(tx2 - x, tz2 - z) + (rand() - .5) * .3, size: .94 + rand() * .1, tint, phase: rand() * clip.count, rate: .9 + rand() * .2, tone: rand(), mood: m, who, clip }; });
  const field = makeField(scene, audience, sun, lite);
  // on the stage: a band, dancers across the deck, and the singers out on the runway's platform
  const act = (x, z, clip, o) => { const [X, Z] = stageAt(x, z); person(X, Z, Math.PI, clip, { y: DECK, rate: 1, ...o }); };
  act(0, 4.7, 'idle', { y: DECK + .6 }); for (const s of [-1, 1]) { act(s * 8.5, 7.7, 'clap'); act(s * 5, 12.9, 'dance2'); act(s * 14.5, 8, 'idle'); }
  for (let i = 0; i < 10; i++) act(-20.25 + i * 4.5, 14.6 + (i % 2) * 1.2, i % 2 ? 'dance' : 'dance2', { tint: TOP[i % 2 ? 0 : 1] }); for (const [x, z, c] of [[0, TIP - 1.8, 'cheer'], [-4.6, TIP - 2.6, 'dance'], [4.6, TIP - 2.6, 'dance'], [0, 29, 'clap']]) act(x, z, c, { tint: TOP[x ? 0 : 4] });
  for (const x of [-2, .6, 2.6]) { const [X, Z] = stageAt(x, DESK + .6); person(X, Z, 0, 'idle', { y: .5 }); }
  // the Vasudaikam rally comes down the avenue towards the flag in loose rows, flags up
  const walkers = [], N0 = -246, N1 = -157, LEN = N0 - N1;
  for (let i = 0; i < 234 * dens; i++) { const r = Math.floor(i / 6), x = AX + (i % 6 - 2.5) * 1.9 + (rand() - .5) * .7; walkers.push(path(x, N0, x, N1, 'stroll', (r * 2.28 / dens + rand() * 1.1) % -LEN, { tint: TOP[(r * 3 + (i % 2)) % 10], rate: 1 })); }
  for (let i = 0; i < 46 * dens; i++) { const s = i % 2 ? 1 : -1, u = rand() > .5, x = AX + s * (10 + rand() * 1.4); path(x, u ? N1 : N0, x, u ? N0 : N1, rand() > .5 ? 'walk' : 'stroll', rand() * -LEN, { y: .18 }); }
  // dancers in a ring on the red carpet
  for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; person(AX + Math.cos(a) * 6.2, -134 + Math.sin(a) * 6.2, -a - Math.PI / 2, i % 2 ? 'dance' : 'dance2', { y: .2, tint: TOP[i % 2 ? 0 : 1] }); }
  // around the fountain and the marquees
  for (let i = 0; i < 26 * dens; i++) { const s = i % 2 ? 1 : -1, r = i % 4 > 1, w = (i % 3 - 1) * 1.1, a = P(s * 17 + w, 30.6 - w), b = P(s * 52 + w, 45.4 - w); path(...(r ? a : b), ...(r ? b : a), 'walk', i * 5.3, { y: .2 }); }
  for (let i = 0; i < 22 * dens; i++) { const s = i % 2 ? 1 : -1, [X, Z] = P(s * (9.5 + rand() * 14), 26 + rand() * 4); person(X, Z, rand() * 6, 'idle', { y: .22 }); }
  for (let i = 0; i < 26 * dens; i++) { const s = i % 2 ? 1 : -1, t = [[-46, 50], [-41, 57], [-35, 63], [-52, 43]][i % 4], [X, Z] = P(s * -t[0] + (rand() - .5) * 3, t[1] + 2.2 + rand() * 1.6); person(X, Z, (rand() - .5), 'idle', { y: .18 }); }
  // at the courts west of the Central Block and outside the academic blocks
  for (let i = 0; i < 18 * dens; i++) person(-137 + Math.cos(i * 2.4) * (9 + i * .9), 29 + Math.sin(i * 2.4) * (8 + i * .6), rand() * 6, pick(['idle', 'clap', 'idle']), { tint: TOP[i % 2 ? 3 : 4] });
  for (let i = 0; i < 16 * dens; i++) person(-120 + rand() * 10, 16 + rand() * 10, rand() * 6, pick(['idle', 'dance2']), { tint: TOP[i % 4 > 1 ? 0 : 8] });
  // at the stalls of Food Street: someone behind each counter, others in front
  STALLS.forEach(([x, z], i) => { person(x + .2, z + .2, STALL_TURN, i % 2 ? 'idle' : 'clap', { tint: TOP[4] }); for (let k = 0; k < (lite ? 2 : 4); k++) { const a = (rand() - .5) * 4.6, b = 2.5 + rand() * 1.8; person(x - .732 * b + .681 * a, z - .681 * b - .732 * a, STALL_TURN + Math.PI + (rand() - .5), 'idle'); } });
  for (const s of [-1, 1]) for (let i = 0; i < 14 * dens; i++) person(AX + s * (40 + rand() * 30), -(122 + rand() * 18), rand() * 6, 'idle', { y: .1 });

  // two visitors, of whom one is you when the campus is walked (walk.js); out of sight until then
  const me = [true, false].map(f => { const m = models.find(q => q.female === f) ?? models[0], p = { model: m, clip: m.clips.idle, x: 0, z: 0, y: 0, ry: 0, phase: 0, rate: 0, size: 1, tint: new THREE.Color(f ? 0xff9f1c : 0x14b8a6).toArray(), off: true }; people.push(p); return p; });

  // flags carried in the rally
  const uT = { value: 0 }, tc = new THREE.Color(), dm = new THREE.Object3D(), FL = Math.min(24, walkers.length), flagG = new THREE.PlaneGeometry(1.35, .85, 8, 2).translate(.69, 0, 0), flagM = std(0xffffff, { side: THREE.DoubleSide }), flags = new THREE.InstancedMesh(flagG, flagM, FL), poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(.018, .018, 2.9, 6), M.kerb, FL);
  flagM.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.z += sin(uT * 6. - position.x * 3.4 + instanceMatrix[3].x * 3.) * .14 * position.x; transformed.y -= position.x * .08;'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .5;'); };
  flags.frustumCulled = poles.frustumCulled = false; for (let i = 0; i < FL; i++) flags.setColorAt(i, tc.setRGB(...TOP[i % 10])); scene.add(flags, poles);

  // the bodies and their motion (the largest download) come after the campus is on screen
  let crowd = { update() {} };
  const ready = (async () => {
    await null;
    const buf = await unpack(grab(U + 'people.bin'));
    await fillCrowd(crowdData, buf, U, u => tex(u)); if (!alive()) return;
    for (const p of me) { p.body = makeBody(p.model); p.model = p.body.model; p.clip = p.body.clip; }
    const c = makeCrowd(scene, crowdData, people, sun, field, lite ? 110 : 520); c.reach = lite ? 45 : 80; c.detail = lite ? 12 : 22; c.simple = lite ? 38 : 60; c.field = lite ? 40 : 70; c.floor = api.floor; crowd = c;
  })().catch(e => console.warn('crowd unavailable', e));

  const api = {
    floor: null, ready, me, M, scale: 1,   // scale: how far off things keep their full detail (campus.js lowers it on a slow device)
    get crowd() { return crowd; },
    update(t, cam) {
      uT.value = t; field.update(t, cam, api.scale); crowd.scale = api.scale; stage.update(t); crowd.update(t, cam);
      for (let i = 0; i < FL; i++) { const p = walkers[Math.floor(i * walkers.length / FL)]; const hide = crowd.you && Math.hypot(p.x - cam.position.x, p.z - cam.position.z) < 9 ? 60 : 0; dm.position.set(p.x - .32, 1.95 + .1 - hide, p.z - .2); dm.updateMatrix(); poles.setMatrixAt(i, dm.matrix); dm.position.y = 2.95 - hide; dm.updateMatrix(); flags.setMatrixAt(i, dm.matrix); }
      flags.instanceMatrix.needsUpdate = poles.instanceMatrix.needsUpdate = true;
      if (cam.position.distanceTo(tri.position) < 400) { for (let i = 0; i < tp.count; i++) tp.setZ(i, Math.sin(t * 3.4 - tx[i * 3] * .9 + tx[i * 3 + 1] * .3) * .07 * tx[i * 3]); tp.needsUpdate = true; tri.geometry.computeVertexNormals(); }
    },
  };
  return api;
}
