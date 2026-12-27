import * as THREE from 'three';
import { makePlain, streakGeo, streakMat } from './audience.js';

/* Real people, many at once. Each avatar is drawn with instancing; its motion-captured bone
   matrices live in a texture, so the graphics card does the skinning and the blending between frames.
   Avatars and motion: Microsoft Rocketbox (MIT). */
const gunzip = async b => ('DecompressionStream' in window ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  : (await import('three/addons/libs/fflate.module.js')).gunzipSync(new Uint8Array(b)).buffer);   // browsers from before 2023
// the .bin files are gzipped on disk; some hosts unpack them on the way, so look before unpacking
export async function unpack(blob) {
  const b = await (await blob).arrayBuffer(), h = new Uint8Array(b, 0, 2); return h[0] === 31 && h[1] === 139 ? gunzip(b) : b;
}

// the people and their clips, enough to place everyone; fillCrowd adds bodies, skins and motion later
export function crowdModels(meta, few = false) { return { fps: meta.fps, bones: meta.bones, models: meta.people.filter((p, i) => !few || i % 2 === (i < 5 ? 0 : 1)).map(p => ({ ...p, female: p.name[0] === 'F' })) }; }
export async function fillCrowd(data, buf, url, texLoader) {
  const arr = (T, [o, n]) => new T(buf, o, n), W = data.bones * 3;
  await Promise.all(data.models.map(async p => {
    const map = await texLoader(url + p.name + '.webp'), bones = new THREE.DataTexture(arr(Uint16Array, p.anim), W, p.frames, THREE.RGBAFormat, THREE.HalfFloatType); bones.needsUpdate = true;
    const lods = p.lod.map(l => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr(Float32Array, p.pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(arr(Int8Array, p.nor), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(arr(Uint16Array, p.uv), 2, true)); g.setAttribute('ji', new THREE.BufferAttribute(arr(Uint8Array, p.ji), 4)); g.setAttribute('jw', new THREE.BufferAttribute(arr(Uint8Array, p.jw), 4, true)); g.setIndex(new THREE.BufferAttribute(arr(Uint16Array, l), 1)); return g; });
    Object.assign(p, { map, bones, lods });
  }));
}

const skin = /* glsl */`
attribute vec4 ji, jw, iAnim; attribute vec3 iTint; uniform sampler2D tBones; uniform float uF;
vec4 sk0, sk1, sk2;
void pose(){
  float f = mod(uF * iAnim.w + iAnim.z, iAnim.y), a = floor(f), b = mod(a + 1., iAnim.y), k = f - a; int ra = int(iAnim.x + a), rb = int(iAnim.x + b);
  sk0 = sk1 = sk2 = vec4(0.);
  for (int i = 0; i < 4; i++){ float w = jw[i]; if (w <= 0.) continue; int c = int(ji[i]) * 3;
    sk0 += w * mix(texelFetch(tBones, ivec2(c, ra), 0), texelFetch(tBones, ivec2(c, rb), 0), k);
    sk1 += w * mix(texelFetch(tBones, ivec2(c + 1, ra), 0), texelFetch(tBones, ivec2(c + 1, rb), 0), k);
    sk2 += w * mix(texelFetch(tBones, ivec2(c + 2, ra), 0), texelFetch(tBones, ivec2(c + 2, rb), 0), k); }
}`;

