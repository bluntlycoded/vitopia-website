import * as THREE from 'three';
import { bitmap } from './picture.js';
import { PICTURES, HOW } from './scene-pictures.js';
import { makeLasers } from './lasers.js';

// on the page the browser's own <img> does it, which every version of Safari turns the right way up; on the thread there are none
const picture = async name => {
  if (typeof document !== 'undefined') return new THREE.TextureLoader().loadAsync(`/art/${name}.webp`);
  const t = new THREE.Texture(await bitmap(name, { small: true, ...HOW })); t.flipY = false; t.needsUpdate = true; return t;
};

/* The first screen, in artwork pixels: 2576 × 1061, origin top-left; the night sky goes on above that for tall screens.
   Sky and stars, the laser show (lasers.js), Central Block and its garden at night, drones, confetti, and the three people in front. */
const W = 2576, H = 1061, SKY = -2600, FOV = 35, TAN = Math.tan((FOV / 2) * Math.PI / 180);
const wx = x => x - W / 2, wy = y => H / 2 - y;
const CAST = [
  { key: 'ball', box: [759, 594.2, 1057, 1060.9], z: .07, sway: 5, bob: 9, sp: 1, near: 58 },
  { key: 'girl', box: [1106.9, 627.7, 1465.3, 1060.9], z: .12, sway: 3, bob: 4, sp: .7, near: 0 },
  { key: 'dancer', box: [1470, 364.2, 1977, 1060.9], z: .09, sway: 5, bob: 8, sp: .85, near: -60 },   // near: how much closer they stand on a tall screen
];

const uvVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const skyFrag = /* glsl */`
precision highp float; varying vec2 vUv; uniform float uT;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 p = vec2(vUv.x * 2976. - 200., mix(1061., ${SKY}., vUv.y));
  vec3 c = mix(vec3(.014, .026, .085), vec3(.052, .046, .16), smoothstep(-900., 250., p.y)); c = mix(c, vec3(.23, .10, .36), smoothstep(180., 720., p.y));
  c += vec3(.05, .02, .09) * exp(-pow((p.x - 1288.) / 900., 2.)) * smoothstep(-200., 420., p.y);
  vec2 g = p / 46., i = floor(g); float h = hash(i);
  if (h > .72) { vec2 o = vec2(hash(i + 3.1), hash(i + 7.7)) * .7 + .15; float d = length(g - i - o) * 46., b = .35 + .65 * hash(i + 1.3); c += vec3(.80, .86, 1.) * b * (.62 + .38 * sin(uT * (1. + 2. * b) + h * 60.)) * (1. - smoothstep(.7, 1.5 + b, d)) * (1. - smoothstep(330., 560., p.y)); }
  c += (hash(p + fract(uT)) - .5) / 255.; gl_FragColor = vec4(c, 1.);
}`;
// the campus: its garden lights twinkle, and the foot of the picture darkens under the people
const campusFrag = /* glsl */`
precision highp float; varying vec2 vUv; uniform sampler2D tex; uniform float uT, uBed; uniform vec2 uBox;
void main(){ vec4 c = texture2D(tex, vUv); vec2 p = vec2(vUv.x * uBox.x, 1061. - vUv.y * uBox.y);
  float blue = max(0., c.b - max(c.g, c.r) * .8) * smoothstep(uBed, uBed + 50., p.y); c.rgb += c.rgb * blue * 1.6 * sin(uT * 2.2 + p.x * .09 + p.y * .13);
  c.rgb *= 1. - .26 * smoothstep(860., 1061., p.y); gl_FragColor = c; }`;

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

