import * as THREE from 'three';

/* The main stage, drawn after VIT-AP's own film of VITopia 2026: a wide deck under a lit truss roof with the name on top,
   a runway out to a second platform among the audience, three folded screens on a tower at either side, smoke jets, and a
   fenced aisle back to the sound desk. It is larger than that one, to suit the ground it stands on.
   Metres, from the middle of the deck's back edge: x to the audience's right, y up, z towards the audience. */
export const DECK = 1.8, RUN = 40, TIP = 48, DESK = 76;   // deck height; where the runway meets its platform; the platform's far edge; the sound desk

// ground the audience must leave free: the pit in front of the fence, the aisle and the sound desk
export const fenced = (x, z) => { const a = Math.abs(x); return z < 23.6 || (a < 5.6 && z < RUN) || (a < 13.6 && z > RUN - 3.6 && z < TIP + 3.6) || (a < 2.5 && z < DESK) || (a < 6.4 && z > DESK - 6 && z < DESK + 6); };

export function buildStage({ scene, kit, M, std, led, canvasTex, origin, lite }) {
  const { put, within, region, boxGeo, cube, bit, bar, V } = kit, [sx, sz] = origin, glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
  const strip = glow(0xe9fbff, 1.25), teal = glow(0x35d6c6), lamp = glow(0xffd9a0, 1.2), cloth = std(0x121317, { roughness: .95 }), red = std(0x9c1c2c, { roughness: .25, metalness: .3 });
  // a square lattice girder from a to b
  const truss = (a, b, w = .45, step = 1.5) => {
    const d = b.clone().sub(a), n = Math.max(2, Math.round(d.length() / step)), up = Math.abs(d.y) > .5 ? [V(w, 0, w), V(-w, 0, w), V(-w, 0, -w), V(w, 0, -w)] : Math.abs(d.x) > .5 ? [V(0, w, w), V(0, -w, w), V(0, -w, -w), V(0, w, -w)] : [V(w, w, 0), V(-w, w, 0), V(-w, -w, 0), V(w, -w, 0)];
    up.forEach((o, i) => { bar(a.clone().add(o), b.clone().add(o), .06, M.steel); if (lite && i % 2) return; for (let k = 0; k < n; k++) bar(a.clone().addScaledVector(d, k / n).add(o), a.clone().addScaledVector(d, (k + 1) / n).add(up[(i + 1) % 4]), .03, M.steel); });
  };
  const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.3)), ry = Math.atan2(-(z1 - z0), x1 - x0), w = L / n, q = lite ? 5 : 9; for (let i = 0; i < n; i++) within(x0 + (x1 - x0) * (i + .5) / n, 0, z0 + (z1 - z0) * (i + .5) / n, ry, () => { for (const y of [.14, 1.14]) bit(M.steel, w * .97, .05, .05, 0, y, 0); for (let j = 0; j < q; j++) bit(M.steel, .03, 1, .03, (j / (q - 1) - .5) * w * .95, .64, 0); }); };
  // a hanging column of loudspeakers, curling in towards the bottom
  const array = (x, y, z, n) => { for (let i = 0; i < n; i++) put(boxGeo(2.1, .62, 1.15), M.dark, x, y - i * .68, z - i * i * .016, 0, i * .035); };

  region(sx, sz, () => {
    // deck, its cloth skirt and a lit edge
    cube(48, DECK - .12, 18, cloth, 0, 0, 9); cube(48.3, .12, 18.3, std(0x24262c, { roughness: .35 }), 0, DECK - .12, 9);
    for (const s of [-1, 1]) cube(21.3, .1, .1, teal, s * 13.45, DECK - .3, 18.17);
    // runway and platform, edged with light
    cube(5, DECK - .12, RUN - 18, cloth, 0, 0, 18 + (RUN - 18) / 2); cube(5.1, .12, RUN - 18, M.dark, 0, DECK - .12, 18 + (RUN - 18) / 2); cube(20, DECK - .12, TIP - RUN, cloth, 0, 0, (RUN + TIP) / 2); cube(20.2, .12, TIP - RUN + .2, M.dark, 0, DECK - .12, (RUN + TIP) / 2);
    for (const s of [-1, 1]) { cube(.14, .1, RUN - 18.4, strip, s * 2.45, DECK, 18.2 + (RUN - 18.4) / 2); cube(.14, .1, TIP - RUN, strip, s * 9.95, DECK, (RUN + TIP) / 2); cube(7.4, .1, .14, strip, s * 6.2, DECK, RUN); } cube(20, .1, .14, strip, 0, DECK, TIP);
    // roof on six towers
    for (const s of [-1, 1]) { for (const z of [.6, 9.6, 18.8]) { truss(V(s * 25.6, 0, z), V(s * 25.6, 17, z)); cube(2.4, .5, 2.4, M.conc, s * 25.6, 0, z); } truss(V(s * 25.6, 17, .6), V(s * 25.6, 17, 18.8)); }
    for (const z of [.6, 6.6, 12.7, 18.8]) truss(V(-25.6, 17, z), V(25.6, 17, z)); put(boxGeo(54, .14, 21), cloth, 0, 18, 9.6, 0, .045);
    for (const s of [-1, 1]) put(boxGeo(.08, 15.4, 17.6), cloth, s * 24.8, 9.4, 9.4);   // side drapes
    for (const [z, y] of [[18.8, 16.2], [12.7, 16.2]]) for (let i = 0; i < 16; i++) { const x = -22.5 + i * 3; put(new THREE.CylinderGeometry(.2, .27, .6, 10), M.dark, x, y, z, 0, -.55); put(new THREE.CircleGeometry(.21, 10), lamp, x, y - .27, z + .17, 0, 1.02); }
    // loudspeakers: two flown columns and a row of bass boxes along the front
    for (const s of [-1, 1]) { truss(V(s * 25.6, 16.2, 18.8), V(s * 30.4, 16.2, 18.8)); array(s * 29.2, 15.2, 18.9, 13); for (let i = 0; i < 10; i++) cube(1.75, 1.15, 1.3, M.dark, s * (4.6 + i * 2), 0, 19.6); }
    // the back wall of the big screen, and the towers of the side screens
    cube(33.8, 14.4, .5, M.dark, 0, DECK, 1); for (const s of [-1, 1]) for (const x of [19.2, 22.6]) cube(2.9, 14.4, .4, M.dark, s * x, DECK, 1.5);
    for (const s of [-1, 1]) { for (const x of [33, 42]) { truss(V(s * x, 0, 11), V(s * x, 15.6, 11)); cube(2.6, .8, 3.4, M.conc, s * x, 0, 10.6); } truss(V(s * 33, 15.6, 11), V(s * 42, 15.6, 11)); }
    // the band: drum riser and kit, keyboards, amplifiers, floor monitors, microphones
    cube(6, .6, 5, M.dark, 0, DECK, 5.4); cube(6.05, .08, .08, teal, 0, DECK + .5, 7.93); for (const [x, y, z, r, h] of [[0, 2.85, 6.4, .44, .52], [-.8, 3.25, 6.3, .25, .3], [.2, 3.4, 6.2, .23, .28], [.9, 3, 6.4, .3, .42]]) put(new THREE.CylinderGeometry(r, r, h, 20), red, x, y, z); for (const x of [-1.3, 1.3]) put(new THREE.CylinderGeometry(.36, .36, .02, 20), M.gold, x, 3.75, 6.2, 0, .2);
    for (const s of [-1, 1]) { cube(2.4, .14, .7, M.dark, s * 8.5, DECK + .95, 8.6); cube(.1, .95, .5, M.steel, s * 8.5, DECK, 8.6); for (let i = 0; i < 3; i++) cube(1.3, 1.5, .8, M.dark, s * (11.5 + i * 1.7), DECK, 4.6); for (let i = 0; i < 4; i++) put(boxGeo(1, .42, .6), M.dark, s * (4 + i * 4.6), DECK + .22, 17, 0, -.5); bar(V(s * 5, DECK, 13.6), V(s * 5, DECK + 1.45, 13.6), .025, M.steel); }
    // smoke jets
    for (const [x, z] of JETS) cube(.5, .4, .5, M.dark, x, DECK, z);
    // fences: along the front, round the runway and its platform, and both sides of the aisle
    for (const s of [-1, 1]) { fence(s * 31, 23, s * 5, 23); fence(s * 5, 23, s * 5, RUN - 3); fence(s * 5, RUN - 3, s * 13, RUN - 3); fence(s * 13, RUN - 3, s * 13, TIP + 3); fence(s * 13, TIP + 3, s * 1.9, TIP + 3); fence(s * 1.9, TIP + 3, s * 1.9, DESK - 5); fence(s * 1.9, DESK - 5, s * 5.8, DESK - 5); fence(s * 5.8, DESK - 5, s * 5.8, DESK + 5); } fence(-5.8, DESK + 5, 5.8, DESK + 5);
    // the sound and light desk under its roof, and two relay towers of loudspeakers
    cube(9, .5, 6.4, M.dark, 0, 0, DESK); for (const a of [-1, 1]) for (const b of [-1, 1]) bar(V(a * 4.3, .5, DESK + b * 3), V(a * 4.3, 4.4, DESK + b * 3), .09, M.steel); put(boxGeo(9.8, .12, 7.2), M.white, 0, 4.5, DESK, 0, .05); cube(6.4, 1, 1, cloth, 0, .5, DESK - 1.4); for (let i = 0; i < 4; i++) put(boxGeo(1.1, .5, .05), glow(0x6fb6d8), -2.4 + i * 1.6, 1.75, DESK - 1.5, 0, .3);
    for (const s of [-1, 1]) { truss(V(s * 34, 0, 64), V(s * 34, 12, 64), .4); cube(2.6, .7, 2.6, M.conc, s * 34, 0, 64); array(s * 34, 11.4, 65.1, 7); }
  });

  // what is lit from inside: single planes, placed directly in the scene
  const at = (x, z) => [sx - x, sz - z], live = [], plane = (w, h, m, x, y, z, turn = 0) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), [X, Z] = at(x, z); o.position.set(X, y, Z); o.rotation.y = Math.PI + turn; scene.add(o); return o; };
  const wall = new THREE.MeshBasicMaterial({ map: led, toneMapped: false }); live.push(wall); plane(33, 13.6, wall, 0, DECK + 7.2, 1.28);
  // part of the picture, for a screen that shows only a slice of it
  const slice = (o, u0, u1, v0, v1) => { const uv = o.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i)); };
  for (const [s, c] of [[-1, .345], [1, .625]]) for (let i = -1; i < 2; i++) { const turn = i ? .32 : -.32, o = plane(4.5, 12, wall, s * 37.5 + i * 4.3, 8.6, 12.2, turn), b = new THREE.Mesh(new THREE.BoxGeometry(4.7, 12.3, .25), M.dark); slice(o, c + (i - .5) * .115, c + (i + .5) * .115, .02, .75); b.position.copy(o.position).add(V(Math.sin(turn) * .16, 0, Math.cos(turn) * .16)); b.rotation.y = turn; b.castShadow = true; scene.add(b); }
  const pattern = canvasTex(64, 320, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0f7f86'); g.addColorStop(.5, '#e9a63a'); g.addColorStop(1, '#8c2a5e'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffffff66'; x.lineWidth = 5; for (let y = -20; y < h; y += 34) { x.beginPath(); x.moveTo(0, y); x.lineTo(w / 2, y + 26); x.lineTo(w, y); x.stroke(); } }), side = new THREE.MeshBasicMaterial({ map: pattern, toneMapped: false }); live.push(side);
  for (const s of [-1, 1]) for (const x of [19.2, 22.6]) plane(2.6, 13.6, side, s * x, DECK + 7.2, 1.72);
  const name = canvasTex(1024, 224, (x, w, h) => { x.clearRect(0, 0, w, h); x.font = '700 236px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const g = x.createLinearGradient(0, 20, 0, h - 20); g.addColorStop(0, '#ff7a3c'); g.addColorStop(1, '#e2301c'); x.lineJoin = 'round'; x.lineWidth = 14; x.strokeStyle = '#ffd37a'; x.strokeText('VIT-AP', w / 2, h / 2 + 8, w - 40); x.fillStyle = g; x.fillText('VIT-AP', w / 2, h / 2 + 8, w - 40); });
  plane(15.4, 3.37, new THREE.MeshBasicMaterial({ map: name, alphaTest: .5, side: THREE.DoubleSide, toneMapped: false }), 0, 19.9, 19.3);

  // smoke: each jet blows for a moment, one after another
  const uT = { value: 0 }, smoke = new THREE.InstancedMesh(new THREE.CylinderGeometry(1.25, .12, 8, 18, 10, true).translate(0, 4, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT },
    vertexShader: 'uniform float uT; varying float h, k; varying vec3 n, e; varying vec2 q; void main(){ float i = instanceMatrix[3].x * .37 + instanceMatrix[3].z * .11; float c = fract(uT / 7. + fract(i)); k = smoothstep(0., .03, c) * (1. - smoothstep(.16, .34, c)); h = position.y / 8.; vec3 p = position; p.y *= .25 + .75 * smoothstep(0., .12, c); p.xz *= 1. + .35 * sin(uT * 9. + position.y * 1.7 + i) * h; vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.); q = vec2(atan(position.x, position.z), position.y - uT * 9.); n = normalize(vec3(position.x, 0., position.z)); e = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying float h, k; varying vec3 n, e; varying vec2 q; void main(){ float puff = .72 + .28 * sin(q.x * 3. + q.y * 1.6) * sin(q.y * .9 + 1.); float a = k * puff * (1. - smoothstep(.2, .95, h)) * pow(smoothstep(.1, 1., abs(dot(n, e))), 1.6) * .5; if (a < .01) discard; gl_FragColor = vec4(vec3(.93, .95, .98), a); }' }), JETS.length);
  const dm = new THREE.Object3D(); JETS.forEach(([x, z], i) => { const [X, Z] = at(x, z); dm.position.set(X, DECK + .4, Z); dm.updateMatrix(); smoke.setMatrixAt(i, dm.matrix); }); smoke.computeBoundingSphere(); smoke.renderOrder = 3; scene.add(smoke);

  return { wall, update(t) { uT.value = t; const k = 1.05 + Math.sin(t * 5) * .05; for (const m of live) m.color.setScalar(k); } };
}
const JETS = [[-9, TIP - .7], [9, TIP - .7], [-9, RUN + .8], [9, RUN + .8], [-22, 17.2], [22, 17.2]];
