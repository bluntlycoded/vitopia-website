import * as THREE from 'three';

/* The laser show over Central Block. Lines of light write the countdown and VITOPIA 27 in the sky, stroke by stroke, and the
   beams that write them come from the roof of the building. Everything is in artwork pixels (see scene.js). */

// letters and figures as pen strokes on a grid 10 wide and 16 high, y downwards
const G = {
  0: ['3,0 7,0 10,3 10,13 7,16 3,16 0,13 0,3 3,0'], 1: ['1,3 5,0 5,16', '1,16 9,16'], 2: ['0,3 3,0 7,0 10,3 10,6 0,16 10,16'], 3: ['0,0 10,0 5,6 7,6 10,9 10,13 7,16 3,16 0,13'],
  4: ['7,16 7,0 0,11 10,11'], 5: ['10,0 0,0 0,7 7,7 10,10 10,13 7,16 0,16'], 6: ['9,0 3,0 0,3 0,13 3,16 7,16 10,13 10,10 7,7 0,7'], 7: ['0,0 10,0 10,2 4,16'],
  8: ['3,8 0,5 0,3 3,0 7,0 10,3 10,5 7,8 3,8 0,11 0,13 3,16 7,16 10,13 10,11 7,8'], 9: ['1,16 7,16 10,13 10,3 7,0 3,0 0,3 0,6 3,9 10,9'], ':': ['2,4.6 2,5.4', '2,10.6 2,11.4'],
  A: ['0,16 5,0 10,16', '2,11 8,11'], C: ['10,3 7,0 3,0 0,3 0,13 3,16 7,16 10,13'], D: ['0,0 7,0 10,3 10,13 7,16 0,16 0,0'], E: ['10,0 0,0 0,16 10,16', '0,8 7,8'], H: ['0,0 0,16', '10,0 10,16', '0,8 10,8'], I: ['2,0 2,16'],
  L: ['0,0 0,16 9,16'], M: ['0,16 0,0 5,8 10,0 10,16'], N: ['0,16 0,0 10,16 10,0'], O: ['3,0 7,0 10,3 10,13 7,16 3,16 0,13 0,3 3,0'], P: ['0,16 0,0 7,0 10,3 10,6 7,9 0,9'], R: ['0,16 0,0 7,0 10,3 10,6 7,9 0,9', '5,9 10,16'],
  S: ['10,2 8,0 2,0 0,2 0,6 2,8 8,8 10,10 10,14 8,16 2,16 0,14'], T: ['0,0 10,0', '5,0 5,16'], U: ['0,0 0,13 3,16 7,16 10,13 10,0'], V: ['0,0 5,16 10,0'], W: ['0,0 2.5,16 5,6 7.5,16 10,0'], Y: ['0,0 5,7 10,0', '5,7 5,16'],
};
const wide = c => (c === 'I' || c === ':' ? 4 : c === ' ' ? 5 : 10), long = (t, gap = 3) => [...t].reduce((n, c) => n + wide(c) + gap, -gap);
// the big figures: every cut corner becomes a quarter of a circle
const soften = p => p.flatMap((b, i) => {
  const a = p[i - 1]; if (!a) return [b]; const dx = b[0] - a[0], dy = b[1] - a[1]; if (Math.abs(dx) !== Math.abs(dy) || Math.abs(dx) > 3) return [b];
  const n = p[i - 2], m = p[i + 1], flatIn = n ? n[1] === a[1] : m ? m[0] === b[0] : true, c = flatIn ? [b[0], a[1]] : [a[0], b[1]];   // the corner that was cut off
  return [1, 2, 3, 4].map(k => { const t = k / 4 * Math.PI / 2, u = 1 - Math.sin(t), v = 1 - Math.cos(t); return [c[0] + (a[0] - c[0]) * u + (b[0] - c[0]) * v, c[1] + (a[1] - c[1]) * u + (b[1] - c[1]) * v]; });
});
const pens = round => Object.fromEntries(Object.entries(G).map(([c, strokes]) => {
  const seg = []; let all = 0;
  for (const s of strokes) { let p = s.split(' ').map(q => q.split(',').map(Number)); if (round) p = soften(p); for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; all += Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push([a, b, all]); } }
  let was = 0; return [c, seg.map(([a, b, to]) => { const s = [a, b, was / all, to / all]; was = to / all; return s; })];
}));
const PEN = pens(false), SOFT = pens(true), pen = g => (g.small ? PEN : SOFT)[g.c];
const GOLD = [1, .74, .25], TEAL = [.2, .9, .86], PINK = [1, .33, .62], VIOLET = [.62, .45, 1], HUE = [GOLD, TEAL, PINK, VIOLET];
// where the lasers stand on the roof
const WIDE = [[560, 424], [735, 424], [905, 424], [1075, 462], [1500, 464], [1680, 428], [1850, 428], [2010, 428]];
const UPRIGHT = [[875, 221], [1010, 221], [1125, 222], [1236, 240], [1490, 240], [1600, 222], [1735, 221], [1865, 221]];   // the picture for upright screens
let ROOF = WIDE; const SWEEP = 6, TEAM = 36, BEAMS = TEAM + SWEEP, MAX = 760;   // TEAM: the lasers that write; several share every figure
const WRITE = .5, NAME = 1.15, COUNT_FOR = 10, NAME_FOR = 5;   // seconds: a figure is written, the name is written; then how long each one stays