// env: what the scene asks of the page around it. It may run on a thread of its own, where there is no page (stage-env.js, stage-worker.js).
export async function createScene(canvas, { onFrame, reduced, getAudio, env }) {
  const phone = env.phone, renderer = new THREE.WebGLRenderer({ canvas, antialias: !phone, powerPreference: 'high-performance' });   // the art has soft cut-out edges already
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // the artwork passes through untouched
  const small = env.small || renderer.capabilities.maxTextureSize < 4096;   // the 4K painting only where it shows
  let dpr = Math.min(env.dpr || 1, env.weak ? (phone ? 1.4 : 1) : small ? 1.6 : 2);
  const low = phone ? Math.min(1.25, dpr) : 1;   // the laser lines stay clean on phones
  renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 5, 8000);
  const tex = async (f, mip = true) => {
    const t = await picture(f);
    t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mip; t.anisotropy = 4;
    t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; return t;
  };
  const hand = async t => { try { await t.image.decode?.(); } catch {} renderer.initTexture(t); await new Promise(r => setTimeout(r, 16)); };
  // two pictures of Central Block: the wide one, and for upright screens one from further back, with the whole building over the people's heads and the red carpet between them
  const PLATES = { wide: { file: PICTURES(small).wide, w: W, h: 721, bed: 880 }, up: { file: PICTURES(small).up, w: 1240, h: 860, bed: 480 } }, upright = () => { const b = env.size(); return b.w / Math.max(1, b.h) < 1.15; }, plate = k => (PLATES[k].tex ??= tex(PLATES[k].file));
  const [, ...castTex] = await Promise.all([plate(upright() ? 'up' : 'wide'), ...PICTURES(small).cast.map(n => tex(n))]);

  const uT = { value: 0 }, flat = { transparent: true, depthWrite: false, depthTest: false };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(W + 400, H - SKY), new THREE.ShaderMaterial({ ...flat, transparent: false, uniforms: { uT }, vertexShader: uvVert, fragmentShader: skyFrag }));
  sky.position.y = wy((H + SKY) / 2); sky.renderOrder = 0; scene.add(sky);
  const lasers = makeLasers(scene, { start: env.start, reduced });
  const campus = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...flat, uniforms: { uT, tex: { value: null }, uBox: { value: new THREE.Vector2() }, uBed: { value: 0 } }, vertexShader: uvVert, fragmentShader: campusFrag }));
  campus.renderOrder = 2; scene.add(campus);
  let want = '';
  async function show(k, x) {
    if (want === k) return; want = k; const p = PLATES[k], t = await plate(k); if (want !== k) return;   // turned back meanwhile
    const u = campus.material.uniforms; u.tex.value = t; u.uBox.value.set(p.w, p.h); u.uBed.value = p.bed; campus.scale.set(p.w, p.h, 1); campus.position.set(wx(x), wy(H - p.h / 2), 0);
  }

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
      tex: { value: castTex[i] }, uT, uBeat: { value: 0 }, uSway: { value: reduced ? 0 : c.sway }, uBob: { value: reduced ? 0 : c.bob },
      uSp: { value: c.sp }, uO: { value: 1 }, uPx: { value: new THREE.Vector2(1 / im.width, 1 / im.height) },
    };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0, 10, 24), new THREE.ShaderMaterial({ ...flat, uniforms: u, vertexShader: castVert, fragmentShader: castFrag }));
    mesh.renderOrder = 20 + i; place(mesh, (x0 + x1) / 2, (y0 + y1) / 2, c.z);
    return { ...c, mesh, u, x0: (x0 + x1) / 2 };
  });
  const ballU = { uT: { value: 0 }, uO: { value: 1 } };
  const ball = new THREE.Mesh(new THREE.PlaneGeometry(88, 88), new THREE.ShaderMaterial({ ...flat, uniforms: ballU, vertexShader: uvVert, fragmentShader: ballFrag }));
  ball.renderOrder = 24; cast[0].mesh.add(ball);

  scene.add(new THREE.HemisphereLight(0xf2f6ff, 0x3f5f80, 2.4));
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.2); sun.position.set(-1, 2, 3); scene.add(sun);
  const drones = [[506, 262, .05, 1.02, 0], [2148, 276, .06, .98, 2.4]].map(([x, y, z, s, o]) => {
    const d = makeDrone(); d.scale.setScalar(s); d.traverse(m => { m.renderOrder = 6; }); place(d, x, y, z); d.userData.p.at = [x, y]; d.userData.o = o; return d;
  });

  // Confetti, behind and in front of the cast
  const N = reduced ? 0 : small ? 40 : 110, conf = [];
  const pal = a => a.map(c => new THREE.Color().setHex(c, THREE.LinearSRGBColorSpace));
  const PARTY = pal([0xff5fa2, 0xffb534, 0x58d68d, 0x5fd4f4, 0xff7a3c, 0xffe27a]);
  const cm = [10, 30].map(ro => {
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(9, 15), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false }), Math.max(1, N / 2));
    m.renderOrder = ro; m.frustumCulled = false; m.visible = N > 0; scene.add(m); return m;
  });
  for (let i = 0; i < N; i++) {
    const front = i % 2;
    conf.push({ m: cm[front], i: i >> 1, x: Math.random() * W, y: Math.random() * H, z: front ? .13 + Math.random() * .2 : Math.random() * .06, v: 26 + Math.random() * 40, r: Math.random() * 6, rs: 1 + Math.random() * 3, s: .5 + Math.random() * .6 });
  }
  conf.forEach((c, i) => c.m.setColorAt(c.i, PARTY[i % PARTY.length])); cm.forEach(m => { if (m.instanceColor) m.instanceColor.needsUpdate = true; });

  // ---- camera
  const st = { cx: W / 2, cy: H / 2, h: 900 }, M = 26; // M: spare artwork round the edge for parallax
  let vw = 1, vh = 1, aspect = 2.4;
  function resize() {
    const b = env.size(); vw = Math.max(1, b.w); vh = Math.max(1, b.h); aspect = vw / vh; const tall = aspect < 1.15;
    renderer.setSize(vw, vh, false); cam.aspect = aspect; cam.updateProjectionMatrix();
    // a wide screen sees the picture as it is painted; a tall one fits the three people to its width and sees more of the sky
    const h = tall ? Math.min(3400, 1130 / aspect) : Math.min(vh < 720 ? 1200 : 1120, (W - 2 * M) / aspect), w = h * aspect;
    st.h = h; st.cy = H - 8 - h / 2; st.cx = W / 2 + 80 * Math.min(1, Math.max(0, (1700 - w) / 350));
    home.x = wx(st.cx); home.y = wy(st.cy); home.d = h / 2 / TAN; cast.forEach(c => { c.mesh.userData.p.x = c.x0 + (tall ? c.near : 0); }); layoutPlaced();
    // the sky left for the lasers: under the bar at the top, between the menus at the sides, over the roof
    const k = vh / h, bar = tall && vw <= 760 ? 20 : vh < 500 ? 88 : 118, side = vw >= 1180 ? 225 : tall ? 16 : 40, v0 = st.cx - w / 2, top = st.cy - h / 2 + bar / k, foot = tall ? 200 : 352;
    show(tall ? 'up' : 'wide', tall ? st.cx : W / 2); drones.forEach((g, i) => { const { p } = g.userData; g.visible = !tall || h > 1500; [p.x, p.y] = tall ? [[930, 150], [1806, 96]][i] : p.at; }); layoutPlaced();
    lasers.lay({ x0: v0 + side / k, x1: v0 + w - side / k, y0: tall ? top + (foot - top) * .05 : top, y1: tall ? top + (foot - top) * .84 : foot, v0, v1: v0 + w, tall });
  }

  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  env.onPointer((x, y) => { ptr.x = x; ptr.y = y; });

  // ---- loop
  let last = performance.now(), t = 0, beat = 0, visible = true, asleep = false, slow = 0, seen = 0, prev = 0, half = !!env.plain, energy = .25; const dm = new THREE.Object3D();
  function tick(now) {
    requestAnimationFrame(tick);
    if (!visible || asleep || env.hidden()) { last = now; prev = 0; return; }
    if ((small || env.weak) && now - last < (env.plain ? 62 : half ? 28 : 13)) return;   // up to 60 a second on phones and weak laptops, so the lasers glide; 30 on those that cannot keep that up
    if (prev && ++seen > 20) { slow = now - prev > (half || !(small || env.weak) ? 45 : 24) ? slow + 1 : Math.max(0, slow - .34); if (slow > 14 && !half && (small || env.weak)) { half = true; slow = 0; seen = 0; } else if (slow > 14 && dpr > low) { dpr = Math.max(low, dpr * .78); renderer.setPixelRatio(dpr); resize(); slow = 0; seen = 0; } } prev = now;
    const real = Math.min(1, (now - last) / 1000), dt = Math.min(.05, real); last = now;   // the lasers keep real time on the slowest device too
    const a = getAudio(), still = reduced ? 0 : 1;
    if (!reduced) { t += dt; beat += dt * (a ? a.bpm : 96) / 120; }
    uT.value = t; energy += ((a ? .25 + a.energy : .25) - energy) * .2; lasers.tick(real, energy);
    const k = 1 - Math.exp(-dt * 4); ptr.sx += (ptr.x - ptr.sx) * k; ptr.sy += (ptr.y - ptr.sy) * k;
    const zoom = st.h / 1000, dx = ptr.sx * 17 * zoom * still, dy = -ptr.sy * 5 * zoom * still, d = st.h / 2 / TAN;
    cam.position.set(wx(st.cx) + dx, wy(st.cy) + dy, d);

    cast.forEach((c, i) => { c.u.uBeat.value = beat + i * .33; });
    const c0 = cast[0].u;
    ball.position.set(830 - 908 + Math.sin(t + .9) * c0.uSway.value, 827.5 - 588 + (Math.sin(t * 1.7) * .35 + Math.abs(Math.sin(beat * Math.PI)) * .65) * c0.uBob.value, 0);
    ballU.uT.value = t;

    drones.forEach((g, i) => {
      const { o, p, rotors } = g.userData;
      g.position.x = p.hx + Math.sin(t * .42 + o) * 46; g.position.y = p.hy + Math.sin(t * .9 + o) * 13;
      g.rotation.set(.34 + Math.sin(t * .7 + o) * .05, (i ? -.35 : .35) + Math.sin(t * .3 + o) * .35, -Math.cos(t * .42 + o) * .13);
      rotors.forEach((r, j) => { r.rotation.y = t * (31 + j) * (j % 2 ? 1 : -1); });
    });
    if (N) {
      const sw = st.h * aspect * 1.24, sh = st.h * 1.24, x0 = st.cx - sw / 2, y0 = st.cy - sh / 2, sc = .45 + .55 * zoom;
      const wrap = (v, lo, len) => lo + (((v - lo) % len) + len) % len;
      for (const c of conf) {
        c.y = wrap(c.y + c.v * dt * (.4 + zoom * .6), y0, sh); c.x = wrap(c.x + Math.sin(t * .8 + c.r) * 14 * dt, x0, sw); c.r += c.rs * dt;
        dm.position.set(wx(c.x), wy(c.y), c.z * d); dm.rotation.set(c.r * 1.3, c.r, c.r * .6); dm.scale.setScalar(c.s * sc * (1 - c.z)); dm.updateMatrix();
        c.m.setMatrixAt(c.i, dm.matrix);
      }
      cm.forEach(m => { m.instanceMatrix.needsUpdate = true; });
    }
    renderer.render(scene, cam); onFrame(lasers.shows);
  }
  env.onVisible(v => { visible = v; });
  // let the driver build the shaders in the background, and draw each two-sided surface once
  scene.traverse(o => { for (const m of [o.material].flat()) if (m) m.forceSinglePass = true; });
  resize(); await renderer.compileAsync(scene, cam);
  // the pictures go to the graphics chip one at a time, each already unpacked: all together in the first frame they held the page up for half a second on a slow machine
  for (const t of [await plate(want), ...castTex]) await hand(t);
  return { start() { env.onResize(resize); requestAnimationFrame(tick); }, sleep(v) { asleep = v; } };
}
