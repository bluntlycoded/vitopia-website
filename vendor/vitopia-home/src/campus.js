import * as THREE from 'three';
import gsap from 'gsap';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildFestival, clearOfTrees, FEST_MARKS, STAGE, EYE } from './festival.js';
import { buildDetails } from './details.js';
import { buildReal, avenueTrees } from './real.js';
import { makeKit, stages } from './kit.js';
import { lampMat, litWalls } from './lamps.js';
import { makeFloor } from './floor.js';
import { unpack } from './crowd.js';

/* The VIT-AP campus: the Blender model (art-src/campus-blender) puts every footprint, road, court and pond
   where OpenStreetMap has it ((c) OpenStreetMap contributors, ODbL), checked against Google Earth imagery.
   On top: the close-up detail (details.js), the festival (festival.js), EZ-Tree trees (MIT), the sky and
   ground pictures (Poly Haven, CC0), and the picture, camera moves and fly-throughs of the earlier models.
   Units are metres: x east, y up, z south, Central Block at the origin, avenue north along x = -3.5. */

const U = '/campus3d/', AX = -3.5;
// the earlier model's coordinates (avenue towards +z) -> these: half a turn, with the avenue stretched to the real gate
const oz = z => z <= 92 ? z + 18 : z >= 226 ? z + 60 : 110 + (z - 92) * 176 / 134;
const O = (x, y, z) => [AX - x, y, -oz(z)];
const S = (x, y, z) => [STAGE[0] - x, y, STAGE[1] - z];   // beside the stage, wherever it stands
export const STOPS = {
  overview: { cam: O(-62, 92, 262), at: O(8, 4, 8), tall: { cam: O(-153, 150, 310), at: O(50, 87, 7) } },   // tall: for upright screens, where the words lie over the top
  stage: { cam: S(-46, 40, 136), at: S(-33, 4, 32), tall: { cam: S(-30, 46, 150), at: S(-2, 21, 16) } },
  crowd: { cam: S(...EYE), at: S(0, 5, 14) },
  parade: { cam: O(5.2, 2.1, 118), at: O(-.6, 2, 152) },
  gate: { cam: O(11, 4.6, 259), at: O(-2.5, 9.2, 222) },
  central: { cam: O(-12, 40, 112), at: O(0, 15, -10) },
  entrance: { cam: [-42, 15, -78], at: [-3, 9, -6] },
  academic: { cam: [30, 42, -62], at: [128, 10, -150] },
  hostels: { cam: [330, 46, 60], at: [175, 24, 150] },
  ladies: { cam: [-55, 72, 66], at: [-205, 18, 216], tall: { cam: [-40, 80, 60], at: [-180, 22, 216] } },   // from here the stage stands clear beside LH-3
  sports: { cam: [-200, 22, -30], at: [-137, 3, 29] },
  food: { cam: [-160, 26, 40], at: [-93, 4, 79] },
};
const CLOSE = ['crowd', 'parade', 'entrance'], STILL = ['crowd', 'gate', 'parade', 'entrance'];
// festival zones (the sports one is low, so that seen from the gate its label leaves the stage behind it in view)
export const MARKS = { ...FEST_MARKS, sports: [-130, 3, 27] };
// morning sun from the north-east, 42 degrees up, so that the fronts, which all face north, stand in the light as in the photographs of the campus
const SUN = new THREE.Vector3(Math.sin(.85) * .743, .669, -Math.cos(.85) * .743).normalize();

import { grab } from './grab.js';
import { gpu } from '../../../src/lib/gpu.ts';
const where = () => { const small = Math.min(screen.width, screen.height) < 700 || matchMedia('(pointer: coarse)').matches || gpu() !== 'fine'; /* a weak laptop gets the phones' lighter campus */ return { small, E: U + (small && 'DecompressionStream' in window ? 'ez/m/' : 'ez/') }; };
// everything the first picture needs, all at once: campus, trees, textures, then the festival's files and the crowd
// (from the home page only the campus itself: the festival's files and the crowd wait until someone opens it)
export function warm(full = false) { const { small, E } = where(), F = U + (small && 'DecompressionStream' in window ? 'people/m/' : 'people/');
  for (const u of [U + 'campus.glb', U + 'trees.json', U + 'labels.json', E + 'trees.json', E + 'trees.bin', E + 'sky.webp', ...(full ? [E + 'bark.webp', E + 'leaf_oak.webp', E + 'leaf_ash.webp', E + 'grass_d.webp', ...(small ? [] : [U + 'ground.webp']),
    F + 'people.json', F + 'seal.webp', F + 'name.webp', '/art/mark-2027.webp', '/art/poster.webp', U + 'ez/bark.webp', F + 'people.bin'] : [])]) grab(u).catch(() => {}); }

