import * as THREE from 'three';
import gsap from 'gsap';
import './walk.css';
import { walkways, lights } from './real.js';
import { AREA, makeGrid, measure } from './walkmap.js';
import { STAGE, STALLS, STALL_TURN } from './festival.js';
import { makeDrone, DECK } from './drone.js';
import { fenced, TIP } from './stage.js';

/* Walk the campus: you are one of the festival's people, seen from behind. Walk with a thumb stick, the keys or a tap on the
   ground, or ride a hover board; the guide knows the shortest way along the roads and shows it as a trail of light; people step
   aside; walls are solid; the eleven places of the map are there to be found; the sun can be sent down; and a photo can be taken.
   x east, y up, z south, in metres. A direction is an angle: 0 looks south, along +z. */

const AX = -3.5, S = (x, z) => [STAGE[0] - x, STAGE[1] - z];
// where to stand for each place, and what to look at from there
const SPOTS = {
  gate: { at: [0, -246], look: [-4, 9, -290] }, parade: { at: [3.5, -190], look: [-4, 3, -140] }, central: { at: [6, -78], look: [-2, 15, 0] }, entrance: { at: [15, -25], look: [-5, 10, 5] },
  academic: { at: [63, -152], look: [112, 11, -158] }, hostels: { at: [112, 62], look: [190, 24, 42] }, food: { at: [-117, 56], look: [-97, 3, 66] }, sports: { at: [-148, 41], look: [-134, 1, 27] },
  ladies: { at: [-240, 184], look: [-186, 22, 200] }, crowd: { at: S(10, 68), look: [STAGE[0], 9, STAGE[1] - 6] }, stage: { at: S(-27, 33), look: [STAGE[0] - 4, 9, STAGE[1] - 8] },
};
const ORDER = ['gate', 'parade', 'central', 'entrance', 'academic', 'hostels', 'food', 'sports', 'ladies', 'crowd', 'stage'];   // the round tour
const FOUND = new Set();   // kept until the page is closed
const WALK = 1.3, RIDE = 9.5, HOVER = .62, HIGH = 72, STEP = 14, ease = v => (v = Math.max(0, Math.min(1, v))) * v * (3 - 2 * v), TAU = Math.PI * 2, turnTo = (a, b) => ((b - a) % TAU + TAU * 1.5) % TAU - Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = { up: svg('M12 19V5M6 11l6-6 6 6'), down: svg('M12 5v14M6 13l6 6 6-6'), ride: svg('M5 17h14M2.5 13.5h6M15.5 13.5h6M5.5 13.5V17M18.5 13.5V17M10 17l1-3.500 1-3 2.500 3 .5 3.500M9 9.500l3 1 3-1.500M12 7a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600M8 20.500h8'), dance: svg('M9 18V6l10-2v11M9 18a2.500 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M19 15a2.500 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0'), evening: svg('M20 14.500A8.500 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5'), photo: svg('M4 8h3l2-3h6l2 3h3v11H4zM12 16.500a3.500 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7'), leave: svg('M6 6l12 12M18 6L6 18'), tick: svg('M5 12.500l4.500 4.500L19 7.5') };

// the campus as a grid to walk on, made once from the model's own roofs, roads and water
function survey(w) {
  const G = makeGrid(), tris = { roof: [], road: [], pave: [], water: [] };
  w.root.traverse(o => {
    if (!o.isMesh) return; const n = o.material.name, k = n.startsWith('roof') ? 'roof' : n === 'asphalt' || n === 'dirt' ? 'road' : n === 'paving' ? 'pave' : n === 'water' ? 'water' : ''; if (!k) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index, c = ix ? ix.count : p.count, at = i => { const v = ix ? ix.getX(i) : i; return [p.getX(v), p.getZ(v), p.getY(v)]; };
    for (let i = 0; i < c; i += 3) { const t = [at(i), at(i + 1), at(i + 2)]; if (t[0][2] < -1 || t.every(([x]) => x < AREA.x0 - 60) || t.every(([, z]) => z > AREA.z0 + AREA.h + 60)) continue; tris[k].push(t); if (k === 'roof') G.roof(...t, Math.max(t[0][2], t[1][2], t[2][2])); G.poly(t, { roof: 3, road: 1, pave: 1, water: 2 }[k]); }
  });
  const box = (x0, z0, x1, z1, v, f = q => q) => G.poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(q => f(q)), v), s = q => S(...q);
  // the stage, its screens and loudspeaker towers, and the ground its fences close off
  box(-27, -2, 27, 20, 3, s); for (const a of [-1, 1]) { box(a * 30.5, 5, a * 45, 14, 3, s); box(a * 32, 62, a * 36, 66, 2, s); }
  for (let x = -31; x <= 31; x++) for (let z = 18; z < 84; z++) if (fenced(x, z) && (z >= 23.6 || Math.abs(x) <= 31)) { const [X, Z] = S(x, z); box(X - .5, Z - .5, X + .5, Z + .5, 2); }
  // on the plaza and the avenue: the fountain and its blades, the flag, the marquees' tables and the lamp posts
  G.disc(-2.5, -36, 9.5, 2); G.disc(AX, -95, 2.2, 2); G.mast(AX, -95, 4, 38); for (const [x, z] of [[-46, 50], [-41, 57], [-35, 63], [46, 50], [41, 57], [35, 63], [-52, 43], [52, 43]]) box(AX - x - 1.8, -18 - z - 1.6, AX - x + 1.8, -18 - z - .4, 2);
  for (let i = 0; i < 10; i++) for (const a of [-1, 1]) G.disc(AX + a * 12, -(124 + i * 12.5), .7, 2);
  // the main gate: the name pillar's island, the curved pergolas and pylons on both sides, and the parked cars
  G.disc(AX - .5, -290, 6.5, 2); for (const a of [-1, 1]) { for (let q = -.6; q < 1.18; q += .03) { const r = q < .66 ? 32 : 30, x = a * Math.cos(q) * r, z = 226 - Math.sin(q) * r; G.disc(AX - .5 - x, -60 - z, q < .66 ? 2.6 : 1.7, 2); } box(AX - .5 - a * 13.6, -60 + 22, AX - .5 - a * 9, -60 + 23.5, 2); }
  for (const [x, z] of STALLS) G.disc(x, z, 2.7, 2);
  for (const P of walkways) P.forEach(([x, z], i) => { const [p, q] = P[i + 1] || P[i - 1], l = Math.hypot(p - x, q - z), a = (q - z) / l * 1.75, b = (p - x) / l * 1.75; if (i + 1 < P.length) for (const s of [-1, 1]) G.disc(x + s * a, z - s * b, .3, 2); });   // the walkways' posts
  for (const lot of w.labels.parking || []) G.poly(lot.map(([x, y]) => [x, -y]), 2);
  const spots = {}; for (const k of ORDER) { const q = G.spot(...SPOTS[k].at); if (q) spots[k] = { ...SPOTS[k], at: q }; }
  return { G, tris, spots };
}
// the picture of the campus for the small map and the large one: the model's own ground, roads and roofs
function chart(w, { tris }) {
  const k = w.small ? 2 : 3, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = AREA.w * k; c.height = AREA.h * k; x.fillStyle = '#5c5a3c'; x.fillRect(0, 0, c.width, c.height);
  w.root.traverse(o => { if (o.isMesh && o.material.name === 'ground' && o.material.map?.image) { const b = (o.geometry.computeBoundingBox(), o.geometry.boundingBox), im = o.material.map.image, sx = im.width / (b.max.x - b.min.x), sz = im.height / (b.max.z - b.min.z); try { x.drawImage(im, (AREA.x0 - b.min.x) * sx, (AREA.z0 - b.min.z) * sz, AREA.w * sx, AREA.h * sz, 0, 0, c.width, c.height); } catch { /* plain ground will do */ } } });
  x.fillStyle = 'rgba(9, 22, 30, .34)'; x.fillRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, -AREA.x0 * k, -AREA.z0 * k); x.lineJoin = 'round';
  const fill = (list, color, dx = 0, dz = 0) => { x.fillStyle = x.strokeStyle = color; x.lineWidth = .5; x.beginPath(); for (const [a, b, d] of list) { x.moveTo(a[0] + dx, a[1] + dz); x.lineTo(b[0] + dx, b[1] + dz); x.lineTo(d[0] + dx, d[1] + dz); x.closePath(); } x.fill(); x.stroke(); };
  fill(tris.pave, '#a08d74'); fill(tris.road, '#c9c0ad'); fill(tris.water, '#3f8fa3'); fill(tris.roof, 'rgba(5, 10, 16, .5)', -2.5, 2); fill(tris.roof, '#f4e7cd');
  // the stage
  x.fillStyle = '#ff5a8a'; x.beginPath(); [[-27, -1], [27, -1], [27, 18], [2.6, 18], [2.6, 40], [10, 40], [10, TIP], [-10, TIP], [-10, 40], [-2.6, 40], [-2.6, 18], [-27, 18]].forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...S(...q))); x.fill();
  c.k = k; return c;
}