const quad = () => new THREE.PlaneGeometry(2, 2);
const line = `varying vec2 vP; varying float vL; varying vec3 vC;
  void lay(vec2 a, vec2 b, float r){ vec2 d = b - a; float l = length(d); d = l > .01 ? d / l : vec2(1., 0.); vL = l; vP = vec2(position.x > 0. ? l + r : -r, position.y * r);
    vec2 p = a + d * vP.x + vec2(-d.y, d.x) * vP.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x - 1288., 530.5 - p.y, 0., 1.); }`;

export function makeLasers(scene, { start, reduced, wx = 0 }) {
  const uT = { value: 0 }, geo = new THREE.InstancedBufferGeometry().copy(quad()), arr = {};
  for (const [k, n] of [['aAB', 4], ['aHue', 3], ['aPen', 4]]) { arr[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, arr[k]); }
  geo.instanceCount = 0;
  const flat = { transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide };
  const text = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...flat, uniforms: { uT }, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `attribute vec4 aAB, aPen; attribute vec3 aHue; uniform float uT; varying float vW, vNew, vK; varying vec2 vS; ${line}
      void main(){ float k = clamp((uT - aPen.x) / aPen.w, 0., 1.); k = k * k * (3. - 2. * k); float from = floor(aPen.y) / 1000., to = fract(aPen.y) * 1.001;
        vC = aHue; vW = aPen.z; vNew = exp(-max(0., uT - aPen.x - aPen.w) * 2.5); vK = k * 1.9; lay(aAB.xy, aAB.zw, vW * 3.6); vS = vec2(from, to); }`,
    fragmentShader: `varying vec2 vP; varying float vL, vW, vNew, vK; varying vec2 vS; varying vec3 vC;
      void main(){ float d = length(vec2(max(0., max(-vP.x, vP.x - vL)), vP.y)) / vW; if (d > 3.6) discard; float lit = 1. - smoothstep(vK - .85, vK, mix(vS.x, vS.y, clamp(vP.x / max(.01, vL), 0., 1.)));   /* the light runs along the stroke with a soft front */ float core = 1. - smoothstep(.16, .42, d), body = 1. - smoothstep(.42, .66, d), glow = exp(-d * 1.15) * .72 * (1. - smoothstep(2.4, 3.6, d));
        vec3 c = vC * max(body, glow) + (vec3(1.) - vC) * core * .82; gl_FragColor = vec4(c * mix(.36, 1. + .3 * vNew, lit), 1.); }` }));
  const bg = new THREE.InstancedBufferGeometry().copy(quad()), ray = {}; for (const [k, n] of [['aFrom', 2], ['aTo', 2], ['aTint', 3], ['aLit', 2]]) { ray[k] = new THREE.InstancedBufferAttribute(new Float32Array(BEAMS * n), n).setUsage(THREE.DynamicDrawUsage); bg.setAttribute(k, ray[k]); }
  bg.instanceCount = BEAMS;
  const rays = new THREE.Mesh(bg, new THREE.ShaderMaterial({ ...flat, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 aFrom, aTo, aLit; attribute vec3 aTint; varying float vO, vFar; ${line}
      void main(){ vC = aTint; vO = aLit.x; vFar = aLit.y; lay(aFrom, aTo, vO > .002 ? mix(20., 34., vFar) : 0.); }`,
    fragmentShader: `varying vec2 vP; varying float vL, vO, vFar; varying vec3 vC;
      void main(){ float x = clamp(vP.x / max(vL, 1.), 0., 1.), over = max(0., max(-vP.x, vP.x - vL)), d = length(vec2(over, vP.y)), w = mix(2.1, 5.5 + 13. * x, vFar);
        float ray = (1. - smoothstep(w * .3, w, d)) * mix(.85, .16, vFar) + exp(-d / (w * 2.6)) * mix(.4, .13, vFar);
        float src = exp(-length(vP) / 8.), hit = (1. - vFar) * exp(-length(vP - vec2(vL, 0.)) / 7.);
        vec3 c = vC * (ray * mix(1., .7, x) * mix(1., (1. - x), vFar) * (1. - smoothstep(mix(12., 24., vFar), mix(20., 34., vFar), d))) + mix(vC, vec3(1.), .6) * (src * .9 + hit * 1.1); gl_FragColor = vec4(c * vO, 1.); }` }));
  [rays, text].forEach((m, i) => { m.frustumCulled = false; m.renderOrder = 1 + i * .1; scene.add(m); });

  let box = null, slots = [], mode = '', since = 0, shows = '', t = 0, team = [];
  const ends = new Float32Array(TEAM * 3), ease = k => k * k * (3 - 2 * k);   // where each laser points now, and how bright it is
  /* what is written now: each letter with its place, size and colour. room: { x0, x1, y0, y1, tall } */
  const put = (list, str, x, y, u, up, hue, w, small) => { for (const c of str) { if (PEN[c]) list.push({ c, x, y, u, up, hue, w, small }); x += (wide(c) + 3) * u; } };
  function name() {
    const l = [], { x0, x1, y0, y1, tall } = box, W = x1 - x0, H = y1 - y0, mid = (x0 + x1) / 2;
    if (tall) { const u = Math.min(W / long('VITOPIA'), H / 46), up = 1.2, h = 16 * u * up, u2 = u * 1.25, top = y0 + (H - h - 5 * u - 16 * u2 * up) / 2; put(l, 'VITOPIA', mid - long('VITOPIA') * u / 2, top, u, up, TEAL, u * 1.5); put(l, '27', mid - long('27') * u2 / 2, top + h + 5 * u, u2, up, GOLD, u2 * 1.5); return l; }
    const n = long('VITOPIA') + 9, all = n + long('27'), u = Math.min(W / all, H / 17, 11); put(l, 'VITOPIA', mid - all * u / 2, y0 + (H - 16 * u) / 2, u, 1, TEAL, u * 1.45); put(l, '27', mid + (n - all / 2) * u, y0 + (H - 16 * u) / 2, u, 1, GOLD, u * 1.45); return l;
  }
  function count(v) {   // one line on every screen: days : hours : minutes : seconds, each with its word underneath
    const l = [], { x0, x1, y0, y1, tall } = box, sep = 10, all = v.reduce((n, s) => n + long(s), 0) + sep * 3, up = tall ? 1.55 : 1, u = Math.min((x1 - x0) / all, (y1 - y0) / (16 * up + 9.5), 10.5), h = 16 * u * up, s = Math.max(.27 * u, tall ? 2.7 : 0); let x = (x0 + x1) / 2 - all * u / 2; const y = y0 + (y1 - y0 - h - 9.5 * u) / 2;
    v.forEach((d, i) => { put(l, d, x, y, u, up, HUE[i], u * (tall ? 1.95 : 1.7)); const word = ['DAYS', 'HOURS', 'MINS', 'SECS'][i], w = long(d) * u; put(l, word, x + (w - long(word, 4) * s) / 2, y + h + 5 * u, s, 1.05, HUE[i], Math.max(s * 1.9, 4), true); x += w; if (i < 3) put(l, ':', x + (sep / 2 - 2) * u, y, u, up, [.9, .93, 1], u * 1.6); x += sep * u; });
    return l;
  }
  const pad = n => String(n).padStart(2, '0');
  function write(want, now, dur) {
    slots = want.map((g, i) => { const o = slots[i]; return o && o.c === g.c && g.c !== ':' && o.x === g.x && o.y === g.y && o.u === g.u ? o : { ...g, at: reduced ? -99 : now + (dur === NAME ? i * .06 : 0), dur: g.c === ':' ? .01 : dur }; });   // the two dots flash with every second
    // every big figure is written by a team: each laser has its own stretch of the pen's way, and all of them start together
    const large = slots.filter(g => g.c !== ':' && !g.small), per = Math.max(2, Math.min(box.tall ? 3 : 4, Math.floor(TEAM / Math.max(1, large.length)))); let n = 0;
    for (const g of slots) { const P = g.small || g.c === ':' ? 1 : per; for (const [a, b, from, to] of pen(g)) for (let p = Math.floor(from * P + 1e-6); p < P && p / P < to - 1e-6; p++) {
      if (n >= MAX) break; const A = Math.max(from, p / P), B = Math.min(to, (p + 1) / P), at = k => { const f = (k - from) / Math.max(1e-6, to - from); return [g.x + (a[0] + (b[0] - a[0]) * f) * g.u, g.y + (a[1] + (b[1] - a[1]) * f) * g.u * g.up]; };
      arr.aAB.setXYZW(n, ...at(A), ...at(B)); arr.aHue.setXYZ(n, ...g.hue); const way = v => (p % 2 ? 1 - v : v);   /* neighbours start from the same point and draw apart, so the light has no breaks */ arr.aPen.setXYZW(n, g.at, Math.round(way(A * P - p) * 1000) + Math.max(0, Math.min(.999, way(B * P - p) / 1.001)), g.w, g.dur); n++; } }
    geo.instanceCount = n; for (const a of Object.values(arr)) a.needsUpdate = true;
    // the lasers stand side by side along the whole roof, and each figure has the ones below it
    const big = slots.filter(g => g.c !== ':' && g.u > .5 * Math.max(...slots.map(q => q.u))), x = g => g.x + g.u * 5;
    const row = [...big].sort((a, b) => x(a) - x(b)), lit = ROOF.filter(r => r[0] > box.v0 + 8 && r[0] < box.v1 - 8);
    const roof = f => { const X = lit[0][0] + (lit.at(-1)[0] - lit[0][0]) * Math.min(1, Math.max(0, f)), i = Math.max(1, lit.findIndex(r => r[0] >= X)), [a, b] = [lit[i - 1], lit[i]]; return [X, a[1] + (b[1] - a[1]) * (X - a[0]) / Math.max(1, b[0] - a[0])]; };
    team = lit.length < 2 ? [] : row.flatMap((g, i) => Array.from({ length: per }, (_, p) => ({ g, p, per, from: roof((i * per + p + .5) / (row.length * per)) }))).slice(0, TEAM);
  }
  const spot = (g, k) => { const s = pen(g).find(q => k <= q[3]) ?? pen(g).at(-1), f = Math.min(1, Math.max(0, (k - s[2]) / Math.max(.001, s[3] - s[2]))); return [g.x + (s[0][0] + (s[1][0] - s[0][0]) * f) * g.u, g.y + (s[0][1] + (s[1][1] - s[0][1]) * f) * g.u * g.up]; };
  return {
    lay(room) { box = room; ROOF = room.tall ? UPRIGHT : WIDE; slots = []; shows = ''; },
    get shows() { return shows; },
    tick(dt, energy) {
      if (!box) return; t += dt; uT.value = t; const left = Math.max(0, start - Date.now()), was = mode;
      if (!mode) { mode = 'count'; since = t; } if (reduced ? false : t - since > (mode === 'count' ? COUNT_FOR : NAME_FOR)) { mode = mode === 'count' ? 'name' : 'count'; since = t; } if (!left) mode = 'name';
      const v = [Math.floor(left / 864e5), Math.floor(left / 36e5) % 24, Math.floor(left / 6e4) % 60, Math.floor(left / 1e3) % 60].map(pad), say = mode === 'name' ? 'VITOPIA 27' : v.join(':');
      if (say !== shows) { if (mode !== was) slots = []; shows = say; write(mode === 'name' ? name() : count(v), t, mode === 'name' ? NAME : WRITE); }
      for (let i = 0; i < TEAM; i++) {
        const m = team[i]; if (!m) { ends[i * 3 + 2] = 0; ray.aLit.setXY(i, 0, 0); continue; }
        // while its figure is being written a laser draws its own stretch; afterwards it glides to and fro along it, dimmer
        const { g, p, per } = m, age = t - g.at, busy = age >= 0 && age < g.dur, k = busy ? ease(age / g.dur) : reduced ? .5 : .5 + .5 * Math.cos((age - g.dur) * (1.1 + .13 * p) + (age < 0 ? Math.PI : 0)), [X, Y] = spot(g, (p + Math.min(.999, Math.max(.001, p % 2 ? 1 - k : k))) / per);
        const fresh = !ends[i * 3 + 2], pull = fresh ? 1 : 1 - Math.exp(-dt * (busy ? 34 : 12)), o = i * 3; ends[o] += (X - ends[o]) * pull; ends[o + 1] += (Y - ends[o + 1]) * pull;
        const want = busy ? 1 : age < 0 ? .3 : .62; ends[o + 2] += (want - ends[o + 2]) * (reduced ? 1 : 1 - Math.exp(-dt * (want > ends[o + 2] ? 26 : 5)));
        ray.aFrom.setXY(i, ...m.from); ray.aTo.setXY(i, ends[o], ends[o + 1]); ray.aTint.setXYZ(i, ...g.hue); ray.aLit.setXY(i, Math.max(.004, ends[o + 2]), 0);
      }
      for (let i = 0; i < SWEEP; i++) { const n = TEAM + i, r = ROOF[Math.round(i * (ROOF.length - 1) / (SWEEP - 1))], a = -Math.PI / 2 + Math.sin(t * .3 + i * 1.3) * .5 + (i - 2.5) * .13, len = box.tall ? 1700 : 900; ray.aFrom.setXY(n, ...r); ray.aTo.setXY(n, r[0] + Math.cos(a) * len, r[1] + Math.sin(a) * len); ray.aTint.setXYZ(n, ...HUE[i % 4]); ray.aLit.setXY(n, .55 + .5 * energy, 1); }
      for (const a of Object.values(ray)) a.needsUpdate = true;
    },
  };
}
