import * as THREE from 'three';

/* Thousands of people at once. Everyone in the audience is first a small figure of under two hundred triangles, drawn in one go and
   moved by the graphics card alone; the ones nearest the camera are swapped for the full models of crowd.js. Both sides use the
   same distance from the same spot (uC, uR), so nobody is drawn twice or missed. */
const SKIN = 0, TOP = 1, LEGS = 2, HAIR = 3, LONG = 4;
function figure(q) {   // q: sides of the body; 0: the plain one of some fifty triangles, for people far away; 1: the same with two legs, to walk
  const P = [], N = [], K = [], S = [];
  // a rounded limb through rings [y, half width, half depth, z, part]
  const limb = (cx, sides, rings, arm = 0) => {
    const at = ([y, w, d, z = 0, part], i) => { const a = (i + .5) / sides * Math.PI * 2, x = Math.cos(a), k = Math.sin(a); return { p: [cx + x * w, y, z + k * d], n: [x, 0, k], part: typeof part === 'function' ? part(k) : part }; };
    for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < sides; i++) { const A = at(rings[r], i), B = at(rings[r], i + 1), C = at(rings[r + 1], i + 1), D = at(rings[r + 1], i), tilt = (rings[r][1] - rings[r + 1][1]) / (rings[r + 1][0] - rings[r][0]); for (const v of [A, D, C, A, C, B]) { P.push(...v.p); const l = Math.hypot(1, tilt); N.push(v.n[0] / l, tilt / l, v.n[2] / l); K.push(v.part); S.push(arm); } }
  };
  if (q < 2) {
    if (q) for (const s of [-1, 1]) limb(s * .085, 3, [[0, .065, .085, .01, LEGS], [.88, .1, .11, 0, LEGS]]); else limb(0, 4, [[0, .13, .08, 0, LEGS], [.88, .17, .11, 0, LEGS]]); limb(0, 4, [[.8, .19, .12, 0, TOP], [1.32, .24, .13, 0, TOP], [1.47, .07, .07, 0, SKIN]]);
    limb(0, 4, [[1.45, .07, .07, 0, SKIN], [1.62, .1, .12, 0, SKIN], [1.77, .05, .06, 0, HAIR]]); for (const s of [-1, 1]) limb(s * .235, 3, [[.8, .04, .045, .02, SKIN], [1.41, .075, .08, 0, TOP]], s);
  } else {
  for (const s of [-1, 1]) limb(s * .085, q > 5 ? 5 : 4, [[0, .05, .075, .02, LEGS], [.45, .062, .07, 0, LEGS], [.88, .088, .1, 0, LEGS]]);
  limb(0, q, [[.8, .155, .105, 0, TOP], [1.02, .15, .1, 0, TOP], [1.3, .205, .115, 0, TOP], [1.42, .17, .09, 0, TOP], [1.47, .06, .06, 0, SKIN]]);
  const face = k => (k > .1 ? SKIN : HAIR);
  limb(0, q, [[1.45, .052, .055, 0, SKIN], [1.53, .062, .075, .005, face], [1.62, .083, .1, 0, face], [1.7, .08, .1, -.01, HAIR], [1.76, .045, .055, -.01, HAIR], [1.775, .001, .001, -.01, HAIR]]);
  limb(0, 4, [[1.24, .1, .03, -.105, LONG], [1.6, .085, .05, -.07, LONG]]);   // long hair, for some
  for (const s of [-1, 1]) limb(s * .235, 4, [[.8, .028, .03, .02, SKIN], [1.08, .036, .04, 0, SKIN], [1.16, .05, .052, 0, TOP], [1.41, .062, .066, 0, TOP]], s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); return g;
}
const far = 'float dC = length(vec3(instanceMatrix[3].x - uC.x, uC.y, instanceMatrix[3].z - uC.z)); float shown = step(uR, dC);';

