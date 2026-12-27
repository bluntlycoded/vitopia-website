import * as THREE from 'three';
import gsap from 'gsap';
import { bitmap } from './picture.js';
import { zoneOf } from './routes.js';

// on the page the browser's own <img> does it, which every version of Safari turns the right way up; on the thread there are none
const SMALL = new Set(['pA_2k', 'pB_2k', 'hero_dancer', 'm1', 'm2']);
const picture = async name => {
  if (typeof document !== 'undefined') return new THREE.TextureLoader().loadAsync(`/art/${name}.webp`);
  const t = new THREE.Texture(await bitmap(name, { small: SMALL.has(name), imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })); t.flipY = false; t.needsUpdate = true; return t;
};

/* The campus, in artwork pixels: 2576 × 1061, origin top-left.
   One painted plate with depth and motion maps, then cut-out characters,
   3D drones, a drone-show constellation and confetti standing in front of it. */
const W = 2576, H = 1061, FOV = 35, TAN = Math.tan((FOV / 2) * Math.PI / 180);
const wx = x => x - W / 2, wy = y => H / 2 - y;
const ORDER = ['sports', 'stage', 'vasudaikam'];

// Camera framings. Landscape uses cx + visible width w; portrait uses px + visible height ph.
// mix: 0 = home plate, 1 = zone plate. cast: lead characters on or off.
const VIEWS = {
  home: { home: true, mix: 0, cast: 1 },
  sports: { cx: 520, cy: 800, w: 1000, ph: 620, px: 640, mix: 1, cast: 0 },
  stage: { cx: 1215, cy: 790, w: 1130, ph: 640, px: 1290, mix: 1, cast: 0 },
  vasudaikam: { cx: 1960, cy: 780, w: 1130, ph: 660, px: 1985, mix: 1, cast: 0 },
  passes: { cx: 1130, cy: 800, w: 1180, ph: 640, px: 1285, mix: 0, cast: 1 },
  merch: { cx: 1130, cy: 800, w: 1180, ph: 640, px: 1285, mix: 0, cast: 1 },
  contact: { cx: 1288, cy: 420, w: 1700, ph: 800, px: 1288, mix: 1, cast: 0 },
};
const CAST = [
  { key: 'ball', box: [759, 594.2, 1057, 1060.9], z: .07, sway: 5, bob: 9, sp: 1 },
  { key: 'girl', box: [1106.9, 627.7, 1465.3, 1060.9], z: .12, sway: 3, bob: 4, sp: .7 },
  { key: 'dancer', box: [1470, 364.2, 1977, 1060.9], z: .09, sway: 5, bob: 8, sp: .85 },
];

const PIVOT = [450, 1288, 2090];

const uvVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const plateFrag = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D tA, tB, tM1, tM2;
uniform float uMix, uT, uBeat, uAmp, uEnergy;
uniform vec2 uPar;
uniform vec3 uLift;
const float PI = 3.14159265;
vec2 rot(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c*v.x - s*v.y, s*v.x + c*v.y); }
float cone(vec2 p, vec2 o, float ang, float spread, float len){
  vec2 d = rot(p - o, -ang);            // d.x runs along the beam
  if (d.x < 0.) return 0.;
  float w = 2. + d.x * spread;
  return (1. - smoothstep(w * .25, w, abs(d.y))) * exp(-d.x / len);
}
// A hovered zone swells towards the viewer from its own patch of ground; near things move more than far ones
vec2 forward(vec2 uv){
  vec2 p = vec2(uv.x * 2576., (1. - uv.y) * 1061.);
  float a = smoothstep(760., 960., p.x), b = smoothstep(1620., 1820., p.x);
  vec3 w = vec3(1. - a, a * (1. - b), b) * uLift * smoothstep(130., 430., p.y);
  float s = .055 + .05 * texture2D(tM2, uv).r;
  p -= s * (w.x * (p - vec2(450., 1061.)) + w.y * (p - vec2(1288., 1061.)) + w.z * (p - vec2(2090., 1061.)));
  return vec2(p.x / 2576., 1. - p.y / 1061.);
}
void main(){
  vec2 base = forward(vUv);
  float dep = texture2D(tM2, base).r;
  vec2 uv = base - uPar * (dep - .25);
  vec3 m = texture2D(tM1, uv).rgb;      // wind, beat, phase
  vec3 n = texture2D(tM2, uv).rgb;      // depth, lights, cloth
  float ph = m.b * 2. * PI, b = uBeat * PI;
  vec2 d = vec2(0.);
  d.x += m.r * (sin(uT * 1.05 + ph) * 5.5 + sin(uT * 2.3 + ph * 2.) * 2.);
  d.y += m.r * sin(uT * 1.5 + ph * 1.5) * 2.4;
  d.y -= m.g * abs(sin(b + ph)) * 8. * uAmp;
  d.x += m.g * sin(b + ph) * 5.5 * uAmp;
  d.y += n.b * sin(uv.x * 260. - uT * 6.) * 4.5;
  uv -= vec2(d.x, -d.y) / vec2(2576., 1061.);
  vec3 col = mix(texture2D(tB, uv).rgb, texture2D(tA, uv).rgb, uMix);
  vec2 p = vec2(uv.x * 2576., (1. - uv.y) * 1061.);
  float sky = 1. - smoothstep(.015, .07, dep);

  // bulbs, lanterns and lamps
  float tw = .5 + .5 * sin(uT * 2.1 + p.x * .11) * sin(uT * 1.3 + p.y * .17 + p.x * .02);
  col += vec3(1., .72, .32) * n.g * (.10 + .55 * tw);

  // searchlights from the two towers, and lasers from the stage roof
  float s = sin(uT * .33), c2 = cos(uT * .27);
  vec2 L = vec2(690., 362.), Q = vec2(1978., 358.);
  vec3 beam = vec3(.45, .85, 1.) * .42 * (cone(p, L, -1.95 + s * .12, .17, 330.) + cone(p, L, -1.12 - c2 * .12, .17, 330.)
            + cone(p, Q, -2.02 + c2 * .12, .17, 330.) + cone(p, Q, -1.18 - s * .12, .17, 330.));
  vec3 las = vec3(0.);
  for (int i = 0; i < 4; i++){
    float f = float(i), a = sin(uT * .5 + f * 1.7) * .07;
    las += mix(vec3(.6, .95, 1.), vec3(1., .65, .9), fract(f * .5)) * (cone(p, vec2(1140. + f * 18., 588.), -2.42 + f * .20 + a, .011, 900.)
         + cone(p, vec2(1436. - f * 18., 588.), -.72 - f * .20 - a, .011, 900.));
  }
  col += beam * sky + las * (sky * .5 + .18) * (.7 + .6 * uEnergy) * step(p.y, 590.);

  // stage spots
  vec3 spots = vec3(0.);
  for (int i = 0; i < 6; i++){
    float f = float(i), a = PI * .5 + (2.5 - f) * -.13 + sin(uT * .9 + f * 1.3) * .22;
    vec3 hue = .55 + .45 * cos(6.283 * (vec3(0., .33, .62) + f * .17 + uT * .05));
    spots += hue * cone(p, vec2(1125. + f * 65., 642.), a, .20, 190.);
  }
  col += spots * (.16 + .34 * uEnergy) * smoothstep(1060., 1110., p.x) * (1. - smoothstep(1470., 1520., p.x));

  gl_FragColor = vec4(col, 1.);
}`;

const castVert = /* glsl */`
varying vec2 vUv; uniform float uT, uBeat, uSway, uBob, uSp;
void main(){
  vUv = uv; vec3 p = position; float h = uv.y;
  p.x += pow(h, 1.6) * sin(uT * uSp + h * .9) * uSway;
  p.y += h * (sin(uT * uSp * 1.7) * .35 + abs(sin(uBeat * 3.14159)) * .65) * uBob;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
const castFrag = /* glsl */`
varying vec2 vUv; uniform sampler2D tex; uniform float uO, uT; uniform vec2 uPx;
void main(){
  vec4 c = texture2D(tex, vUv);
  float a1 = texture2D(tex, vUv + uPx * vec2(-5., 5.)).a, a2 = texture2D(tex, vUv + uPx * vec2(5., 5.)).a;
  vec3 rim = vec3(1., .78, .45) * (1. - a1) + vec3(1., .45, .75) * (1. - a2);
  c.rgb += rim * (.16 + .10 * sin(uT * 1.4)) * c.a;
  gl_FragColor = vec4(c.rgb, c.a * uO);
}`;
// A toon basketball: sphere normals worked out per pixel, seams drawn on the turning surface
const ballFrag = /* glsl */`
varying vec2 vUv; uniform float uT, uO;
void main(){
  vec2 q = vUv * 2. - 1.; float r = length(q); if (r > 1.) discard;
  vec3 n = vec3(q, sqrt(max(0., 1. - r * r)));
  float ti = .42; vec3 s = vec3(n.x * cos(ti) - n.y * sin(ti), n.x * sin(ti) + n.y * cos(ti), n.z);
  float a = uT * 3.; s = vec3(s.x * cos(a) + s.z * sin(a), s.y, -s.x * sin(a) + s.z * cos(a));
  float l = min(abs(s.x), min(abs(s.y), abs(abs(s.z) - .42 - s.y * s.y * .35)));
  float seam = 1. - smoothstep(.022, .045, l);
  float li = dot(n, normalize(vec3(-.45, .65, .6)));
  vec3 c = mix(vec3(.68, .27, .10), vec3(.93, .47, .15), smoothstep(.05, .45, li));
  c = mix(c, vec3(1., .68, .32), smoothstep(.82, .96, li));
  c = mix(c, vec3(.17, .07, .09), max(seam, smoothstep(.90, .94, r)));
  gl_FragColor = vec4(c, uO * (1. - smoothstep(.97, 1., r)));
}`;

function makeDrone() {
  const g = new THREE.Group();
  const raw = c => new THREE.Color().setHex(c, THREE.LinearSRGBColorSpace);
  const toon = c => new THREE.MeshToonMaterial({ color: raw(c), transparent: true });
  const body = toon(0x7c8fbd), dark = toon(0x454d78), glow = new THREE.MeshBasicMaterial({ color: raw(0x7be9ff), transparent: true });
  const line = new THREE.MeshBasicMaterial({ color: raw(0x1a1530), side: THREE.BackSide, transparent: true });
  const part = (geo, mat, pos, o = 1.1) => [mat, line].map((mt, i) => {
    const m = new THREE.Mesh(geo, mt); m.position.set(...pos); if (i) m.scale.setScalar(o); g.add(m); return m;
  });
  const hull = new THREE.SphereGeometry(20, 28, 18); hull.scale(1.25, .62, 1);
  part(hull, body, [0, 0, 0], 1.12);
  part(new THREE.SphereGeometry(8, 20, 14), glow, [0, -7, 17], 1.18);
  const rotors = [];
  for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const dir = new THREE.Vector3(x * 42, 8, z * 26).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    part(new THREE.CylinderGeometry(2.6, 3.8, 46, 10), body, [x * 34, 5, z * 21], 1.18).forEach(m => m.quaternion.copy(q));
    part(new THREE.CylinderGeometry(5, 5, 12, 14), dark, [x * 54, 11, z * 33], 1.16);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(27, 40), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: uvVert,
      fragmentShader: 'varying vec2 vUv; void main(){ vec2 q = vUv*2.-1.; float r = length(q), a = atan(q.y,q.x); float b = .16 + .34*pow(abs(cos(a)),14.) + .5*smoothstep(.9,.97,r)*(1.-smoothstep(.98,1.,r)); gl_FragColor = vec4(.82,.93,1.,b); }',
    }));
    disc.rotation.x = -Math.PI / 2;
    const hub = new THREE.Group(); hub.position.set(x * 54, 19, z * 33); hub.add(disc); g.add(hub); rotors.push(hub);
  }
  for (const s of [-1, 1]) part(new THREE.CylinderGeometry(1.5, 1.5, 24, 8), dark, [s * 11, -19, 4], 1.3);
  g.userData.rotors = rotors;
  return g;
}