// evening: the sun sent down and brought back
function duskOf(w) {
  const { sun, hemi, sky, lamp } = w.light, fog = w.scene.fog.color, day = { sun: sun.color.clone(), i: sun.intensity, fog: fog.clone(), hemi: hemi?.intensity, env: w.scene.environmentIntensity }, night = { sun: new THREE.Color(0x9fb0e6), fog: new THREE.Color(0x2b2440) }, u = w.light.dusk;
  // pools of light under the lamps of the avenue
  const g = new THREE.CircleGeometry(7, 28).rotateX(-Math.PI / 2), pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { u }, vertexShader: 'varying vec2 q; void main(){ q = uv - .5; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 q; uniform float u; void main(){ float d = 1. - smoothstep(0., .5, length(q)); gl_FragColor = vec4(vec3(1., .66, .34) * d * d * .5 * u, 1.); }' }), pools = new THREE.InstancedMesh(g, pm, 20), dm = new THREE.Object3D();
  let n = 0; for (let i = 0; i < 10; i++) for (const a of [-1, 1]) { dm.position.set(AX + a * 10.5, .26, -(124 + i * 12.5)); dm.updateMatrix(); pools.setMatrixAt(n++, dm.matrix); } pools.frustumCulled = false; pools.visible = false; w.scene.add(pools);
  // the shops behind the stalls of Food Street, lit from inside
  const sm = lamp.clone(), shops = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), sm, STALLS.length); sm.visible = true; STALLS.forEach(([x, z], i) => { dm.position.set(x + .732 * 2.02, 1.5, z + .681 * 2.02); dm.rotation.y = STALL_TURN; dm.scale.set(4.5, 2.7, 1); dm.updateMatrix(); shops.setMatrixAt(i, dm.matrix); shops.setColorAt(i, new THREE.Color(i / 6, .5, .62)); }); dm.rotation.y = 0; dm.scale.setScalar(1); shops.frustumCulled = shops.visible = false; w.scene.add(shops);
  // beams from the roof of the stage, sweeping
  const bg = new THREE.CylinderGeometry(3.4, .25, 46, 14, 1, true).translate(0, 23, 0), bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { u }, vertexShader: 'varying float h; varying vec3 c; void main(){ h = 1. - uv.y; c = instanceColor; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying float h; varying vec3 c; uniform float u; void main(){ gl_FragColor = vec4(c * h * h * .34 * u, 1.); }' });
  const beams = new THREE.InstancedMesh(bg, bm, 8), col = [0xffa23c, 0x2fd8c8, 0xff4f8f, 0x7a8cff]; for (let i = 0; i < 8; i++) beams.setColorAt(i, new THREE.Color(col[i % 4])); beams.frustumCulled = false; beams.visible = false; w.scene.add(beams);
  // strings of light in the garden: violet and blue among the flowers and on the lawn, warm along the road
  const LC = [[.42, .13, 1], [.1, .2, 1], [1, .62, .26]], lp = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lights.flatMap(l => l.slice(0, 3)), 3)).setAttribute('c', new THREE.Float32BufferAttribute(lights.flatMap(l => LC[l[3]]), 3)), lm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { u }, vertexShader: 'attribute vec3 c; varying vec3 k; void main(){ k = c; vec4 p = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = clamp(620. / -p.z, 3.4, 11.); }', fragmentShader: 'varying vec3 k; uniform float u; void main(){ float d = 1. - smoothstep(0., .5, length(gl_PointCoord - .5)); gl_FragColor = vec4(k * (d * d * 1.5 + d * .2) * u, 1.); }' }), strings = new THREE.Points(lp, lm); strings.frustumCulled = false; strings.visible = false; w.scene.add(strings);
  const put = k => { u.value = k; sky.dusk.value = k; sun.color.copy(day.sun).lerp(night.sun, k); sun.intensity = day.i * (1 - k) + .85 * k; lamp.visible = k > .01; lamp.uniforms.u.value = shops.material.uniforms.u.value = Math.max(0, k * 1.6 - .6); shops.visible = k > .4; fog.copy(day.fog).lerp(night.fog, k); if (hemi) hemi.intensity = day.hemi * (1 - k) + .8 * k; w.scene.environmentIntensity = day.env * (1 - .62 * k); pools.visible = beams.visible = strings.visible = k > .02; if (w.fest.crowd?.glow) w.fest.crowd.glow.value = .16 + .2 * k; };
  return { u, parts: [pools, shops, beams, strings], set(on, quick) { gsap.killTweensOf(u); if (quick) return put(on ? 1 : 0); const o = { k: u.value }; gsap.to(o, { k: on ? 1 : 0, duration: 2.6, ease: 'sine.inOut', onUpdate: () => put(o.k) }); },
    update(t) { if (!beams.visible) return; for (let i = 0; i < 8; i++) { const [X, Z] = S(-21 + i * 6, 14); dm.position.set(X, 17, Z); dm.rotation.set(-.9 + Math.sin(t * .6 + i * 1.3) * .35, 0, Math.sin(t * .43 + i * .9) * .55); dm.updateMatrix(); beams.setMatrixAt(i, dm.matrix); } dm.rotation.set(0, 0, 0); beams.instanceMatrix.needsUpdate = true; } };
}