// field: the audience of audience.js, of whom the nearest `most` are drawn here
export function makeCrowd(scene, { models, fps }, people, sunDir, field, most = 0) {
  const spare = Math.ceil(most / models.length * 1.6);
  const uF = { value: 0 }, uE = { value: .16 }, own = people.filter(p => p.body).map(p => p.model), groups = [...models, ...own].map((m, i) => {
    const list = people.filter(p => p.model === m), n = Math.max(1, list.length + (i < models.length ? spare : 0));
    const mat = new THREE.MeshStandardMaterial({ map: m.map, alphaTest: .45, roughness: .82, side: THREE.DoubleSide, envMapIntensity: 1.7 }), tB = { value: m.bones };
    mat.onBeforeCompile = s => {
      s.uniforms.tBones = tB; s.uniforms.uF = uF; s.uniforms.uE = uE;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + skin + '\nvarying vec3 vTint; varying float vH;')
        .replace('#include <beginnormal_vertex>', 'pose(); vTint = iTint; vH = position.y; vec3 objectNormal = vec3(dot(sk0.xyz, normal), dot(sk1.xyz, normal), dot(sk2.xyz, normal));')
        .replace('#include <begin_vertex>', 'vec4 q0 = vec4(position, 1.); vec3 transformed = vec3(dot(sk0, q0), dot(sk1, q0), dot(sk2, q0));');
      // give tops their own colour, keeping the folds and leaving skin alone
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint; varying float vH; uniform float uE;')
        .replace('#include <map_fragment>', `vec4 tx = texture2D(map, vMapUv); float cloth = step(.5, vMapUv.x) * step(.5, vMapUv.y) * smoothstep(.76, .97, tx.a) * smoothstep(.93, .99, vH) * step(0., vTint.x);
          float lum = dot(tx.rgb, vec3(.3, .59, .11)); tx.rgb = mix(tx.rgb, vTint * (.28 + 1.5 * sqrt(lum)), cloth * .9); diffuseColor *= tx;`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * uE;');
    };
    // each person's true shadow, flattened on to the ground along the sun's direction
    const sh = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
      uniforms: { tBones: tB, uF, L: { value: sunDir } }, vertexShader: 'uniform vec3 L;' + skin + 'void main(){ pose(); vec4 q = vec4(position, 1.); vec4 w = instanceMatrix * vec4(dot(sk0, q), dot(sk1, q), dot(sk2, q), 1.); float g = instanceMatrix[3].y; float h = max(0., w.y - g); w.xz -= L.xz / L.y * h; w.y = g + .02; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'void main(){ gl_FragColor = vec4(.03, .04, .07, .5); }' });
    const mk = (geo, mt, order) => { const g = geo.clone(), an = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), ti = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); an.setUsage(THREE.DynamicDrawUsage); ti.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iAnim', an); g.setAttribute('iTint', ti); const o = new THREE.InstancedMesh(g, mt, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.frustumCulled = false; o.renderOrder = order; scene.add(o); return { o, an, ti, n: 0, max: n }; };
    const near = mk(m.lods[0], mat, 0), far = mk(m.lods[1], mat, 0), shade = mk(m.lods[1], sh, 2); near.o.receiveShadow = far.o.receiveShadow = true;
    return { list, near, far, shade };
  });
  // further off than their true shadows reach, everyone has a plain streak instead
  const streak = { o: new THREE.InstancedMesh(streakGeo(), streakMat(sunDir), people.length + most), n: 0, max: people.length + most }; streak.o.frustumCulled = false; streak.o.renderOrder = 2; streak.o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(streak.o);
  // and at that size a plain figure does for the person too: moving a whole skeleton is what costs the graphics chip most here
  const plain = makePlain(sunDir, people.length + most); scene.add(plain.o); const moodOf = p => p.move ? -1 : { cheer: 2, dance: 1, dance2: 1 }[Object.keys(p.model.clips).find(k => p.model.clips[k] === p.clip)] ?? 0;
  const dress = p => { const i = plain.n++; plain.o.setMatrixAt(i, dm.matrix); plain.iD.setXYZ(i, p.phase, p.mood ??= moodOf(p), p.tone ??= (p.phase * 7.3) % 1); if (p.tint[0] < 0) plain.iC.setXYZ(i, .3, .3, .32); else plain.iC.setXYZ(i, ...p.tint); };
  const dm = new THREE.Object3D(), put = (s, p) => { if (s.n >= s.max) return; const i = s.n++; s.o.setMatrixAt(i, dm.matrix); if (s === streak) return; s.an.setXYZW(i, p.clip.start, p.clip.count, p.phase, p.rate); s.ti.setXYZ(i, ...p.tint); };
  // you: someone walking about (walk.js). People step aside for them, and out of the view from the camera behind them
  const api = { reach: 260, detail: 60, field: 70, you: null, scale: 1, simple: 60, room: 1.15, floor: null, glow: uE, update(t, cam) {
    uF.value = t * fps; const you = api.you, vx = you ? cam.position.x - you.x : 0, vz = you ? cam.position.z - you.z : 0, vl = vx * vx + vz * vz || 1; const V = cam.matrixWorldInverse.elements, wide = Math.tan(cam.fov * Math.PI / 360) * cam.aspect;
    const place = (g, p) => {
      if (p.off) return; let x = p.x, z = p.z, y = p.y || 0; if (p !== you && y < .3 && api.floor) y = (p.move ? api.floor(x, z) : p.fl ??= api.floor(x, z)) + .012;   // on the road or the path, not in it
      if (you && p !== you && (p.y || 0) < 1) { const k = Math.max(0, Math.min(1, ((x - you.x) * vx + (z - you.z) * vz) / vl)), ax = x - you.x - vx * k, az = z - you.z - vz * k, l = Math.hypot(ax, az), R = api.room; if (l < R) { const f = l > .01 ? (R - l) / l : R; x += ax * f; z += az * f || f; } }
      const deep = -(V[2] * x + V[6] * (p.y || 0) + V[10] * z + V[14]); if (p !== you && (deep < -8 || Math.abs(V[0] * x + V[4] * (p.y || 0) + V[8] * z + V[12]) > wide * Math.max(0, deep) + 8)) return;   // out of the picture, their shadow too
      dm.position.set(x, y, z); dm.rotation.set(p.rx || 0, p.ry, p.rz || 0, 'YXZ'); dm.scale.setScalar(p.size); dm.updateMatrix(); const d = Math.hypot(x - cam.position.x, z - cam.position.z, cam.position.y); if (p !== you && plain.n < plain.max && d > api.simple * Math.max(.7, api.scale)) dress(p); else put(d < api.detail * api.scale ? g.near : g.far, p);
      if (d > api.reach * api.scale && p !== you) put(streak, p); else { if (p === you) { dm.position.y = p.floor || 0; dm.updateMatrix(); } put(g.shade, p); }
    };
    streak.n = plain.n = 0; plain.uT.value = t; for (const g of groups) { g.near.n = g.far.n = g.shade.n = 0; for (const p of g.list) { p.move?.(t, p); place(g, p); } }
    if (field) for (const p of field.pick(cam, Math.round(most * api.scale), api.field * api.scale)) place(groups[p.who % models.length], p);
    // only the filled part of each list goes to the graphics chip
    plain.o.count = plain.n; plain.o.visible = plain.n > 0; if (plain.n) for (const a of [plain.o.instanceMatrix, plain.iD, plain.iC]) { a.clearUpdateRanges(); a.addUpdateRange(0, plain.n * a.itemSize); a.needsUpdate = true; }
    streak.o.count = streak.n; streak.o.visible = streak.n > 0; streak.o.instanceMatrix.clearUpdateRanges(); if (streak.n) { streak.o.instanceMatrix.addUpdateRange(0, streak.n * 16); streak.o.instanceMatrix.needsUpdate = true; }
    for (const g of groups) for (const s of [g.near, g.far, g.shade]) { s.o.count = s.n; s.o.visible = s.n > 0; if (s.n) for (const a of [s.o.instanceMatrix, s.an, s.ti]) { a.clearUpdateRanges(); a.addUpdateRange(0, s.n * a.itemSize); a.needsUpdate = true; } }
  } };
  return api;
}