// One floating wireframe of lit points, like a drone light show
function makeNet(seed, rx, ry) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pts = [];
  for (let tries = 0; pts.length < 11 && tries < 4000; tries++) {
    const v = new THREE.Vector3((rnd() * 2 - 1) * rx, (rnd() * 2 - 1) * ry, (rnd() * 2 - 1) * rx * .6);
    if (tries > 600 || pts.every(q => q.distanceTo(v) > rx * .45)) pts.push(v);
  }
  const g = new THREE.Group(), seg = [];
  pts.forEach((a, i) => pts.map((b, j) => [a.distanceTo(b), j]).sort((m, n) => m[0] - n[0]).slice(1, 4)
    .forEach(([, j]) => { if (j > i) seg.push(a, pts[j]); }));
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg),
    new THREE.LineDashedMaterial({ color: new THREE.Color().setHex(0xd4eeff, THREE.LinearSRGBColorSpace), dashSize: 5, gapSize: 5, transparent: true, opacity: .75, depthWrite: false }));
  lines.computeLineDistances();
  const pm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uO: { value: 1 }, uS: { value: 1 } },
    vertexShader: 'varying float vA; uniform float uT, uS; void main(){ vA = .75 + .25*sin(uT*3. + position.x); gl_PointSize = 26.*uS; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float vA; uniform float uO; void main(){ float r = length(gl_PointCoord - .5) * 2.; float g = exp(-r*r*5.)*.7 + 1. - smoothstep(.2, .34, r); gl_FragColor = vec4(vec3(.78,.93,1.), g*vA*uO); }',
  });
  g.add(lines, new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), pm));
  g.userData = { lines, pm };
  return g;
}