// fireworks: a few bursts at a time, all moved by the graphics card
function rockets(scene) {
  const B = 8, N = 110, dir = new Float32Array(B * N * 3), id = new Float32Array(B * N * 2); for (let i = 0; i < B * N; i++) { const a = Math.acos(2 * Math.random() - 1), b = Math.random() * TAU, r = .75 + Math.random() * .35; dir.set([Math.sin(a) * Math.cos(b) * r, Math.cos(a) * r, Math.sin(a) * Math.sin(b) * r], i * 3); id.set([Math.floor(i / N), Math.random()], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(dir, 3)); g.setAttribute('id', new THREE.BufferAttribute(id, 2)); const at = Array.from({ length: B }, () => new THREE.Vector4(0, 0, 0, -99)), col = Array.from({ length: B }, () => new THREE.Vector4(1, 1, 1, 20)), uT = { value: 0 };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT, at: { value: at }, col: { value: col } }, vertexShader: `attribute vec2 id; uniform vec4 at[${B}], col[${B}]; uniform float uT; varying vec4 c; void main(){ int i = int(id.x + .5); vec4 o = at[i]; float a = uT - o.w; c = vec4(col[i].rgb, a < 0. || a > 2.6 ? 0. : (1. - smoothstep(1., 2.6, a)) * (.6 + .4 * sin(a * 30. + id.y * 40.))); vec3 p = o.xyz + position * col[i].w * (1. - exp(-2.6 * a)); p.y -= a * a * 1.7 * col[i].w / 20.; vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = c.a > 0. ? clamp(col[i].w * 26. / -v.z, 2., 9.) : 0.; }`, fragmentShader: 'varying vec4 c; void main(){ float d = 1. - smoothstep(.1, .5, length(gl_PointCoord - .5)); gl_FragColor = vec4(c.rgb * c.a * d * 2.2, 1.); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.visible = false; scene.add(o); let n = 0, until = 0; const C = [[1, .6, .15], [.2, .9, .8], [1, .25, .5], [.55, .6, 1], [1, .85, .5]];
  return { burst(x, y, z, r, t) { at[n % B].set(x, y, z, t); col[n % B].set(...C[n % 5], r); n++; until = Math.max(until, t + 3); }, update(t) { uT.value = t; o.visible = t < until; } };
}