// their shadows: one soft streak each, along the ground away from the sun, never darker where two meet
export const streakGeo = () => new THREE.PlaneGeometry(.52, 1).rotateX(-Math.PI / 2).translate(0, 0, .5);
export const streakMat = (sun, u = { uC: { value: new THREE.Vector3() }, uR: { value: 0 } }) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, uniforms: { ...u, L: { value: sun } },
    vertexShader: `uniform vec3 uC, L; uniform float uR; varying vec2 q; void main(){ ${far} q = vec2(position.x / .26, position.z); vec2 d = -L.xz / L.y * 1.7, s = normalize(vec2(d.y, -d.x)); vec3 w = instanceMatrix[3].xyz + vec3(d.x * position.z + s.x * position.x, .03, d.y * position.z + s.y * position.x) * shown; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: 'varying vec2 q; void main(){ if (abs(q.x) > mix(.62, .95, sin(q.y * 3.1))) discard; gl_FragColor = vec4(.03, .04, .07, .46); }' });

// what the simple figures wear and how they move
export function plainMat(u) {
  const mat = new THREE.MeshStandardMaterial({ roughness: .9, envMapIntensity: 1.5 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aK, aS; attribute vec3 iD, iC; uniform float uT, uR; uniform vec3 uC; varying vec3 vT; float lift, beat;
      vec2 turn(vec2 p, float a){ float c = cos(a), d = sin(a); return vec2(c * p.x - d * p.y, d * p.x + c * p.y); }`)
      .replace('#include <beginnormal_vertex>', `beat = uT * (4.6 + iD.z * 1.4) + iD.x; float up = iD.y > 1.5 ? 1. : iD.y > .5 ? step(0., aS * (iD.z - .5)) : 0.; lift = aS == 0. ? 0. : up > .5 ? 1.95 + fract(iD.x * 5.3 + aS * .23) * .85 + .22 * sin(beat) : .1 + .08 * sin(beat * .5);
      vec3 objectNormal = normal; objectNormal.xy = turn(objectNormal.xy, aS * lift);`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; if (aS != 0.) { vec2 sh = vec2(aS * .24, 1.4); transformed.xy = sh + turn(transformed.xy - sh, aS * lift); }
      transformed.x += sin(beat * .5) * .035 * transformed.y * clamp(iD.y, 0., 1.); if (iD.y < -.5) transformed.z += aK > 1.5 && aK < 2.5 ? sin(uT * 6.2 + iD.x + step(0., position.x) * 3.1416) * .34 * max(0., 1. - position.y / .88) : aS * sin(uT * 6.2 + iD.x) * .3 * max(0., 1.41 - position.y); transformed.y += iD.y > 1.5 ? max(0., sin(beat)) * .16 : 0.; ${far} if (aK > 3.5 && iD.z > .42) transformed = vec3(0., 1.5, 0.); transformed *= shown;
      vec3 skin = mix(vec3(.13, .062, .034), vec3(.40, .22, .13), fract(iD.x * 3.7)), legs = iD.z < .4 ? vec3(.02, .03, .07) : iD.z < .75 ? vec3(.012) : vec3(.2, .15, .1);
      vT = aK < .5 ? skin : aK < 1.5 ? iC : aK < 2.5 ? legs : vec3(.012, .009, .008);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;').replace('#include <color_fragment>', 'diffuseColor.rgb *= vT;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .16;');
  };
  return mat;
}
// the same for the passers-by of crowd.js when they are far away: someone at a stroll with mood -1
export function makePlain(sun, n) {
  const u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uR: { value: 0 } }, g = figure(1), iD = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), iC = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('iD', iD); g.setAttribute('iC', iC);
  const o = new THREE.InstancedMesh(g, plainMat(u), n); for (const q of [iD, iC, o.instanceMatrix]) q.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.receiveShadow = true; return { o, iD, iC, uT: u.uT, n: 0, max: n };
}

/** list: { x, z, y, ry, size, tint: [r, g, b], phase, mood } where mood 0 stands, 1 sways with a hand up, 2 jumps with both arms up. */
export function makeField(scene, list, sun, lite) {
  const u = { uT: { value: 0 }, uC: { value: new THREE.Vector3(0, 1e5, 0) }, uR: { value: 0 } }, n = list.length;
  const mat = plainMat(u);
  // by squares of the ground: those out of the picture are not drawn, and those far away are drawn with the plain figure
  const cells = new Map(), dm = new THREE.Object3D(), SIDE = 30, sm = streakMat(sun, u), sg = streakGeo(), geos = [figure(lite ? 5 : 7), figure(0)], sets = [];
  for (const p of list) { const k = Math.floor(p.x / SIDE) + ',' + Math.floor(p.z / SIDE); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); }
  for (const l of cells.values()) {
    const m = l.length, iD = new THREE.InstancedBufferAttribute(new Float32Array(m * 3), 3), iC = new THREE.InstancedBufferAttribute(new Float32Array(m * 3), 3), body = geos.map(q => { const g = new THREE.BufferGeometry(); for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.setAttribute('iD', iD); g.setAttribute('iC', iC); return new THREE.InstancedMesh(g, mat, m); }), shade = new THREE.InstancedMesh(sg, sm, m);
    l.forEach((p, i) => { dm.position.set(p.x, p.y, p.z); dm.rotation.set(0, p.ry, 0); dm.scale.setScalar(p.size); dm.updateMatrix(); body[0].setMatrixAt(i, dm.matrix); iD.setXYZ(i, p.phase, p.mood, p.tone); iC.setXYZ(i, ...p.tint); });
    body[1].instanceMatrix = shade.instanceMatrix = body[0].instanceMatrix; shade.renderOrder = 2; body[1].visible = false;
    for (const o of [...body, shade]) { o.computeBoundingSphere(); o.boundingSphere.radius += 2; o.matrixAutoUpdate = false; scene.add(o); } for (const o of body) o.receiveShadow = true; sets.push({ body, c: body[0].boundingSphere.center, r: body[0].boundingSphere.radius, plain: false });
  }
  const plainer = (c, k) => { for (const s of sets) { const d = (Math.hypot(s.c.x - c.x, s.c.z - c.z, c.y) - s.r) / k, far = d > (lite ? 40 : 65) + (s.plain ? -4 : 4); if (far !== s.plain) { s.plain = far; s.body[0].visible = !far; s.body[1].visible = far; } } };

  // who stands near enough for the full models: the nearest `most` within `reach` metres, looked up again as the camera moves
  const d2 = new Float32Array(n), order = new Float32Array(n), was = new THREE.Vector3(1e6, 0, 0); let near = [], had = 0;
  return { u, get near() { return near; }, update(t, cam, k = 1) { u.uT.value = t; plainer(cam.position, k); },
    pick(cam, most, reach) {
      const c = cam.position; if (was.distanceToSquared(c) < 1 && reach === had) return near; was.copy(c); had = reach; let k = 0; const lim = reach * reach;
      for (let i = 0; i < n; i++) { const p = list[i], x = p.x - c.x, z = p.z - c.z, d = d2[i] = x * x + z * z + c.y * c.y; if (d < lim) order[k++] = d; }
      const cut = k > most ? order.subarray(0, k).sort()[most] : lim; near = []; if (k) for (let i = 0; i < n; i++) if (d2[i] < cut) near.push(list[i]);
      u.uC.value.copy(c); u.uR.value = Math.sqrt(cut); return near;
    } };
}