// env: what the scene asks of the page around it. It may run on a thread of its own, where there is no page (stage-env.js, stage-worker.js).
export async function createScene(canvas, { onFrame, reduced, getAudio, calm = Promise.resolve(), env }) {
  const phone = env.phone, renderer = new THREE.WebGLRenderer({ canvas, antialias: !phone, powerPreference: 'high-performance' });   // the art has soft cut-out edges already
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the artwork passes through untouched
  const small = env.small || renderer.capabilities.maxTextureSize < 4096;   // the 4K painting only where it shows
  let dpr = Math.min(env.dpr || 1, env.weak ? 1 : small ? 1.6 : 2);
  renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 5, 8000);
  const tex = async (f, mip = true) => {
    const t = await picture(f);
    t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mip; t.anisotropy = 4;
    t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; return t;
  };
  const hand = async t => { try { await t.image.decode?.(); } catch {} renderer.initTexture(t); await new Promise(r => setTimeout(r, 16)); };
  const q = small ? '_2k' : '';
  const [tB, m1, m2, ...castTex] = await Promise.all([tex(`pB${q}`), tex('m1', false), tex('m2', false), ...CAST.map(c => tex(`hero_${c.key}`))]);

  const U = {
    tA: { value: tB }, tB: { value: tB }, tM1: { value: m1 }, tM2: { value: m2 }, uMix: { value: 0 }, uT: { value: 0 }, uBeat: { value: 0 },
    uAmp: { value: 1 }, uEnergy: { value: 0 }, uLift: { value: new THREE.Vector3() }, uPar: { value: new THREE.Vector2() },
  };
  const flat = { transparent: true, depthWrite: false, depthTest: false };
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({ ...flat, transparent: false, uniforms: U, vertexShader: uvVert, fragmentShader: plateFrag }));
  plate.renderOrder = 0; scene.add(plate);
  const aReady = calm.then(() => tex(`pA${q}`)).then(   // the zones' plate, not needed on the first screen: handing it to the graphics chip held a phone up for half a second in mid-flight
   async t => { await hand(t); U.tA.value = t; });

  /* Things in front of the plate sit on the line from the home camera to their painted position,
     so at rest they line up exactly, and any camera move gives true parallax. */
  const home = { x: 0, y: 0, d: 1600 }, placed = [];
  const place = (obj, x, y, zf) => { const p = { obj, x, y, zf, s: obj.scale.x, hx: 0, hy: 0 }; obj.userData.p = p; placed.push(p); scene.add(obj); return obj; };
  const layoutPlaced = () => placed.forEach(p => {
    const k = 1 - p.zf; p.hx = home.x + (wx(p.x) - home.x) * k; p.hy = home.y + (wy(p.y) - home.y) * k;
    p.obj.position.set(p.hx, p.hy, p.zf * home.d); p.obj.scale.setScalar(p.s * k);
  });

  const cast = CAST.map((c, i) => {
    const [x0, y0, x1, y1] = c.box, im = castTex[i].image;
    const u = {
      tex: { value: castTex[i] }, uT: U.uT, uBeat: { value: 0 }, uSway: { value: reduced ? 0 : c.sway }, uBob: { value: reduced ? 0 : c.bob },
      uSp: { value: c.sp }, uO: { value: 1 }, uPx: { value: new THREE.Vector2(1 / im.width, 1 / im.height) },
    };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0, 10, 24), new THREE.ShaderMaterial({ ...flat, uniforms: u, vertexShader: castVert, fragmentShader: castFrag }));
    mesh.renderOrder = 20 + i; place(mesh, (x0 + x1) / 2, (y0 + y1) / 2, c.z);
    return { ...c, mesh, u };
  });
  const ballU = { uT: { value: 0 }, uO: { value: 1 } };
  const ball = new THREE.Mesh(new THREE.PlaneGeometry(88, 88), new THREE.ShaderMaterial({ ...flat, uniforms: ballU, vertexShader: uvVert, fragmentShader: ballFrag }));
  ball.renderOrder = 24; cast[0].mesh.add(ball);

  scene.add(new THREE.HemisphereLight(0xf2f6ff, 0x3f5f80, 2.4));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.position.set(-1, 2, 3); scene.add(sun);
  const drones = [[506, 262, .05, 1.02, 0], [2148, 276, .06, .98, 2.4]].map(([x, y, z, s, o]) => {
    const d = makeDrone(); d.scale.setScalar(s); d.traverse(m => { m.renderOrder = 6; }); place(d, x, y, z); d.userData.o = o; return d;
  });
  const nets = [[815, 238, 112, 62, 7], [1822, 236, 130, 66, 23]].map(([x, y, rx, ry, s]) => {
    const n = makeNet(s, rx, ry); n.traverse(m => { m.renderOrder = 4; }); return place(n, x, y, .02);
  });

  // Confetti, behind and in front of the cast
  const N = reduced ? 0 : small ? 70 : 200, conf = [];
  const pal = a => a.map(c => new THREE.Color().setHex(c, THREE.LinearSRGBColorSpace));
  const PARTY = pal([0xff5fa2, 0xffb534, 0x58d68d, 0x5fd4f4, 0xff7a3c, 0xffe27a]), MARIGOLD = pal([0xffa21f, 0xffc13d, 0xff7a1c]);
  const cm = [10, 30].map(ro => {
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(9, 15), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false }), Math.max(1, N / 2));
    m.renderOrder = ro; m.frustumCulled = false; m.visible = N > 0; scene.add(m); return m;
  });
  for (let i = 0; i < N; i++) {
    const front = i % 2;
    conf.push({ m: cm[front], i: i >> 1, x: Math.random() * W, y: Math.random() * H, z: front ? .13 + Math.random() * .2 : Math.random() * .06, v: 26 + Math.random() * 40, r: Math.random() * 6, rs: 1 + Math.random() * 3, s: .5 + Math.random() * .6 });
  }
  const tint = set => { conf.forEach((c, i) => c.m.setColorAt(c.i, set[i % set.length])); cm.forEach(m => { if (m.instanceColor) m.instanceColor.needsUpdate = true; }); };
  tint(PARTY);

  // ---- camera
  const st = { cx: W / 2, cy: H / 2, h: 900, mix: 0, cast: 1, pan: 0 }, M = 26; // M: spare artwork round the edge for parallax
  let view = 'home', vw = 1, vh = 1, aspect = 2.4, layoutCb = () => {};
  function frame(name) {
    const v = VIEWS[name], land = aspect > 1.15, max = Math.min(H - M, (W - 2 * M) / aspect);
    const h = v.home ? max : Math.min(land ? v.w / aspect : v.ph, max), w = h * aspect;
    let cx = v.home ? W / 2 : land ? v.cx : v.px, cy = v.home ? H : v.cy;
    cx = Math.min(W - M - w / 2, Math.max(M + w / 2, cx)); cy = Math.min(H - 8 - h / 2, Math.max(h / 2 + 4, cy));
    return { cx, cy, h, mix: v.mix, cast: v.cast };
  }
  function resize() {
    const b = env.size(); vw = Math.max(1, b.w); vh = Math.max(1, b.h); /* layout size: the opening may be zooming the box at this moment */ aspect = vw / vh;
    renderer.setSize(vw, vh, false); cam.aspect = aspect; cam.updateProjectionMatrix();
    const f = frame('home'); home.x = wx(f.cx); home.y = wy(f.cy); home.d = f.h / 2 / TAN; layoutPlaced();
    if (!gsap.isTweening(st)) Object.assign(st, frame(view));
    nets.forEach(n => { n.userData.pm.uniforms.uS.value = dpr * Math.min(1, vw / 1500 + .25); });
    const k = vh / f.h;
    layoutCb({ k, x: x => (x - f.cx + f.h * aspect / 2) * k, y: y => (y - f.cy + f.h / 2) * k, wide: aspect > 1.15 });
  }
  function flyTo(name, instant) {
    if (!VIEWS[name]) name = 'home';
    const changed = name !== view; view = name; hover(null); tint(name === 'vasudaikam' ? MARIGOLD : PARTY);
    const to = frame(name); gsap.killTweensOf(st);
    if (instant || reduced || !changed) { Object.assign(st, to, { pan: 0 }); return Promise.resolve(); }
    const T = 1.5;
    gsap.to(st, { mix: to.mix, duration: T * .6, delay: to.mix ? T * .12 : T * .3, ease: 'power1.inOut' });
    gsap.to(st, { cast: to.cast, duration: T * .45, delay: to.cast ? T * .45 : 0, ease: 'power1.out' });
    return gsap.to(st, { cx: to.cx, cy: to.cy, h: to.h, pan: 0, duration: T, ease: 'power3.inOut' }).then();
  }

  // ---- input
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 }; let hov = null;
  env.onPointer((x, y) => { ptr.x = x; ptr.y = y; });
  function hover(z) {
    if (z === hov) return; hov = z; const to = i => (ORDER[i] === z ? 1 : 0);
    gsap.to(U.uLift.value, { x: to(0), y: to(1), z: to(2), duration: reduced ? 0 : .6, ease: 'power3.out', overwrite: true });
  }
  const v3 = new THREE.Vector3();
  const project = (x, y, still) => {
    const i = x < 860 ? 0 : x < 1720 ? 1 : 2, s = still ? 1 : 1 + .08 * U.uLift.value.getComponent(i);
    x = PIVOT[i] + (x - PIVOT[i]) * s; y = H + (y - H) * s; v3.set(wx(x), wy(y), 0).project(cam); return [(v3.x + 1) / 2 * vw, (1 - v3.y) / 2 * vh]; };
  const ballAt = () => { ball.getWorldPosition(v3).project(cam); return [(v3.x + 1) / 2 * vw, (1 - v3.y) / 2 * vh, 88 * ball.parent.scale.x * vh / (2 * TAN * (cam.position.z - ball.parent.position.z))]; };
  const zoneAt = at => zoneOf(st.cx + st.pan, st.h * aspect, at);
  const panBy = dx => {
    if (view !== 'home') return; const lim = Math.max(0, (W - 2 * M - st.h * aspect) / 2);
    st.pan = Math.max(-lim, Math.min(lim, st.pan - dx * st.h / vh));
  };

  // ---- loop
  let last = performance.now(), t = 0, beat = 0, visible = true, asleep = false, slow = 0, seen = 0, prev = 0; const dm = new THREE.Object3D();
  function tick(now) {
    requestAnimationFrame(tick);
    if (!visible || asleep || env.hidden()) { last = now; prev = 0; return; }
    if ((small || env.weak) && now - last < (env.plain ? 62 : 28)) return;                         // 30 frames a second is plenty here and leaves the phone free to scroll
    if (prev && ++seen > 20) { slow = now - prev > 45 ? slow + 1 : Math.max(0, slow - .34); if (slow > 14 && dpr > 1) { dpr = Math.max(1, dpr * .78); renderer.setPixelRatio(dpr); resize(); slow = 0; seen = 0; } } prev = now;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const a = getAudio(), still = reduced ? 0 : 1;
    if (!reduced) { t += dt; beat += dt * (a ? a.bpm : 96) / 120; }
    U.uT.value = t; U.uBeat.value = beat; U.uAmp.value = reduced ? 0 : (a ? 1.35 : .8) * (1 - .45 * st.mix); U.uMix.value = st.mix;
    U.uEnergy.value += ((a ? .25 + a.energy : .25) - U.uEnergy.value) * .2;
    const k = 1 - Math.exp(-dt * 4); ptr.sx += (ptr.x - ptr.sx) * k; ptr.sy += (ptr.y - ptr.sy) * k;
    const zoom = st.h / 1000, dx = ptr.sx * 17 * zoom * still, dy = -ptr.sy * 5 * zoom * still, d = st.h / 2 / TAN;
    cam.position.set(wx(st.cx + st.pan) + dx, wy(st.cy) + dy, d);
    U.uPar.value.set(-dx * .5 / W, -dy * .5 / H);

    cast.forEach((c, i) => { c.u.uBeat.value = beat + i * .33; c.u.uO.value = st.cast; c.mesh.visible = st.cast > .01;
      // step towards the home camera with the feet held on the same spot of ground
      const p = c.mesh.userData.p, z0 = p.zf * home.d, z = z0 + U.uLift.value.getComponent(i) * .09 * home.d, f = (home.d - z) / (home.d - z0);
      const half = (c.box[3] - c.box[1]) / 2 * c.mesh.scale.y, foot = p.hy - half;
      c.mesh.position.set(home.x + (p.hx - home.x) * f, home.y + (foot - home.y) * f + half, z);
    });
    const c0 = cast[0].u;
    ball.position.set(830 - 908 + Math.sin(t + .9) * c0.uSway.value, 827.5 - 588 + (Math.sin(t * 1.7) * .35 + Math.abs(Math.sin(beat * Math.PI)) * .65) * c0.uBob.value, 0);
    ballU.uT.value = t; ballU.uO.value = st.cast;

    const air = Math.min(1, Math.max(0, (st.h - 520) / 300));
    drones.forEach((g, i) => {
      const { o, p, rotors } = g.userData; g.visible = air > 0;
      g.position.x = p.hx + Math.sin(t * .42 + o) * 46; g.position.y = p.hy + Math.sin(t * .9 + o) * 13;
      g.rotation.set(.34 + Math.sin(t * .7 + o) * .05, (i ? -.35 : .35) + Math.sin(t * .3 + o) * .35, -Math.cos(t * .42 + o) * .13);
      rotors.forEach((r, j) => { r.rotation.y = t * (31 + j) * (j % 2 ? 1 : -1); });
    });
    nets.forEach((n, i) => {
      n.rotation.set(Math.sin(t * .2 + i) * .18, Math.sin(t * .16 + i * 2) * .8, 0);
      n.userData.pm.uniforms.uT.value = t; n.userData.pm.uniforms.uO.value = air; n.userData.lines.material.opacity = .95 * air;
    });
    if (N) {
      const sw = st.h * aspect * 1.24, sh = st.h * 1.24, x0 = st.cx + st.pan - sw / 2, y0 = st.cy - sh / 2, sc = .45 + .55 * zoom;
      const wrap = (v, lo, len) => lo + (((v - lo) % len) + len) % len;
      for (const c of conf) {
        c.y = wrap(c.y + c.v * dt * (.4 + zoom * .6), y0, sh); c.x = wrap(c.x + Math.sin(t * .8 + c.r) * 14 * dt, x0, sw); c.r += c.rs * dt;
        dm.position.set(wx(c.x), wy(c.y), c.z * d); dm.rotation.set(c.r * 1.3, c.r, c.r * .6); dm.scale.setScalar(c.s * sc * (1 - c.z)); dm.updateMatrix();
        c.m.setMatrixAt(c.i, dm.matrix);
      }
      cm.forEach(m => { m.instanceMatrix.needsUpdate = true; });
    }
    renderer.render(scene, cam); onFrame(project, ballAt, view, { centre: st.cx + st.pan, wide: st.h * aspect });
  }
  env.onVisible(v => { visible = v; });
  // let the driver build the shaders in the background, and draw each two-sided surface once
  scene.traverse(o => { for (const m of [o.material].flat()) if (m) m.forceSinglePass = true; });
  resize(); await renderer.compileAsync(scene, cam);
  // the pictures go to the graphics chip one at a time, each already unpacked: all together in the first frame they held the page up for half a second on a slow machine
  for (const t of [tB, m1, m2, ...castTex]) await hand(t);
  return {
    start() { env.onResize(resize); requestAnimationFrame(tick); },
    sleep(v) { asleep = v; }, flyTo, hover, zoneAt, panBy, aReady, onLayout(f) { layoutCb = f; },
  };
}