export function startWalk(w, ui) {
  const { scene, cam, ctl, canvas, box, small, reduced, fest } = w, V = w.walk ||= (() => { const s = survey(w); return { ...s, chart: chart(w, s), dusk: duskOf(w), rockets: rockets(scene) }; })(), { G, spots, dusk } = V, keys = ORDER.filter(k => spots[k]), name = k => ui.names[k] ?? k;
  let t = 0, dead = false, me = fest.me[Math.random() < .5 ? 0 : 1], yaw = 0, pitch = -.04, dist = 0, speed = 0, vx = 0, vz = 0, lift = 0, ride = false, auto = false, tour = false, trip = null, wait = 0, looked = 0, here = '', near = '', act = '', actEnd = 0, board = 0, flight = null, face = null, hint = 0, card = 0, evening = false, tick = 0, shooting = false, soil = 0, up = 0, bank = 0, lean = 0, alt = 0, sky = 0, va = 0, held = 0;

  // ---- what stands in the campus only while it is walked: your board, the trail, and a light over each place
  const mine = new THREE.Group(); scene.add(mine);
  const drone = makeDrone(small), craft = new THREE.Group(); craft.add(drone.body, drone.wash); craft.visible = false; scene.add(craft);
  const trailM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, s: { value: 0 }, e: { value: 1 } }, vertexShader: 'attribute vec2 q; varying vec2 v; void main(){ v = q; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 v; uniform float t, s, e; void main(){ if (v.y < s + .6) discard; float a = fract((v.y + abs(v.x) * .8) / 2.2 - t * 1.1), k = smoothstep(0., .1, a) * smoothstep(.62, .42, a), b = smoothstep(1., .82, abs(v.x)); float o = (k * .92 + .2) * b * smoothstep(s + .6, s + 3., v.y) * smoothstep(e, e - 2., v.y); gl_FragColor = vec4(mix(vec3(1., .5, .06), vec3(1., .78, .3), k) * 1.5, o); }' });
  let trail = null; const lay = m => {
    if (trail) { mine.remove(trail); trail.geometry.dispose(); trail = null; } if (!m) return; const n = Math.max(2, Math.ceil(m.len / 1.2)), P = new Float32Array((n + 1) * 6), Q = new Float32Array((n + 1) * 4), I = [];
    for (let i = 0; i <= n; i++) { const s = m.len * i / n, [x, z] = m.point(s), a = m.point(s - .7), b = m.point(s + .7), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * .55, nz = (b[0] - a[0]) / l * .55; P.set([x + nx, .24, z + nz, x - nx, .24, z - nz], i * 6); Q.set([1, s, -1, s], i * 4); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('q', new THREE.BufferAttribute(Q, 2)); g.setIndex(I); trail = new THREE.Mesh(g, trailM); trail.frustumCulled = false; trail.renderOrder = 4; trailM.uniforms.e.value = m.len; mine.add(trail);
  };
  const lamps = {}, beamG = new THREE.CylinderGeometry(1.15, 1.15, 30, 24, 1, true).translate(0, 15, 0), ringG = new THREE.RingGeometry(1.7, 2.05, 40).rotateX(-Math.PI / 2);
  for (const k of keys) {
    const u = { c: { value: new THREE.Color(FOUND.has(k) ? 0x2fd8c8 : 0xffa928) }, a: { value: 1 } }, beam = new THREE.Mesh(beamG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: 'varying float h; void main(){ h = position.y / 30.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float h; uniform vec3 c; uniform float a; void main(){ gl_FragColor = vec4(c * pow(max(0., 1. - h), 2.2) * .62 * a, 1.); }' })), ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: u.c.value, transparent: true, depthWrite: false }));
    const cv = document.createElement('canvas'), x = cv.getContext('2d'), font = "400 60px 'Lilita One', sans-serif"; x.font = font; const tw = Math.ceil(x.measureText(name(k)).width) + 72; cv.width = tw; cv.height = 104; x.font = font; x.fillStyle = '#121921'; x.beginPath(); x.roundRect ? x.roundRect(3, 3, tw - 6, 98, 26) : x.rect(3, 3, tw - 6, 98); x.fill(); x.lineWidth = 5; x.strokeStyle = '#ffb43c'; x.stroke(); x.fillStyle = '#fff8ea'; x.textBaseline = 'middle'; x.fillText(name(k), 36, 55);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); tag.renderOrder = 5; tag.material.onBeforeCompile = s2 => { s2.fragmentShader = s2.fragmentShader.replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vMapUv, -1.);'); };   /* crisp letters */ const g = new THREE.Group(); g.add(beam, ring, tag); beam.position.y = ring.position.y = .22; g.position.set(spots[k].at[0], 0, spots[k].at[1]); mine.add(g); lamps[k] = { g, u, ring, tag, ar: tw / 104, o: 0, clear: true };
  }

  const paint = k => { const c = FOUND.has(k) ? 0x2fd8c8 : 0xffa928; lamps[k].u.c.value.set(c); lamps[k].ring.material.color.set(c); };

  // ---- the screen
  const touch = matchMedia('(any-pointer: coarse)').matches, H = el(`<div class="onfoot${touch ? ' thumbs' : ''}" role="region" aria-label="Walk the campus">
    <div class="wtop"><button type="button" class="wmini" data-w="map" aria-label="Open the map of the campus"><canvas></canvas><i>N</i></button><div class="wcol"><div class="wwhere" role="status"><b></b><span class="wfact"></span></div><button type="button" class="wcount" data-w="map"></button></div><button type="button" class="wleave" data-w="leave" aria-label="Exit walk mode">${ICON.leave}<span>Exit<i class="wlong"> walk mode</i><i class="wkey"> (Esc)</i></span></button><p class="whint">${touch ? 'Left thumb walks. Slide the right thumb to look around. Tap the ground to go there.' : 'Walk with W A S D or the arrow keys. Drag to look around. Click the ground to go there. Shift rides the drone, Space flies it higher, C lower.'}</p></div>
    <div class="wstick" aria-hidden="true"><div><i></i></div></div>
    <div class="wacts" role="group" aria-label="Things to do">${[['up', 'Up'], ['down', 'Down'], ['ride', 'Ride'], ['dance', 'Dance'], ['evening', 'Evening'], ['photo', 'Photo']].map(([k, n]) => `<button type="button" data-w="${k}"${['up', 'down', 'photo', 'dance'].includes(k) ? '' : ' aria-pressed="false"'}>${ICON[k]}<span>${n}</span></button>`).join('')}</div>
    <div class="wbar"><p class="wway"><b></b><span></span><span class="wtime"></span></p><button type="button" class="wskip" data-w="skip" hidden>Skip</button><button type="button" class="wguide" data-w="guide">Guide me</button></div>
    <div class="wmap" role="dialog" aria-label="Map of the campus" hidden><div class="wsheet"><header><h2>Where to?</h2><button type="button" data-w="close" aria-label="Close the map">${ICON.leave}</button></header><div class="wchart"><canvas role="img" aria-label="The campus from above. Tap a spot to go there."></canvas></div><ol>${keys.map(k => `<li><button type="button" data-go="${k}"><i></i><b>${name(k)}</b><span></span></button></li>`).join('')}</ol><div class="wfoot"><button type="button" data-w="swap">Change visitor</button><button type="button" data-w="again">Start the places again</button></div></div></div>
    <div class="wshot" role="dialog" aria-label="Your photo" hidden><div><img alt="Your photo on the campus"><p><a class="btn" download="vitopia-campus.jpg">Save photo</a><button type="button" data-w="share" hidden>Share</button><button type="button" data-w="unshot">Back to the walk</button></p></div></div><div class="wflash"></div></div>`);
  const q = s => H.querySelector(s), where = q('.wwhere b'), fact = q('.wfact'), way = q('.wway'), guideB = q('.wguide'), skipB = q('.wskip'), mini = q('.wmini canvas'), mx = mini.getContext('2d'), sheet = q('.wmap'), big = q('.wchart canvas'), stick = q('.wstick'), base = stick.firstChild, knob = base.firstChild, cs = getComputedStyle(box);
  box.appendChild(H); box.classList.add('walking'); const press = (k, on) => q(`[data-w=${k}]`).setAttribute('aria-pressed', on), wasTouch = canvas.style.touchAction; canvas.style.touchAction = 'none'; const fov0 = cam.fov;
  const text = (n, s) => { if (n.textContent !== s) n.textContent = s; }, span = (m, v) => { const s = m / v; return s < 55 ? `${Math.max(5, Math.round(s / 5) * 5)} s` : `${Math.round(s / 60) || 1} min`; };
  const count = () => { q('.wcount').innerHTML = `<b>${keys.filter(k => FOUND.has(k)).length}</b> of ${keys.length} places found`; };
  const showCard = (k, s) => { if (s == null) fact.innerHTML = ui.facts[k] ?? ''; else fact.textContent = s; H.classList.add('told'); card = t + 9; };

  // ---- going somewhere
  const stop = () => { auto = tour = false; trip = null; wait = 0; face = null; lay(null); };
  function go(x, z, key = '', keep = false) {
    const p = G.route(me.x, me.z, x, z); if (!keep) tour = false; if (!p) { trip = null; auto = false; lay(null); showCard('', 'There is no way to walk there.'); return false; }
    trip = { ...measure(p), key, s: 0 }; auto = true; wait = 0; face = null; act = ''; lay(trip); if (trip.len > 45) setRide(true); return true;
  }
  const next = () => { const left = keys.filter(k => !FOUND.has(k)); if (!left.length) return null; const i = keys.indexOf(here || near), after = i < 0 ? [] : left.filter(k => keys.indexOf(k) > i); return after[0] ?? left.sort((a, b) => far(a) - far(b))[0]; }, far = k => Math.hypot(spots[k].at[0] - me.x, spots[k].at[1] - me.z);
  const lead = () => { const k = next(); if (!k) { tour = false; return; } tour = go(...spots[k].at, k, true); };
  const setRide = on => { if (!on && alt > 1 && G.clear(me.x, me.z)) { showCard('', 'Fly clear of the roof to land here.'); return; } ride = on; press('ride', on); H.classList.toggle('riding', on); if (on) act = ''; else sky = 0; };
  // up into the air on the drone (it comes first if you are on foot), a step for every press and on and on while it is held; and down again
  const rise = () => { if (flight || shooting) return; if (!ride) setRide(true); sky = Math.min(HIGH, Math.max(sky, Math.round(alt)) + STEP); hint ||= t; }, sink = () => { sky = sky <= STEP ? 0 : sky - STEP; };
  const open = (x, z) => G.free(x, z) || (alt > 2 && alt + .5 > G.clear(x, z));
  function arrive() {
    const k = trip.key; auto = false; lay(null); trip = null; speed = Math.min(speed, 2); if (!k) return;
    const [x, y, z] = spots[k].look; face = { yaw: Math.atan2(x - me.x, z - me.z), pitch: clamp(Math.atan2(y - 2.5, Math.hypot(x - me.x, z - me.z)) * .5, -.04, .3) }; looked = -9; if (tour) wait = t + 6;
  }
  function find(k) {
    if (FOUND.has(k)) return; FOUND.add(k); count(); paint(k); H.classList.add('found'); setTimeout(() => H.classList.remove('found'), 1500); const [x, z] = spots[k].at; if (!reduced) for (let i = 0; i < 2; i++) V.rockets.burst(x + (i ? 5 : -4), 17 + i * 5, z + 4, 9, t + .3 + i * .5);
    if (keys.every(q2 => FOUND.has(q2))) { tour = false; setTimeout(() => { if (!dead) { where.textContent = 'The whole campus!'; showCard('', `You found all ${keys.length} places. See you at VITopia 2027.`); card = t + 16; if (!reduced) for (let i = 0; i < 8; i++) V.rockets.burst(me.x + Math.sin(yaw) * 60 + (Math.random() - .5) * 60, 32 + Math.random() * 18, me.z + Math.cos(yaw) * 60 + (Math.random() - .5) * 60, 22, t + i * .45); } }, 4200); }
  }

  // ---- the camera: behind you, never inside a wall
  const pivot = new THREE.Vector3(), out = new THREE.Vector3(), aim = new THREE.Vector3();
  const pose = () => {
    // on a low screen, a phone held sideways, you stand higher in the picture, clear of the bar
    const tall = cam.aspect < 1, low = box.clientHeight < 480, want = shooting ? (tall ? 4.6 : 3.7) : (tall ? 6.9 : 6.5) + (ride ? 1.7 + Math.min(2.4, alt * .08) : 0), cp = Math.cos(pitch), fx = Math.sin(yaw) * cp, fy = Math.sin(pitch), fz = Math.cos(yaw) * cp; pivot.set(me.x, 1.95 + soil + lift, me.z);
    let d = .6; for (; d < want; d += .3) if (G.at(pivot.x - fx * (d + .5), pivot.z - fz * (d + .5)) === 3 && (alt < 3 || pivot.y < G.clear(pivot.x - fx * (d + .5), pivot.z - fz * (d + .5), 0) - 6)) break; return { d: Math.min(d, want), f: [fx, fy, fz], tilt: (shooting ? .02 : tall ? .115 : low ? -.01 : .03) - Math.min(.36, alt * .014) };
  };
  const setCam = (p, d) => { out.set(pivot.x - p.f[0] * d, Math.max(.7 + soil, pivot.y - p.f[1] * d + .25), pivot.z - p.f[2] * d); const a = pitch + p.tilt; aim.set(out.x + Math.sin(yaw) * Math.cos(a) * 20, out.y + Math.sin(a) * 20, out.z + Math.cos(yaw) * Math.cos(a) * 20); };
  // over the roofs to a new spot, coming down behind you
  function fly(x, z, y, done) {
    flight?.kill(); const p0 = cam.position.clone(), a0 = ctl.target.clone(); Object.assign(me, { x, z, ry: y }); yaw = y; pitch = -.04; speed = vx = vz = alt = sky = va = 0; lift = Math.min(lift, HOVER); const p = pose(); dist = p.d; setCam(p, p.d); const p1 = out.clone(), a1 = aim.clone(); if (a0.distanceTo(p0) > 20) a0.sub(p0).setLength(20).add(p0);
    const L = p0.distanceTo(p1), c = new THREE.CubicBezierCurve3(p0, p0.clone().lerp(p1, .25).setY(Math.max(p0.y, 52 + L * .1)), new THREE.Vector3(p1.x - Math.sin(y) * 46, 50, p1.z - Math.cos(y) * 46), p1), k = { v: 0 }; if (reduced) { cam.position.copy(p1); ctl.target.copy(a1); return done?.(); }
    const d0 = a0.sub(p0), d1 = a1.sub(p1), dn = new THREE.Vector3(Math.sin(y), -.75, Math.cos(y)).setLength(20); flight = gsap.to(k, { v: 1, duration: clamp(1.8 + L / 260, 2, 3.4), ease: 'sine.inOut', onUpdate() { c.getPoint(k.v, cam.position); const a = clamp(k.v / .45, 0, 1), b = clamp((k.v - .55) / .45, 0, 1); ctl.target.copy(d0).lerp(dn, a * a * (3 - 2 * a)).lerp(d1, b * b * (3 - 2 * b)).setLength(20).add(cam.position); }, onComplete() { flight = null; done?.(); } });
  }

  // ---- hands: a stick under the left thumb, the rest of the picture to look around, keys, and taps
  const on = [], hear = (n, e, f, o) => { n.addEventListener(e, f, o); on.push(() => n.removeEventListener(e, f, o)); }, K = {}, st = { id: null, x: 0, y: 0, bx: 0, by: 0 }, lk = { id: null };
  const knobTo = () => { knob.style.transform = `translate(${st.x * 27}px,${-st.y * 27}px)`; };
  hear(stick, 'pointerdown', e => { if (st.id !== null) return; e.preventDefault(); st.id = e.pointerId; stick.setPointerCapture?.(e.pointerId); const r = stick.getBoundingClientRect(), b = base.offsetWidth / 2; st.bx = clamp(e.clientX, r.left + b, r.right - b); st.by = clamp(e.clientY, r.top + b, r.bottom - b); base.style.transform = `translate(${st.bx - r.left - b}px,${st.by - r.bottom + b}px)`; H.classList.add('gripped'); st.x = clamp((e.clientX - st.bx) / 38, -1, 1); st.y = clamp((st.by - e.clientY) / 38, -1, 1); knobTo(); });
  hear(stick, 'pointermove', e => { if (e.pointerId !== st.id) return; let x = (e.clientX - st.bx) / 38, y = (st.by - e.clientY) / 38; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } st.x = x; st.y = y; knobTo(); });
  const letGo = e => { if (e.pointerId !== st.id) return; st.id = null; st.x = st.y = 0; base.style.transform = ''; H.classList.remove('gripped'); knobTo(); }; for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) hear(stick, e, letGo);
  hear(canvas, 'pointerdown', e => { if (lk.id !== null || flight || e.button) return; Object.assign(lk, { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), far: 0 }); try { canvas.setPointerCapture(e.pointerId); } catch { /* the finger has already left */ } });
  hear(canvas, 'pointermove', e => { if (e.pointerId !== lk.id) return; const dx = e.clientX - lk.x, dy = e.clientY - lk.y; lk.x = e.clientX; lk.y = e.clientY; lk.far = Math.max(lk.far, Math.hypot(e.clientX - lk.x0, e.clientY - lk.y0)); if (lk.far < 7) return; const g = 3.4 / Math.min(700, Math.max(320, box.clientWidth)); yaw -= dx * g; pitch = clamp(pitch - dy * g * .75, -.75, .62); looked = t; face = null; });
  hear(canvas, 'pointerup', e => { if (e.pointerId !== lk.id) return; lk.id = null; if (lk.far < 7 && performance.now() - lk.t < 450) tap(e.clientX, e.clientY); }); hear(canvas, 'pointercancel', e => { if (e.pointerId === lk.id) lk.id = null; });
  const ray = new THREE.Raycaster(), flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function tap(cx, cy) { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2), cam); if (!ray.ray.intersectPlane(flat, hit) || hit.distanceTo(cam.position) > 190) return; go(hit.x, hit.z); }
  const KEY = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  hear(window, 'keydown', e => { if (e.key === 'Escape') { e.preventDefault(); if (!q('.wshot').hidden) return unshot(); return sheet.hidden ? api.leave() : closeMap(); } if (!sheet.hidden || !q('.wshot').hidden || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { rise(); held = 0; K.up = true; } return; } const k = KEY[e.code]; if (k) { K[k] = true; e.preventDefault(); } else if (e.code === 'KeyC' && !e.repeat) { sink(); held = 0; K.down = true; } else if (e.key === 'Shift' && !e.repeat) setRide(!ride); else if (e.code === 'KeyM') openMap(); });
  hear(window, 'keyup', e => { if (e.code === 'Space') { if (sheet.hidden && q('.wshot').hidden) e.preventDefault(); K.up = false; } if (e.code === 'KeyC') K.down = false; const k = KEY[e.code]; if (k) K[k] = false; }); hear(window, 'blur', () => { for (const k in K) K[k] = false; });

  // ---- the large map
  let bk = 1; const dotAt = k => [spots[k].at[0] - AREA.x0, spots[k].at[1] - AREA.z0];
  function drawBig() {
    const r = big.parentElement.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); bk = Math.min(r.width / AREA.w, r.height / AREA.h); const W = AREA.w * bk, h = AREA.h * bk; big.style.width = W + 'px'; big.style.height = h + 'px'; big.width = W * dpr; big.height = h * dpr; const x = big.getContext('2d'); x.scale(dpr, dpr); x.drawImage(V.chart, 0, 0, W, h);
    if (trip) { x.lineWidth = 4; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#ffb43c'; x.beginPath(); trip.way.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo']((a - AREA.x0) * bk, (b - AREA.z0) * bk)); x.stroke(); }
    keys.forEach((k, i) => { const [a, b] = dotAt(k).map(v => v * bk), f = FOUND.has(k); x.beginPath(); x.arc(a, b, 10, 0, TAU); x.fillStyle = f ? '#2fd8c8' : '#ffb43c'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#121921'; x.stroke(); x.fillStyle = '#121921'; x.font = "700 11.5px system-ui, sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, a, b + .5); });
    x.save(); x.translate((me.x - AREA.x0) * bk, (me.z - AREA.z0) * bk); x.rotate(Math.PI - yaw); arrow(x, 11); x.restore();
    keys.forEach((k, i) => { const b = q(`[data-go=${k}]`), f = FOUND.has(k); b.classList.toggle('done', f); b.firstChild.innerHTML = f ? ICON.tick : i + 1; b.lastChild.textContent = k === here ? 'You are here' : `${Math.round(far(k) * 1.2 / 10) * 10} m`; });
  }
  const arrow = (x, r) => { x.beginPath(); x.moveTo(0, -r); x.lineTo(r * .72, r * .8); x.lineTo(0, r * .42); x.lineTo(-r * .72, r * .8); x.closePath(); x.fillStyle = '#fff'; x.strokeStyle = '#d6246e'; x.lineWidth = r * .24; x.stroke(); x.fill(); };
  const openMap = () => { if (flight) return; sheet.hidden = false; H.classList.add('mapped'); drawBig(); q('[data-w=close]').focus({ preventScroll: true }); }, closeMap = () => { sheet.hidden = true; H.classList.remove('mapped'); q('.wmini').focus({ preventScroll: true }); };
  hear(big, 'click', e => { const r = big.getBoundingClientRect(), a = (e.clientX - r.left) / bk, b = (e.clientY - r.top) / bk, k = keys.find(q2 => { const [x, z] = dotAt(q2); return Math.hypot(x - a, z - b) * bk < 16; }); closeMap(); k ? go(...spots[k].at, k) : go(a + AREA.x0, b + AREA.z0); });
  hear(sheet, 'click', e => { if (e.target === sheet) closeMap(); });

  // ---- the photo: you turn round and cheer, then the picture with the festival's name on it
  let blob = null, link = ''; const unshot = () => { q('.wshot').hidden = true; URL.revokeObjectURL(link); link = ''; act = ''; shooting = false; mine.visible = true; q('[data-w=photo]').focus({ preventScroll: true }); };
  function photo() {
    if (shooting || flight) return; shooting = true; if (board < .5) setRide(false); auto = false; speed = vx = vz = 0; pitch = 0; face = null; mine.visible = false; act = 'cheer'; actEnd = Infinity; const turn = me.ry; me.ry = yaw + Math.PI; H.classList.add('posing');
    setTimeout(() => { if (dead) return; w.snap(async src => {
      const c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = src.width, h = c.height = src.height, u = Math.min(W, h); x.drawImage(src, 0, 0); H.classList.remove('posing'); q('.wflash').classList.add('on'); setTimeout(() => q('.wflash').classList.remove('on'), 60);
      const g = x.createLinearGradient(0, h - u * .34, 0, h); g.addColorStop(0, 'rgba(9,14,20,0)'); g.addColorStop(1, 'rgba(9,14,20,.88)'); x.fillStyle = g; x.fillRect(0, h - u * .34, W, u * .34); x.textBaseline = 'alphabetic'; x.fillStyle = '#ffb43c'; x.font = `400 ${u * .085}px 'Lilita One', sans-serif`; x.fillText('VITopia 2027', u * .05, h - u * .095); x.fillStyle = '#fff8ea'; x.font = `600 ${u * .038}px 'Roboto Condensed', system-ui, sans-serif`; x.fillText(`${where.textContent}, VIT-AP University`, u * .052, h - u * .04);
      blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); me.ry = turn; if (dead) return; if (!blob) return unshot(); link = URL.createObjectURL(blob); q('.wshot img').src = link; q('.wshot a').href = link; const f = typeof File === 'function' ? new File([blob], 'vitopia-campus.jpg', { type: 'image/jpeg' }) : null; q('[data-w=share]').hidden = !(f && navigator.canShare?.({ files: [f] })); q('.wshot').hidden = false; q('.wshot a').focus({ preventScroll: true });
    }); }, 900);
  }

  hear(H, 'pointerdown', e => { const b = e.target.closest('[data-w=up], [data-w=down]'); if (b) { held = 0; K[b.dataset.w] = true; } }); for (const n of ['pointerup', 'pointercancel']) hear(window, n, () => { K.up = K.down = false; });
  hear(H, 'click', e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) { const k = b.dataset.go; closeMap(); return go(...spots[k].at, k); }
    ({ leave: () => api.leave(), map: openMap, close: closeMap, photo, unshot, ride: () => setRide(!ride), up: rise, down: sink, evening: () => { evening = !evening; press('evening', evening); dusk.set(evening, reduced); }, dance: () => { if (auto) auto = false; act = act === 'dance' ? 'dance2' : act === 'dance2' ? 'clap' : act === 'clap' ? '' : 'dance'; actEnd = Infinity; setRide(false); },
      share: () => navigator.share?.({ files: [new File([blob], 'vitopia-campus.jpg', { type: 'image/jpeg' })], title: 'VITopia 2027' }).catch(() => {}), again: () => { FOUND.clear(); for (const k of keys) paint(k); here = ''; count(); drawBig(); },
      swap: () => { const o = fest.me[me === fest.me[0] ? 1 : 0]; Object.assign(o, { x: me.x, z: me.z, y: me.y, ry: me.ry, rx: me.rx, rz: me.rz, floor: me.floor, off: false }); me.off = true; me = o; const c = fest.crowd; if (c && 'you' in c) c.you = me; closeMap(); },
      skip: () => { if (!trip) return; const { key, point, len } = trip, [x, z] = point(len), k = tour; lay(null); auto = false; const L = key && spots[key].look; fly(x, z, L ? Math.atan2(L[0] - x, L[2] - z) : yaw, () => { if (trip) { tour = k; arrive(); } }); },
      guide: () => { if (auto) { auto = false; return; } if (trip) { go(...trip.point(trip.len), trip.key, tour); return; } if (wait) { wait = 0; tour = false; return; } if (!next()) { FOUND.clear(); for (const k of keys) paint(k); count(); } lead(); } })[b.dataset.w]?.();
  });

  // ---- each picture
  const frames = (clip, sp, dt) => { me.body?.step(dt, { speed: sp, ride: ease((board - .3) / .4), act: clip, t, crouch: clamp(clamp(speed / RIDE, 0, 1) * .8 + Math.abs(bank) + va * .06, 0, 1.4) }); };
  const spotNow = () => {
    let k = '', bd = 26; for (const p of keys) { const d = far(p); if (d < bd) { bd = d; k = p; } } if (k) { if (bd < 15) find(k); if (k !== here) { here = near = k; text(where, name(k)); showCard(k); } return; }
    here = ''; if (t < card && H.classList.contains('told')) { if (t < card - 5) return; } let n = '', nd = 62; for (const l of w.labels.labels) { const d = Math.hypot(l.c[0] - me.x, -l.c[1] - me.z) - (l.kind === 'cb' ? 45 : l.kind === 'pitch' ? 0 : 14); if (d < nd) { nd = d; n = l.name; } }
    text(where, Math.abs(me.x - AX) < 15 && me.z < -98 && me.z > -262 ? 'The avenue' : !n ? 'On campus' : n.startsWith('Sports Triangle') ? 'The sports ground' : `Near ${n === 'CB' ? 'the Central Block' : n}`);
  };
  // of names that would lie over one another only the first is shown: the one you are going to, then the nearest
  const sort = () => {
    const seen = [], up = Math.tan(cam.fov * Math.PI / 360), goal = trip?.key; for (const k of [...keys].sort((a, b) => (b === goal) - (a === goal) || lamps[a].d - lamps[b].d)) { const l = lamps[k], v = hit.set(l.g.position.x, l.tag.position.y, l.g.position.z).project(cam), h = l.s / (l.d * up), w2 = h * l.ar / cam.aspect; l.clear = v.z < 1 && !seen.some(q2 => Math.abs(q2[0] - v.x) < (q2[2] + w2) / 2 + .02 && Math.abs(q2[1] - v.y) < (q2[3] + h) / 2 + .01); if (l.clear) seen.push([v.x, v.y, w2, h]); }
  };
  const dial = () => {
    const s = mini.clientWidth || 96, dpr = Math.min(3, devicePixelRatio || 1), z = (s / 2) / (ride ? 105 : 78); if (mini.width !== Math.round(s * dpr)) mini.width = mini.height = Math.round(s * dpr); mx.setTransform(dpr, 0, 0, dpr, 0, 0); mx.fillStyle = '#26332f'; mx.fillRect(0, 0, s, s); mx.translate(s / 2, s / 2); mx.rotate(yaw - Math.PI); mx.scale(z, z); mx.translate(-me.x, -me.z);
    const c = V.chart; mx.drawImage(c, AREA.x0, AREA.z0, AREA.w, AREA.h); if (trip) { mx.lineWidth = 4 / z; mx.lineCap = mx.lineJoin = 'round'; mx.strokeStyle = '#ffb43c'; mx.beginPath(); trip.way.forEach((p, i) => mx[i ? 'lineTo' : 'moveTo'](...p)); mx.stroke(); }
    const R = (s / 2 - 8) / z; for (const k of keys) { let dx = spots[k].at[0] - me.x, dz = spots[k].at[1] - me.z; const l = Math.hypot(dx, dz), to = trip?.key === k; if (l > R) { if (!to) continue; dx *= R / l; dz *= R / l; } mx.beginPath(); mx.arc(me.x + dx, me.z + dz, (to ? 6 : 4.5) / z, 0, TAU); mx.fillStyle = FOUND.has(k) ? '#2fd8c8' : '#ffb43c'; mx.fill(); mx.lineWidth = 1.5 / z; mx.strokeStyle = '#121921'; mx.stroke(); }
    mx.setTransform(dpr, 0, 0, dpr, 0, 0); mx.translate(s / 2, s / 2); arrow(mx, 8); const a = yaw - Math.PI, n = q('.wmini i'); n.style.transform = `translate(-50%,-50%) translate(${Math.sin(a) * (s / 2 - 3)}px,${-Math.cos(a) * (s / 2 - 3)}px)`;
  };

  const api = {
    get state() { return { clock: t, x: me.x, z: me.z, yaw, speed, ride, auto, tour, alt, y: me.y, base: soil, board, feet: me.body?.feet(), ground: fest.floor?.(me.x, me.z), ry: me.ry, here, found: FOUND.size, flying: !!flight, wait, trip: trip && { key: trip.key, len: trip.len, s: trip.s }, cam: cam.position.toArray(), blocked: G.at(me.x, me.z) }; }, spots, grid: G, go, lead, world: w,   // for the checks
    leave(quick) {
      if (dead) return; dead = true; flight?.kill(); for (const f of on) f(); lay(null); scene.remove(craft); craft.traverse(o => { o.material?.dispose?.(); o.geometry?.dispose(); }); scene.remove(mine); mine.traverse(o => { o.material?.map?.dispose(); o.material?.dispose?.(); o.geometry?.dispose(); }); for (const p of fest.me) p.off = true; const c = fest.crowd; if (c && 'you' in c) c.you = null; if (evening) dusk.set(false, quick || reduced); URL.revokeObjectURL(link); H.remove(); box.classList.remove('walking'); canvas.style.touchAction = wasTouch; cam.fov = fov0; w.size(); ui.left(near);
    },
    update(dt, now) {
      t = now; if (reduced) t = performance.now() / 1000; const c = fest.crowd; if (c && 'you' in c && c.you !== me) c.you = me;
      trailM.uniforms.t.value = t; V.rockets.update(t); dusk.update(t); for (const k of keys) { const l = lamps[k], d = Math.hypot(l.g.position.x - cam.position.x, l.g.position.z - cam.position.z), a = clamp((d - 14) / 26, 0, 1); l.u.a.value = a * (evening ? .8 : 1); l.ring.scale.setScalar(1 + .18 * Math.sin(t * 2.6)); const s = clamp(d * .033, .66, 13) * (cam.aspect < 1 ? .92 : 1); l.tag.scale.set(s * l.ar, s, 1); l.tag.position.y = 5 + d * .062; l.d = d; l.s = s; const o = l.clear ? clamp((d - 11) / 8, 0, 1) * clamp((420 - d) / 90, 0, 1) : 0; l.o += (o - l.o) * (1 - Math.exp(-dt * 6)); l.tag.material.opacity = l.o; l.tag.visible = l.o > .02; }
      // the drone comes in low from ahead, you hop on, and it lifts you; the same backwards to get off
      if (up > .9) { if ((K.up || K.down) && (held += dt) > .3) sky = clamp(sky + (K.up ? 12 : -12) * dt, 0, HIGH); const need = alt > 2 || sky > 2 ? G.clear(me.x, me.z) : 0, to = Math.max(sky, need < 99 ? need : 0); va += ((to - alt) * 3.2 - va * 3.6) * Math.min(.05, dt); va = clamp(va, -9, 10); alt = Math.max(0, alt + va * dt); if (alt < .02 && !to) alt = va = 0; }
      board = clamp(board + ((ride && (!act || shooting)) || alt > .25 ? dt / .95 : -dt / .7), 0, 1); const near = ease(board / .5), hop = ease((board - .28) / .24); up = ease((board - .5) / .5);
      const fl = fest.floor, sy = Math.sin(me.ry), cy = Math.cos(me.ry), ground = fl ? Math.max(fl(me.x, me.z), speed > .1 ? fl(me.x + sy * .22, me.z + cy * .22) : 0) : .15; soil += (ground - soil) * (1 - Math.exp(-dt * (ground > soil ? 26 : 12))); if (flight) soil = ground; lift = hop * DECK + up * (HOVER - DECK + Math.sin(t * 2.3) * .03) + alt; me.y = soil + lift + .004; me.floor = soil + .01;
      if ((craft.visible = board > .001)) { const far2 = 1 - near, dx = sy * 4.2 + cy * 1.6, dz = cy * 4.2 - sy * 1.6; drone.body.position.set(me.x + dx * far2, soil + DECK + up * (lift - DECK) + far2 * .5, me.z + dz * far2); drone.body.rotation.set((me.rx || 0) + far2 * .25, me.ry, me.rz || 0); drone.body.scale.setScalar(.35 + .65 * ease(board / .22)); drone.wash.position.set(drone.body.position.x, soil + .015, drone.body.position.z); drone.spin(dt, t, near, dusk.u.value, alt); } if (c && 'room' in c) c.room = 1.15 + .5 * up;
      if (flight) { frames('', 0, dt); if (++tick % 6 === 0) dial(); return; }
      // where to: the stick or the keys, or the way that was asked for
      let ix = st.x + (K.r ? 1 : 0) - (K.l ? 1 : 0), iy = st.y + (K.u ? 1 : 0) - (K.d ? 1 : 0), mag = Math.min(1, Math.hypot(ix, iy)); if (mag < .14 || shooting) mag = 0; if (mag) { auto = false; wait = 0; tour = tour && !!trip; face = null; act = ''; hint ||= t; }
      let wx = 0, wz = 0, fast = RIDE + 6 * ease(alt / STEP), top = WALK + (fast - WALK) * up; if (mag) { const l = Math.hypot(ix, iy); ix /= l; iy /= l; wx = (Math.sin(yaw) * iy - Math.cos(yaw) * ix) * mag * top; wz = (Math.cos(yaw) * iy + Math.sin(yaw) * ix) * mag * top; yaw -= ix * mag * dt * (ride ? 1.15 : 1.35) * (iy < -.3 ? .4 : 1); }
      if (auto && trip) {
        const left = trip.len - trip.s; if (left < .8) { me.x = trip.point(trip.len)[0]; me.z = trip.point(trip.len)[1]; arrive(); }
        else { const [px, pz] = trip.point(trip.s + (ride ? 5 : 2)), b = Math.atan2(px - me.x, pz - me.z), bend = Math.abs(turnTo(me.ry, Math.atan2(trip.point(trip.s + 9)[0] - me.x, trip.point(trip.s + 9)[1] - me.z))); top = Math.min(top, .8 + left * .9, ride ? WALK + (fast - WALK - clamp(bend, 0, 1.4) * 4.2) * up : WALK); wx = Math.sin(b) * top; wz = Math.cos(b) * top; hint ||= t; }
      }
      const e = 1 - Math.exp(-dt * (ride ? 3.2 : 6)), was = speed; vx += (wx - vx) * e; vz += (wz - vz) * e; speed = Math.hypot(vx, vz); if (speed < .05) speed = vx = vz = 0;
      if (auto && trip) { trip.s = Math.min(trip.len, trip.s + speed * dt); const [x, z] = trip.point(trip.s); me.x += (x - me.x) * Math.min(1, dt * 7); me.z += (z - me.z) * Math.min(1, dt * 7); }
      else if (speed) { const stuck = !open(me.x, me.z), nx = me.x + vx * dt, nz = me.z + vz * dt; if (stuck || open(nx, me.z)) me.x = nx; else vx = 0; if (stuck || open(me.x, nz)) me.z = nz; else vz = 0; if (stuck && alt < 2 && G.at(me.x, me.z) > 2) { const s = G.spot(me.x, me.z); if (s) [me.x, me.z] = s; } }
      if (trip && !auto) { const a = trip.along(me.x, me.z); trip.s = a.s; if (a.off > 14 && ++tick % 40 === 0) { const p = G.route(me.x, me.z, ...trip.point(trip.len)); if (p) { trip = { ...measure(p), key: trip.key, s: 0 }; lay(trip); } } if (trip.len - trip.s < 3 && a.off < 4) arrive(); } if (trip) trailM.uniforms.s.value = trip.s;
      if (wait && t > wait) { wait = 0; lead(); }
      // your body: turned the way you go, leaning into the board
      const ry0 = me.ry; if (speed > .2) me.ry += turnTo(me.ry, Math.atan2(vx, vz)) * (1 - Math.exp(-dt * (ride ? 4 : 6))); if (dt) { const k = 1 - Math.exp(-dt * 5); bank += (clamp(-turnTo(ry0, me.ry) / dt * speed * .035, -.3, .3) - bank) * k; lean += (clamp(speed * .011 + (speed - was) / dt * .022, -.16, .22) - lean) * k; } me.rx = up * lean; me.rz = up * bank; frames(act && t < actEnd ? act : '', speed, dt);
      // the camera follows the way ahead, unless someone is looking around
      if (auto && trip && t - looked > 2.2) { const [x, z] = trip.point(trip.s + (ride ? 13 : 7)); yaw += clamp(turnTo(yaw, Math.atan2(x - me.x, z - me.z)), -1.4, 1.4) * (1 - Math.exp(-dt * 1.9)); pitch += (-.04 - pitch) * (1 - Math.exp(-dt * 1.2)); }
      if (face) { yaw += turnTo(yaw, face.yaw) * (1 - Math.exp(-dt * 1.7)); pitch += (face.pitch - pitch) * (1 - Math.exp(-dt * 1.4)); if (speed < .3 && !act) me.ry += turnTo(me.ry, face.yaw) * (1 - Math.exp(-dt * 3)); }
      const p = pose(); dist += (p.d - dist) * (p.d < dist ? 1 - Math.exp(-dt * 45) : 1 - Math.exp(-dt * 2.6)); setCam(p, dist); cam.position.copy(out); ctl.target.copy(aim);
      // the words and the small map, a few times a second
      if (++tick % 3 === 0) dial(); if (tick % 12) return; spotNow(); sort(); if (t > card) H.classList.remove('told'); if (hint && t > hint + 4) H.classList.add('knows');
      const left = trip ? trip.len - trip.s : 0; text(way.firstChild, trip ? trip.key ? name(trip.key) : 'Your spot' : wait ? `Next: ${name(next() ?? '')}` : alt > 2 ? `Flying ${Math.round(alt)} m up` : next() ? 'A tour of every place' : 'All places found'); text(way.children[1], trip ? `${Math.max(5, Math.round(left / 5) * 5)} m` : ''); text(way.lastChild, trip ? span(left, ride ? 7.5 : WALK) : ''); text(guideB, auto || wait ? 'Pause' : trip ? 'Carry on' : next() ? 'Guide me' : 'Go round again'); skipB.hidden = !trip || left < 40; H.classList.toggle('going', !!trip);
    },
  };
  const ro = new ResizeObserver(() => { cam.fov = cam.aspect < 1 ? 58 : 50; w.size(); if (!sheet.hidden) drawBig(); }); ro.observe(box); on.push(() => ro.disconnect());
  // in: from the map to the place that was picked there, or to the main gate and the whole length of the avenue
  H.walk = api; w.warm([craft, ...dusk.parts]).catch(() => {}); count(); cam.fov = box.clientWidth < box.clientHeight ? 58 : 50; w.size(); me.off = false; const from = spots[ui.from] && ui.from !== 'gate' ? ui.from : '', [x, z] = from ? spots[from].at : G.spot(AX + 4.5, -258), L = from ? spots[from].look : [AX, 12, 0]; text(where, from ? name(from) : name('gate')); fly(x, z, Math.atan2(L[0] - x, L[2] - z), () => H.classList.add('in')); setTimeout(() => q('.wguide').focus({ preventScroll: true }), 60);
  return api;
}