export async function mountCampus(canvas, { reduced, onFrame, onProgress, alive }) {
  warm(true); const { small, E } = where(), box = canvas.parentElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .92;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1, .4, 9000); scene.fog = new THREE.FogExp2(0xb4c6da, .00052);
  const quit = () => { if (alive()) return; renderer.dispose(); renderer.forceContextLoss(); throw new Error('left the page'); };
  let got = 0; const count = p => p.then(v => { onProgress?.(Math.min(.6, ++got / 9 * .6)); return v; });
  const step = async p => { onProgress?.(p); await new Promise(r => setTimeout(r, 12)); quit(); };
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), tl = new THREE.TextureLoader();
  const tex = async (u, srgb = true) => { const src = URL.createObjectURL(await grab(u)), t = await tl.loadAsync(src); URL.revokeObjectURL(src); t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const json = u => grab(u).then(b => b.text()).then(JSON.parse);
  const [glbBuf, trees, labels, treeMeta, treeBuf, skyT, barkT, oakT, ashT, grassT] = await Promise.all([count(grab(U + 'campus.glb').then(b => b.arrayBuffer())), json(U + 'trees.json'), json(U + 'labels.json'), json(E + 'trees.json'), count(unpack(grab(E + 'trees.bin'))),
    count(tex(E + 'sky.webp')), count(tex(E + 'bark.webp')), count(tex(E + 'leaf_oak.webp')), count(tex(E + 'leaf_ash.webp')), count(tex(E + 'grass_d.webp'))]);
  quit();

  // ---- sky, sunlight and reflections (the sky picture turned so its bright side faces the sun)
  const skyYaw = .584 - Math.atan2(SUN.z, SUN.x); skyT.wrapT = THREE.ClampToEdgeWrapping; skyT.minFilter = THREE.LinearFilter; skyT.generateMipmaps = false;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(8000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: skyT }, r: { value: skyYaw }, g: { value: new THREE.Color(0x6f7350) }, env: { value: 1 }, dusk: { value: 0 } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform sampler2D t; uniform float r, env, dusk; uniform vec3 g;
      void main(){ vec3 d = normalize(p); float a = atan(d.z, d.x) + r; float el = asin(clamp(d.y, -1., 1.)); float v = (.5 - el / 3.14159265) / .56;
      float x = fract(a / 6.2831853 + .5), y = 1. - clamp(v, 0., .99); vec3 c = mix(.5 * (textureLod(t, vec2(.0004, y), 0.).rgb + textureLod(t, vec2(.9996, y), 0.).rgb), textureLod(t, vec2(x, y), 0.).rgb, smoothstep(0., .004, min(x, 1. - x)));   // all the way round, its two ends melted together
      c = pow(c, vec3(1.12)) * 1.75;
      vec3 haze = vec3(.54, .665, .80); c = mix(haze, c, smoothstep(-.005, .11, d.y)); if (env > .5) c = mix(c, g * .9, smoothstep(.0, -.05, d.y));
      // evening (walk.js): the last light low in the west, deep blue above, the clouds dark against it, and stars
      if (dusk > .001) { float w = pow(.5 + .5 * dot(normalize(d.xz + 1e-4), vec2(-.94, .34)), 3.), h = smoothstep(-.02, .5, d.y); vec3 n = mix(mix(vec3(.16, .13, .27), vec3(1.5, .56, .22), w), vec3(.028, .042, .13), pow(h, .55));
        vec3 q = floor(d * 330.); float s = step(.9988, fract(sin(dot(q, vec3(12.99, 78.23, 37.72))) * 43758.55)) * smoothstep(.12, .45, d.y); c = mix(c, n + c * mix(vec3(.07, .06, .11), vec3(.32, .12, .08), w * (1. - h)) + s * .8, dusk); }
      gl_FragColor = vec4(c, 1.); }` }));
  let pm = null, envT = null;
  if (!small) { pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.add(sky); envT = pm.fromScene(es, 0, 1, 9000, { size: 256 }).texture; scene.environment = envT; scene.environmentIntensity = .5; } const hemi = small ? new THREE.HemisphereLight(0xdcdde0, 0x8f8566, 1.25) : new THREE.HemisphereLight(0xfff0dc, 0xb9a27e, .55); if (hemi) scene.add(hemi);
  sky.material.uniforms.env.value = 0; scene.add(sky);
  const sun = new THREE.DirectionalLight(0xffe7c4, 3.5); sun.position.copy(SUN).multiplyScalar(900); sun.target.position.set(-20, 0, 0); scene.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); sun.shadow.bias = -.0005; sun.shadow.normalBias = .6; sun.shadow.radius = small ? 2 : 3;
  Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 400, bottom: -400, near: 100, far: 1900 });

  // ---- the Blender campus; the big buildings' walls become plain glass and render, for the detail to sit on
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });
  const gltf = await new GLTFLoader().parseAsync(glbBuf, U); quit();
  const walls = []; const WALL = { facade_cb: { color: 0x34424f, roughness: .08, metalness: .68, envMapIntensity: 1.55, emissive: 0x111c28, emissiveIntensity: .55 }, facade_academic: { color: 0x2c343c, roughness: .12, metalness: .6, envMapIntensity: 1.2, emissive: 0x0c1218, emissiveIntensity: .5 }, facade_hostel: { color: 0xf0e4cf, roughness: .85, metalness: 0 } };
  gltf.scene.traverse(o => {
    if (!o.isMesh) return; const m = o.material, w = WALL[m.name];
    if (m.map) m.map.anisotropy = aniso;
    // the two long curved ones at the gate are the open pergolas of festival.js, not buildings: they go under the ground
    if (m.name.endsWith('_other')) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i) + 4.5), z = p.getZ(i); if (x > 7 && x < 45 && z > -302 && z < -255) p.setY(i, -9); } }
    // the sun only grazes the hostels' walls, which shaded themselves in stripes
    if (m.name === 'facade_hostel') m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace(/directionalLightShadows\[ i \]\.shadowNormalBias/, '1.6')); };
    if (m.name === 'paving') m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = vec3(1., .95, .86) * (.16 + 1.7 * dot(diffuseColor.rgb, vec3(.3, .59, .11)));'); };   // pale grey blocks
    if (m.name === 'roof_cb') m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = vec3(.62, .61, .58) * (.6 + 2. * dot(diffuseColor.rgb, vec3(.3, .59, .11)));'); };   // pale, as in photographs from above
    if (w) { m.map = null; Object.assign(m, { roughness: w.roughness, metalness: w.metalness }); if (w.envMapIntensity) m.envMapIntensity = w.envMapIntensity; m.color.set(w.color); if (w.emissive) { m.emissive.set(w.emissive); m.emissiveIntensity = w.emissiveIntensity; } m.needsUpdate = true; }
    if (o.name.startsWith('buildings')) { walls.push(m); o.castShadow = o.receiveShadow = true; if (!w) m.envMapIntensity = .6; } else o.receiveShadow = true;
    if (m.name === 'water') { m.roughness = .08; m.metalness = .2; } if (m.name === 'haze_ground') m.color.set(0x62783f);
    if (m.name === 'ground') {
      // the painted land-cover map, with grass and earth from the photo texture repeating every few metres on top
      grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; m.roughness = 1;
      m.onBeforeCompile = s => { s.uniforms.tD = { value: grassT }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tD;').replace('#include <map_fragment>', `vec4 sampledDiffuseColor = texture2D(map, vMapUv); vec2 q = vMapUv * vec2(352., 276.);
        vec3 dt = texture2D(tD, q).rgb * .6 + texture2D(tD, q * .23 + .37).rgb * .4; float l = dot(dt, vec3(.3, .59, .11)); sampledDiffuseColor.rgb *= mix(1., clamp(l / .13, .3, 2.2), .55); { vec3 s = sampledDiffuseColor.rgb; float d = (s.r - s.g) / max(.02, s.r), dry = smoothstep(.02, .14, d) * (1. - smoothstep(.42, .6, d)); sampledDiffuseColor.rgb = mix(s, s * vec3(.62, 1.02, .5), dry * .85); }   // the open land is green, not bare
        diffuseColor *= sampledDiffuseColor;`); };
      if (!small) tex(U + 'ground.webp').then(t => { t.flipY = false; const old = m.map; m.map = t; m.needsUpdate = true; old?.dispose(); }).catch(() => {});
    }
  });
  scene.add(gltf.scene); await step(.66);

  // ---- close-up detail on the real buildings
  const brickT = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#e6d2c2'; x.fillRect(0, 0, 256, 256); let q = 5; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let j = 0; j < 16; j++) for (let i = -1; i < 6; i++) { const l = 52 + r() * 16; x.fillStyle = `rgb(${l * 1.4 + 116 | 0},${l * 1.35 + 74 | 0},${l * 1.3 + 54 | 0})`; x.fillRect(i * 51.2 + (j % 2) * 25.6 + 1, j * 16 + 1, 49, 14); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.5, .5); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; })();
  const sheetT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 4; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 64, 0); for (const [o, v] of [[0, 235], [.35, 250], [.5, 196], [.62, 240], [1, 235]]) g.addColorStop(o, `rgb(${v},${v + 2},${v - 2})`); x.fillStyle = g; x.fillRect(0, 0, 64, 4); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.2, 1); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; })();
  const M = { brick: std(0xffffff, { map: brickT, roughness: .92 }), sheet: std(0xffffff, { map: sheetT, roughness: .55, metalness: .15 }), tan: std(0xcbb092, { roughness: .7 }), pale: std(0xdfe6ec), clay: std(0xc9977a), earth: std(0x86492f, { roughness: 1 }), soil: std(0x46402f, { roughness: 1 }), steelBlue: std(0x4b6672, { roughness: .5, metalness: .4 }), bush: std(0xffffff, { roughness: 1 }), agave: std(0xffffff, { roughness: .8, side: THREE.DoubleSide }),
    white: std(0xf7f3ea), cbWhite: Object.assign(std(0xe6eef7, { roughness: .7 }), { userData: { flood: true } }), cbEdge: Object.assign(std(0xccd0d3), { userData: { flood: true } }), umber: std(0x6d5a4c), roof: std(0xc9bda6, { roughness: .8 }), grey: std(0x8f9192), carpet: std(0xc4122a, { roughness: .95 }), seam: std(0x9c0d20, { roughness: 1 }), hedge: std(0x93a544, { roughness: 1 }), cream: std(0xeed9ba), rose: std(0xd9a788), conc: std(0x9d9b96), kerb: std(0xd9d5cc), cornice: std(0xe3c6a8), taupe: std(0xdcc2a6), terr: std(0xb8644a, { roughness: .9 }),
    frame: std(0x3a3d40, { roughness: .5, metalness: .4 }), steel: std(0x9a9ea3, { roughness: .4, metalness: .8 }), dark: std(0x17181b, { roughness: .6 }),
    cbGlass: std(0x34424f, { roughness: .08, metalness: .68, envMapIntensity: 1.55, emissive: 0x111c28, emissiveIntensity: .55 }), win: std(0xffffff, { roughness: .12, metalness: .35, envMapIntensity: 1.4 }), lamp: lampMat() };
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const kit = makeKit(); buildDetails(kit, labels.blocks || [], { lite: small, rand, M }); buildReal(kit, scene, { lite: small, rand, M }); const fine = kit.flush(scene).filter(o => o.isInstancedMesh && o.material === M.frame); await step(.72);   // window frames: thinner than a hair from far away

  // ---- the festival: stage, crowd, rally, gate, fountain, palms, cars
  const fest = await buildFestival(scene, { lite: small, sun: SUN, aniso, alive, lots: labels.parking || [] }); fest.floor = makeFloor(scene); await step(.8);

  // ---- planting: EZ-Tree oaks, ashes and bushes where the Blender scatter put them; light leaves stir in the wind
  const uT = { value: 0 }, dm = new THREE.Object3D(), tc = new THREE.Color(), A = (T2, [o, n]) => new T2(treeBuf, o, n);
  const kinds = treeMeta.map((t, k) => { const geo = p => { const g = new THREE.BufferGeometry(); for (const [a, z] of [['pos', 3], ['nor', 3], ['uv', 2]]) g.setAttribute({ pos: 'position', nor: 'normal', uv: 'uv' }[a], new THREE.BufferAttribute(A(Float32Array, p[a]), z)); g.setIndex(new THREE.BufferAttribute(A(Uint32Array, p.idx), 1)); return g; }; return { bark: geo(t.parts.bark), leaf: geo(t.parts.leaf), unit: 1 / t.size[1], map: k === 1 ? ashT : oakT }; });
  const leafMat = map => { const m = std(0xffffff, { map, alphaTest: .4, side: THREE.DoubleSide, roughness: .75, envMapIntensity: .7 }); m.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(position.x, (position.y - 34.) * .9 + 16., position.z));').replace('#include <begin_vertex>', 'vec3 transformed = position; float ph = instanceMatrix[3].x + instanceMatrix[3].z; transformed.x += sin(uT * 1.3 + ph + position.y * .12) * position.y * .012; transformed.z += cos(uT * 1.1 + ph + position.x * .1) * position.y * .01;'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; return m; };
  // distant trees keep a fraction of their leaves, each drawn larger
  const thin = (g, keep, grow) => { const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array, P2 = [], N2 = [], U2 = [], q = p.length / 12; for (let i = 0; i < q; i += keep) { const c = [0, 1, 2].map(a => (p[i * 12 + a] + p[i * 12 + 3 + a] + p[i * 12 + 6 + a] + p[i * 12 + 9 + a]) / 4); for (let j = 0; j < 4; j++) { for (let a = 0; a < 3; a++) { P2.push(c[a] + (p[i * 12 + j * 3 + a] - c[a]) * grow); N2.push(n[i * 12 + j * 3 + a]); } U2.push(u[i * 8 + j * 2], u[i * 8 + j * 2 + 1]); } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); const src = g.index.array.slice(0, 6), ix = []; for (let i = 0; i < P2.length / 12; i++) for (const s of src) ix.push(i * 4 + s); o.setIndex(ix); return o; };
  const stick = new THREE.CylinderGeometry(1, 1.9, 40, 5, 1, true).translate(0, 20, 0), barkM = std(new THREE.Color(1.5, 1.35, 1.2), { map: barkT }), greens = [0xa9c07a, 0xbdd08a, 0x98b56c, 0xcfd294];
  const near = (x, y) => x > -400 && x < 330 && y > -330 && y < 320;
  const sets = []; for (let k = 0; k < 3; k++) for (const nr of [true, false]) { const K = kinds[k]; sets.push({ k, nr, unit: K.unit, bark: nr && !small ? [[K.bark, 45], [stick, 1e9]] : [[stick, 1e9]], leaf: (nr ? (small ? [[3, 1.6, 45], [9, 2.75, 150], [20, 4.1, 1e9]] : [[2, 1.35, 32], [5, 2.1, 85], [12, 3.25, 190], [24, 4.6, 1e9]]) : small ? [[14, 3.4, 260], [30, 5, 1e9]] : [[12, 3.25, 260], [30, 5, 1e9]]).map(([a, b, far]) => [thin(K.leaf, a, b), far]), map: K.map, list: [] }); }
  trees.push(...avenueTrees(labels.blocks || [])); trees.forEach(([x, y, h, kind, deep], i) => { if (!clearOfTrees(x, y)) return; const nr = near(x, y); if (!nr && i % (small ? 5 : 2)) return; if (nr && small && i % 2) return; const k = kind ? 2 : i % 2; sets.find(s => s.k === k && s.nr === nr).list.push([x, -y, h * (kind ? 1.2 : 1.1), deep]); });
  const nearer = [];   // a tree far away has fewer, larger leaves
  for (const s of sets) { if (!s.list.length) continue; const lf = leafMat(s.map); for (const [g, m] of [[s.bark, barkM], [s.leaf, lf]]) { nearer.push(stages(scene, g, m, s.list.map(([x, z, h, deep], i) => { dm.position.set(x, 0, z); dm.rotation.set(0, (x * 7 + z * 3) % 6.28, 0); dm.scale.setScalar(h * s.unit); dm.updateMatrix(); return [dm.matrix.clone(), m === lf && new THREE.Color(greens[(i * 7) % 4]).multiplyScalar(deep ? .62 : 1.02)]; }), s.nr ? 60 : 420, o => { o.castShadow = s.nr; o.receiveShadow = true; })); } }
  // the low hill beyond the fields to the south
  { const g = new THREE.PlaneGeometry(900, 900, 70, 70).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x * .9, z) / 300; p.setY(i, Math.max(-3, 78 * Math.exp(-r * r * 2.6) * (.85 + .15 * Math.sin(x * .05) * Math.cos(z * .043)) + Math.sin(x * .11 + z * .07) * 3 - 6)); } g.computeVertexNormals(); const o = new THREE.Mesh(g, std(0x6d7a58, { roughness: 1 })); o.position.set(-120, 0, 1700); scene.add(o); }
  await step(.86);

  // names of the mapped buildings, shown from above
  labels.labels.push({ name: 'Rock Plaza', kind: 'food', c: [-135.5, 52.5], h: 6.8 });   // named in OpenStreetMap inside its building; the university lists it too
  const tags = labels.labels.filter(l => l.kind !== 'pitch').map(l => { const e = document.createElement('span'); e.className = 'btag'; e.textContent = l.name.replace('National Institute of Design, Andhra Pradesh', 'NID Andhra Pradesh'); box.appendChild(e); return { e, p: [l.c[0], l.h + 6, -l.c[1]], on: false }; });

  // ---- picture: multisampled scene, soft contact shadows, tone curve, then FXAA on computers
  const rt = new THREE.WebGLRenderTarget(4, 4, { samples: 0, type: THREE.HalfFloatType, stencilBuffer: true, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedInt248Type) }); rt.depthTexture.format = THREE.DepthStencilFormat;
  const aoRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), tri3 = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsv = 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
  const P = { tC: { value: rt.texture }, tD: { value: rt.depthTexture }, tA: { value: aoRT.texture }, iP: { value: new THREE.Matrix4() }, pr: { value: new THREE.Vector2() }, px: { value: new THREE.Vector2() }, ao: { value: small ? 0 : 1 } };
  // depth is read at the centre of its pixels (snap): this pass is half the size, so its own centres fall between them, and flat ground would shade itself in dark bars
  const aoM = new THREE.ShaderMaterial({ depthTest: false, uniforms: P, vertexShader: fsv, fragmentShader: `varying vec2 u; uniform sampler2D tD; uniform mat4 iP; uniform vec2 pr, px;
    vec2 snap(vec2 q){ return (floor(q / px) + .5) * px; }
    vec3 vp(vec2 q){ vec4 c = iP * vec4(q * 2. - 1., texture2D(tD, q).r * 2. - 1., 1.); return c.xyz / c.w; }
    void main(){ vec2 e = snap(u); vec3 p = vp(e); float z = -p.z; if (z > 900.) { gl_FragColor = vec4(1., z, 0., 1.); return; }
      vec3 a = vp(e + vec2(px.x, 0.)) - p, b = p - vp(e - vec2(px.x, 0.)), c = vp(e + vec2(0., px.y)) - p, d = p - vp(e - vec2(0., px.y)); vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
      float R = clamp(z * .05, .5, 5.), th = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) * 6.283, o = 0.;
      for (int i = 0; i < 14; i++){ float k = (float(i) + .5) / 14., an = th + float(i) * 2.4; vec2 q = snap(e + vec2(cos(an), sin(an)) * k * R * pr / z); vec3 v = vp(q) - p; float l = length(v); o += max(0., dot(v / l, n) - .06) * smoothstep(R * 1.6, R * .3, l); }
      gl_FragColor = vec4(clamp(1. - o / 14. * 2.5, 0., 1.), z, 0., 1.); }` });
  const outM = new THREE.ShaderMaterial({ depthTest: false, uniforms: P, vertexShader: fsv, fragmentShader: `varying vec2 u; uniform sampler2D tC, tA; uniform vec2 px; uniform float ao;
    void main(){ vec3 c = texture2D(tC, u).rgb; if (ao > .5) { vec2 m = texture2D(tA, u).rg; float s = 0., w = 0.; for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++){ vec2 a = texture2D(tA, u + (vec2(x, y) + .5) * px * 2.).rg; float k = step(abs(a.g - m.g), m.g * .04 + .05) + .001; s += a.r * k; w += k; } float o = mix(s / w, 1., smoothstep(250., 800., m.g)); c *= mix(vec3(.30, .32, .40), vec3(1.), o); }
      vec2 q = u - .5; c *= 1. - dot(q, q) * .38; gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 g = gl_FragColor.rgb; float l = dot(g, vec3(.3, .59, .11)); g = mix(vec3(l), g, 1.12); g *= mix(vec3(.97, .98, 1.05), vec3(1.035, 1.005, .95), smoothstep(.15, .75, l)); gl_FragColor.rgb = g; }` });
  const fxM = new THREE.ShaderMaterial({ depthTest: false, uniforms: { tDiffuse: { value: null }, resolution: { value: new THREE.Vector2() } }, vertexShader: fsv.replaceAll('u;', 'vUv;').replace('u =', 'vUv ='), fragmentShader: FXAAShader.fragmentShader });
  const full = new THREE.Mesh(tri3, aoM), fs = new THREE.Scene(); full.frustumCulled = false; fs.add(full);
  scene.traverse(o => { for (const m of [o.material].flat()) if (m) m.forceSinglePass = true; });

  // ---- camera: the moves of the earlier models
  canvas.addEventListener('wheel', e => { if (!e.ctrlKey) e.stopImmediatePropagation(); }, { capture: true }); // plain scrolling still scrolls the page
  let walk = null, snap = null;   // walk: someone is walking the campus (walk.js) and moves the camera; snap: wants the next picture
  const ctl = new OrbitControls(cam, canvas); Object.assign(ctl, { enableDamping: true, dampingFactor: .06, zoomSpeed: .7, rotateSpeed: .8, maxPolarAngle: 1.62, minDistance: 8, maxDistance: 900, enablePan: false, autoRotateSpeed: .35, autoRotate: !reduced });
  if (small) canvas.style.touchAction = 'pan-y'; // a sideways drag turns the view, an upward one scrolls the page
  let flight = null, hot = 0; ctl.addEventListener('start', () => { flight?.kill(); flight = null; ctl.autoRotate = false; hot = Infinity; }); ctl.addEventListener('end', () => { hot = performance.now() + 1200; });   // hot: the view is moving, or gliding to a stop, until then. A stopped flight still says it is active, so it is let go of
  const v3 = a => new THREE.Vector3(...a), shot = (s, k) => { if (s.tall && cam.aspect < 1.15) return { at: v3(s.tall.at), p: v3(s.tall.cam) }; const at = v3(s.at), f = cam.aspect < 1 && !CLOSE.includes(k) ? 1.4 : 1; return { at, p: v3(s.cam).sub(at).multiplyScalar(f).add(at) }; };
  function flyTo(key, first) {
    const s = shot(STOPS[key], key), spin = !STILL.includes(key); flight?.kill(); ctl.autoRotate = false;
    if (reduced) { cam.position.copy(s.p); ctl.target.copy(s.at); ctl.update(); return; }
    const p0 = cam.position.clone(), a0 = ctl.target.clone(), mid = p0.clone().lerp(s.p, .5); mid.y = Math.max(p0.y, s.p.y, 45) + p0.distanceTo(s.p) * .14;
    // the opening: in at the gate, low down the avenue over the rally, past the flag, then up and back for the whole campus
    const path = first ? new THREE.CatmullRomCurve3([p0, v3(O(6, 6, 222)), v3(O(7, 7.5, 190)), v3(O(4, 10, 135)), v3(O(-14, 22, 92)), v3(O(-70, 62, 130)), s.p]) : new THREE.QuadraticBezierCurve3(p0, mid, s.p), k = { v: 0 };
    flight = gsap.to(k, { v: 1, duration: first ? 13 : 3.4, ease: 'sine.inOut', onUpdate() { first ? path.getPointAt(k.v, cam.position) : path.getPoint(k.v, cam.position); ctl.target.lerpVectors(a0, s.at, k.v); }, onComplete() { ctl.autoRotate = spin; ctl.autoRotateSpeed = 0; gsap.to(ctl, { autoRotateSpeed: .35, duration: 2.5, overwrite: true }); } });
  }
  const zoom = f => { flight?.kill(); flight = null; hot = performance.now() + 1200; const v = cam.position.clone().sub(ctl.target); v.setLength(THREE.MathUtils.clamp(v.length() * f, 8, 900)); gsap.to(cam.position, { ...ctl.target.clone().add(v), duration: reduced ? 0 : .8, ease: 'power3.out', overwrite: true }); };

  /* Sharpness. Smoothing edges inside the graphics chip (multisampling) took half of every picture's time on laptops and phones with
     shared memory, so the picture is drawn larger than the screen instead and smoothed once at the end (FXAA). Where that is too much, it is
     drawn smaller in small steps. */
  // Shapes cost as much as sharpness, so with each step trees and people also turn simpler nearer by (KEEP). The step that suited is remembered for the next visit
  const KEEP = [1, .8, .65, .52, .42, .34], KEPT = 'vx-campus-step', kept = () => { try { return Math.min(4, +sessionStorage.getItem(KEPT) || 0); } catch { return 0; } };
  const STEP = [1, .86, .74, .64, .54, .42], dpr = () => devicePixelRatio || 1, chip = gpu() !== 'none'; let lvl = chip ? kept() : 2, half = false, tries = 0, fell = 0, calm = 0;
  let bw = 1, bh = 1; const size = () => { fest.scale = KEEP[lvl]; hot = Math.max(hot, performance.now() + 400); const w = bw = box.clientWidth || 1, h = bh = box.clientHeight || 1, r = Math.min(chip ? (small ? Math.min(dpr(), 2) : dpr() < 1.4 ? 1.5 : Math.min(dpr(), 2)) : 1, Math.sqrt((small ? 1.5e6 : 3.3e6) / (w * h))) * STEP[lvl]; renderer.setPixelRatio(r); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const W = Math.floor(w * r), H = Math.floor(h * r); rt.setSize(W, H); aoRT.setSize(W >> 1, H >> 1); P.px.value.set(1 / W, 1 / H); { fxM.uniforms.tDiffuse.value?.dispose(); const f = fxM.uniforms.tDiffuse.value = new THREE.FramebufferTexture(W, H); f.minFilter = f.magFilter = THREE.LinearFilter; fxM.uniforms.resolution.value.set(1 / W, 1 / H); } P.pr.value.set(cam.projectionMatrix.elements[0] / 2, cam.projectionMatrix.elements[5] / 2); P.iP.value.copy(cam.projectionMatrixInverse); };
  const ro = new ResizeObserver(size); let visible = true; const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); ro.observe(box); io.observe(box); size();
  cam.position.set(...O(14, 5, 262)); ctl.target.set(...O(0, 8, 60)); cam.lookAt(ctl.target);
  const v = new THREE.Vector3(), project = ([x, y, z]) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * bw, (1 - v.y) / 2 * bh, v.z < 1]; };
  scene.updateMatrixWorld();

  let raf = 0, tk = 0, tk2 = 0, last = performance.now(), prev = last, t = 0, warmN = 0, q = 0, ft = 0, fn = 0, rare = false, again = 0, pause = 1600; const born = last; let cap = small ? 10 : 12, lim = cap, even = 1 / 60;   // phones with fast screens are kept near 60 a second too: more only warms them
  const tick = now => {
    raf = requestAnimationFrame(tick); if (!visible || document.hidden) { last = prev = now; return; }
    // least time between frames: 60 a second while the view moves, 30 while it turns slowly or is still (fewer than that looks jerky: the crowd and the flags keep moving)
    if (walk) hot = now + 1000; if (cap > 0) { const c = Math.max(cap, flight?.isActive() || now < hot ? 0 : 28); if (c !== lim) { lim = c; ft = fn = 0; } if (now - last < lim) return; }
    if (rare) { if (flight?.isActive()) flight.progress(1); else if (now > hot) { if (!chip || now < again) return; rare = false; q = 4; ft = fn = 0; prev = now; } } // far too slow to keep moving: it goes straight to the place, and is drawn again when someone moves it. With a graphics chip it may only have been busy, so it tries again, later each time
    even += (Math.min(.1, (now - last) / 1000) - even) * .25; const dt = even; last = now; if (!reduced) t += dt; uT.value = t;   // evened out: one late picture is not seen as a jump
    ctl.dampingFactor = 1 - Math.exp(-4 * dt); if (walk) walk.update(dt, t); else { if (!flight?.isActive()) ctl.update(dt); if (cam.position.y < 1.7) cam.position.y = 1.7; } cam.lookAt(ctl.target); cam.updateMatrixWorld();
    fest.update(t, cam); if (warmN > 2 && tk2++ % 5 === 0) for (const f of nearer) f(cam.position, KEEP[lvl]); if (warmN > 2 && tk2 % 5 === 2) for (const o of fine) o.visible = o.boundingSphere.center.distanceTo(cam.position) - o.boundingSphere.radius < 420 * KEEP[lvl];
    // if pictures come too slowly: no contact shadows, then a little less sharp, step by step; phones that still cannot keep 60 a second get a steady 30. A long stop (a new part of the page, another window) does not count
    if (q < 5 && (warmN > 90 || now - born > 3500) && now - prev < 220) { ft += now - prev; if (++fn && ft > 1300) { const fps = fn / ft * 1000, want = lim === 28 ? 25 : small ? 46 : lvl < 4 ? 50 : 30;
      if (q === 4) { if (fps < 12) { q = 5; rare = true; again = now + (pause *= 2.5); } } else if (fps < 10 && lvl >= 3) { q = 4; lvl = 5; P.ao.value = 0; size(); }
      else if (fps < want) { calm = 0; fell = now; if (P.ao.value && lvl) P.ao.value = 0; else if (small && !half && lvl >= 3) { half = true; cap = lim = 28; lvl = 2; size(); } else if (lvl < 5) { lvl += fps < want * .6 && lvl < 3 ? 2 : 1; size(); } }
      else if (lvl && fps > 57 && tries < 2 && now - fell > 9000 && ++calm > 5) { tries++; calm = 0; fell = now; lvl--; size(); } if (chip) try { sessionStorage.setItem(KEPT, lvl); } catch { /* not kept */ } ft = fn = 0; } } prev = now;
    renderer.setRenderTarget(rt); renderer.render(scene, cam); if (++warmN > 2) renderer.shadowMap.autoUpdate = false; // nothing that casts a real shadow moves
    if (P.ao.value) { full.material = aoM; renderer.setRenderTarget(aoRT); renderer.render(fs, ocam); } full.material = outM; renderer.setRenderTarget(null); renderer.render(fs, ocam);
    if (lvl < 5) { renderer.copyFramebufferToTexture(fxM.uniforms.tDiffuse.value); full.material = fxM; renderer.render(fs, ocam); }
    if (snap) { const f = snap; snap = null; f(canvas); }
    // names go where the page has room for them, the nearest buildings first
    const room = onFrame?.(project), high = cam.position.y > 70; if (high && tk++ % 30 === 0) { for (const g of tags) { g.d = (g.p[0] - cam.position.x) ** 2 + (g.p[2] - cam.position.z) ** 2; g.w ||= g.e.offsetWidth; g.h ||= g.e.offsetHeight; } tags.sort((a, b) => a.d - b.d); }
    let shown = 0; for (const g of tags) { const [x, y, ok] = high ? project(g.p) : [0, 0, false], on = ok && !!g.w && shown < 16 && (!room || room(x, y, g.w, g.h)); if (on) { shown++; g.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } if (on !== g.on) g.e.classList.toggle('on', g.on = on); }
  };
  // shaders compile in the background and pictures go to the graphics chip a few at a time, then the first frame is quick
  const dusk = litWalls(new Set([...walls, M.white, M.cbWhite, M.cbEdge, M.roof, M.grey, M.cream, M.rose, M.conc, M.cornice, M.terr, M.taupe, M.brick, M.sheet, M.tan, M.pale, M.clay]));
  renderer.setRenderTarget(rt); await renderer.compileAsync(scene, cam); renderer.setRenderTarget(null); await step(.92);
  const maps = new Map(); scene.traverse(o => { for (const m of [o.material].flat()) if (m?.map?.image) maps.set(m.map.source, m.map); });
  let n = 0; for (const tx of maps.values()) { renderer.initTexture(tx); if (++n % 4 === 0) await step(.92 + Math.min(.06, n * .003)); }
  M.lamp.visible = true; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); M.lamp.visible = false; onProgress?.(1);
  // things that will be shown later are made ready now, each drawn once in a corner nobody sees, so that nothing stops when they appear
  const ready = async parts => {
    renderer.setRenderTarget(rt); const done = renderer.compileAsync(scene, cam); renderer.setRenderTarget(null); await done; if (!alive()) return;
    const eye = cam.clone(), was = []; eye.layers.set(5); scene.traverse(o => { if (o.isLight) o.layers.enable(5); });
    for (const p of parts) { was.push([p, p.visible]); p.visible = true; p.traverse(o => { o.layers.enable(5); if (o.frustumCulled) { o.frustumCulled = false; was.push([o]); } }); }
    renderer.setRenderTarget(aoRT); renderer.render(scene, eye); renderer.setRenderTarget(null);
    for (const [o, v] of was) if (v === undefined) o.frustumCulled = true; else o.visible = v; for (const p of parts) p.traverse(o => o.layers.disable(5));
  };
  last = prev = performance.now(); flyTo('overview', true); raf = requestAnimationFrame(tick);
  // what walk.js needs to know of this campus; it keeps its ground map and its picture of the campus here for the next walk
  const world = { scene, cam, renderer, rt, ctl, canvas, box, small, reduced, fest, labels, root: gltf.scene, size, light: { sun, hemi, sky: sky.material.uniforms, lamp: M.lamp, dusk }, warm: ready, snap(f) { snap = f; } };
  /** Walk the campus on foot. ui: { from, names, facts, left() }; the walk's own leave() ends it. */
  async function goWalking(ui) { const { startWalk } = await import('./walk.js'); if (walk || !alive()) return walk; flight?.kill(); flight = null; ctl.autoRotate = false; ctl.enabled = false; walk = startWalk(world, { ...ui, left() { walk = null; ctl.enabled = true; ui.left?.(); } }); return walk; }
  return { flyTo, zoom, walk: goWalking, dispose() { walk?.leave(true); cancelAnimationFrame(raf); flight?.kill(); ro.disconnect(); io.disconnect(); ctl.dispose(); tags.forEach(g => g.e.remove()); rt.dispose(); aoRT.dispose(); fxM.uniforms.tDiffuse.value?.dispose(); fxM.dispose(); envT?.dispose(); pm?.dispose(); scene.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose(); } }); renderer.dispose(); renderer.forceContextLoss(); } };
}
