import * as THREE from 'three';

/* The visitor's own body. The crowd is drawn from ready-made frames; the one person you walk with is posed again for every picture:
   the captured motion is read smoothly between its frames, standing, walking, dancing and riding melt into one another, the length
   of the step fits the speed (so no foot slides), and the lowest sole is always set exactly on the ground.
   Bones: 1 pelvis, 2-4 spine, 5 neck, 6 head, 7-10 left arm, 11-14 right arm, 15-18 left leg, 19-22 right leg. +x is the left side. */
const PAR = [-1, 0, 1, 2, 3, 4, 5, 4, 7, 8, 9, 4, 11, 12, 13, 1, 15, 16, 17, 1, 19, 20, 21], N = 23, HALF = Math.PI / 180;
// where each bone turns, in metres, in the pose the bodies were made in (left side; the right one is its mirror)
const joints = f => { const c = f ? { 1: [0, .93, 0], 2: [0, 1.044, 0], 3: [0, 1.168, 0], 4: [0, 1.289, -.018], 5: [0, 1.454, -.07], 6: [0, 1.522, -.056] } : { 1: [0, .95, 0], 2: [0, 1.015, 0], 3: [0, 1.168, -.008], 4: [0, 1.321, -.02], 5: [0, 1.521, -.012], 6: [0, 1.587, .008] };
  const l = f ? [[.08, 1.4, -.045], [.172, 1.38, -.061], [.337, 1.23, -.018], [.524, 1.063, .031], [.091, .92, -.013], [.105, .49, .01], [.118, .1, -.063], [.152, .002, .069]] : [[.084, 1.476, -.028], [.21, 1.428, -.025], [.388, 1.25, .025], [.588, 1.046, .081], [.092, .895, 0], [.105, .493, .048], [.117, .102, -.015], [.151, .002, .119]];
  const J = []; J[0] = [0, 0, 0]; for (const k in c) J[k] = c[k]; [7, 8, 9, 10, 15, 16, 17, 18].forEach((b, i) => { J[b] = l[i]; J[b + 4] = [-l[i][0], l[i][1], l[i][2]]; }); return J; };
const qmul = (o, a, b) => { const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b; o[0] = aw * bx + ax * bw + ay * bz - az * by; o[1] = aw * by - ax * bz + ay * bw + az * bx; o[2] = aw * bz + ax * by - ay * bx + az * bw; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; };
const rot = (x, y, z, a) => { const s = Math.sin(a / 2), l = Math.hypot(x, y, z); return [x / l * s, y / l * s, z / l * s, Math.cos(a / 2)]; }, chain = (...q) => q.reduce((a, b) => qmul([], a, b)), inv = q => [-q[0], -q[1], -q[2], q[3]];
const mat = (q, m) => { const [x, y, z, w] = q; m[0] = 1 - 2 * (y * y + z * z); m[1] = 2 * (x * y - z * w); m[2] = 2 * (x * z + y * w); m[3] = 2 * (x * y + z * w); m[4] = 1 - 2 * (x * x + z * z); m[5] = 2 * (y * z - x * w); m[6] = 2 * (x * z - y * w); m[7] = 2 * (y * z + x * w); m[8] = 1 - 2 * (x * x + y * y); return m; };
const mt = new THREE.Matrix4(), tq = new THREE.Quaternion(), smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };

export function makeBody(base) {
  const raw = base.bones.image.data, W = N * 12, J = joints(base.female), clips = base.clips, cut = {}, fps = clips.walk.count / clips.walk.dur;   // phones get the motion with half as many frames a second
  // a clip as turns of each bone about its joint, seen from the bone it hangs on
  const read = name => cut[name] ||= (() => {
    const c = clips[name], Q = new Float32Array(c.count * N * 4), D = new Float32Array(c.count * N * 3), M = new Float32Array(W), R = new Float32Array(9), T = [0, 0, 0];
    for (let f = 0; f < c.count; f++) { for (let i = 0; i < W; i++) M[i] = THREE.DataUtils.fromHalfFloat(raw[(c.start + f) * W + i]);
      for (let b = 1; b < N; b++) { const p = PAR[b] * 12, k = b * 12, j = J[b]; // inverse of the parent, times this one
        for (let r = 0; r < 3; r++) { for (let s = 0; s < 3; s++) R[r * 3 + s] = M[p + r] * M[k + s] + M[p + 4 + r] * M[k + 4 + s] + M[p + 8 + r] * M[k + 8 + s]; T[r] = M[p + r] * (M[k + 3] - M[p + 3]) + M[p + 4 + r] * (M[k + 7] - M[p + 7]) + M[p + 8 + r] * (M[k + 11] - M[p + 11]); }
        mt.set(R[0], R[1], R[2], 0, R[3], R[4], R[5], 0, R[6], R[7], R[8], 0, 0, 0, 0, 1); tq.setFromRotationMatrix(mt).normalize(); const o = (f * N + b) * 4; Q[o] = tq.x; Q[o + 1] = tq.y; Q[o + 2] = tq.z; Q[o + 3] = tq.w;
        for (let r = 0; r < 3; r++) D[(f * N + b) * 3 + r] = R[r * 3] * j[0] + R[r * 3 + 1] * j[1] + R[r * 3 + 2] * j[2] + T[r] - j[r]; } }
    return { Q, D, n: c.count };
  })();
  const aQ = new Float32Array(N * 4), aD = new Float32Array(N * 3); let sum = 0;
  const add = (b, q, d, w) => { const i = b * 4, s = aQ[i] * q[0] + aQ[i + 1] * q[1] + aQ[i + 2] * q[2] + aQ[i + 3] * q[3] < 0 ? -w : w; for (let k = 0; k < 4; k++) aQ[i + k] += q[k] * s; for (let k = 0; k < 3; k++) aD[b * 3 + k] += d[k] * w; };
  const tq4 = [0, 0, 0, 1], td = [0, 0, 0];
  const layClip = (name, phase, w) => {
    const c = read(name), a = Math.floor(phase), u = phase - a, F = [a - 1, a, a + 1, a + 2].map(f => (f + c.n) % c.n), C = [u * (-.5 + u * (1 - .5 * u)), 1 + u * u * (-2.5 + 1.5 * u), u * (.5 + u * (2 - 1.5 * u)), u * u * (-.5 + .5 * u)];
    for (let b = 1; b < N; b++) { const o = (F[1] * N + b) * 4; tq4.fill(0); td.fill(0); for (let i = 0; i < 4; i++) { const k = (F[i] * N + b) * 4, e = (F[i] * N + b) * 3, s = c.Q[k] * c.Q[o] + c.Q[k + 1] * c.Q[o + 1] + c.Q[k + 2] * c.Q[o + 2] + c.Q[k + 3] * c.Q[o + 3] < 0 ? -C[i] : C[i]; for (let r = 0; r < 4; r++) tq4[r] += c.Q[k + r] * s; for (let r = 0; r < 3; r++) td[r] += c.D[e + r] * C[i]; }
      const l = Math.hypot(...tq4) || 1; for (let r = 0; r < 4; r++) tq4[r] /= l; add(b, tq4, td, w); } sum += w;
  };
  // on the drone: side on, feet apart, knees soft, looking where you are going, arms a little out to balance
  const TURN = -82 * HALF, zero = [0, 0, 0];
  const layRide = (t, crouch, w) => {
    const P = []; const flex = (24 + crouch * 16 + Math.sin(t * 2.1) * 1.6) * HALF, sway = Math.sin(t * 1.7) * 3 * HALF;
    for (const [s, h] of [[1, 15], [-1, 19]]) { const o = s > 0 ? 0 : 4, hip = chain(rot(0, 0, 1, s * 14 * HALF), rot(0, 1, 0, s * h * HALF), rot(1, 0, 0, -flex * 1.05)), knee = rot(1, 0, 0, flex * 2); P[15 + o] = hip; P[16 + o] = knee; P[17 + o] = chain(inv(chain(hip, knee)), rot(0, 1, 0, s * h * HALF)); }
    const look = -TURN; P[1] = rot(1, 0, 0, 5 * HALF); P[2] = chain(rot(0, 1, 0, look * .14), rot(1, 0, 0, (5 + crouch * 7) * HALF)); P[3] = rot(0, 1, 0, look * .17); P[4] = rot(0, 1, 0, look * .15); P[5] = chain(rot(0, 1, 0, look * .16), rot(1, 0, 0, -5 * HALF)); P[6] = chain(rot(0, 1, 0, look * .2), rot(1, 0, 0, -4 * HALF));
    for (const s of [1, -1]) { const o = s > 0 ? 7 : 11; P[o + 1] = chain(rot(0, 0, 1, -s * 17 * HALF + sway), rot(0, 1, 0, -s * 14 * HALF)); P[o + 2] = rot(-.67, -s * .74, 0, (30 + crouch * 10) * HALF); }
    for (let b = 1; b < N; b++) add(b, P[b] || [0, 0, 0, 1], zero, w); sum += w;
  };
  // points on the soles
  const g = base.lods[0].attributes, soles = []; for (let i = 0; i < g.position.count; i++) if (g.position.getY(i) < .03) { let k = 0; for (let c = 1; c < 4; c++) if (g.jw.getComponent(i, c) > g.jw.getComponent(i, k)) k = c; const b = g.ji.getComponent(i, k); if (g.jw.getComponent(i, k) > .7 && [17, 18, 21, 22].includes(b)) soles.push([b, g.position.getX(i), g.position.getY(i), g.position.getZ(i)]); }
  const out = new Float32Array(W), tex = new THREE.DataTexture(out, N * 3, 1, THREE.RGBAFormat, THREE.FloatType), M = Array.from({ length: N }, () => new Float32Array(12)), r9 = new Float32Array(9), q = [0, 0, 0, 1]; M[0].set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
  const SW = clips.walk.speed || 1.1, long = Math.max(1, Math.min(1.24, 1.21 / SW)), acts = new Map(); let ph = 0, idle = 0, wWalk = 0;
  const api = { model: { ...base, bones: tex }, clip: { start: 0, count: 1 }, soles, bones: M, get phase() { return ph; },
    step(dt, { speed = 0, ride = 0, act = '', t = 0, crouch = 0 }) {
      const e = 1 - Math.exp(-dt * 9); wWalk += ((act ? 0 : smooth(.12, .75, speed)) - wWalk) * e; if (wWalk < .02 && speed < .1) ph = clips.walk.count * (speed ? 0 : .5); // sets off with a whole step
      ph = (ph + dt * fps * Math.max(.45, speed / (SW * long)) * (speed > .05 ? 1 : wWalk)) % clips.walk.count; idle = (idle + dt * fps) % clips.idle.count;
      if (act && !acts.has(act)) acts.set(act, { w: 0, p: 0 }); let busy = 0; for (const [k, a] of acts) { a.w += ((k === act ? 1 : 0) - a.w) * (1 - Math.exp(-dt * 6)); a.p = (a.p + dt * fps) % clips[k].count; if (a.w < .01 && k !== act) acts.delete(k); else busy += a.w; }
      aQ.fill(0); aD.fill(0); sum = 0; const free = Math.max(0, 1 - busy) * (1 - ride);
      if (free * (1 - wWalk) > .002) layClip('idle', idle, free * (1 - wWalk)); if (free * wWalk > .002) layClip('walk', ph, free * wWalk); for (const [k, a] of acts) if (a.w * (1 - ride) > .002) layClip(k, a.p, a.w * (1 - ride)); if (ride > .002) layRide(t, crouch, ride);
      // down the bones, from the pelvis outward; a longer step swings the thighs further and keeps the feet as they were
      const more = (long - 1) * free * wWalk / sum, A = TURN * ride; let kick = [0, 0];
      for (let b = 1; b < N; b++) { const i = b * 4, l = Math.hypot(aQ[i], aQ[i + 1], aQ[i + 2], aQ[i + 3]) || 1; for (let k = 0; k < 4; k++) q[k] = aQ[i + k] / l;
        if (more > .001) { const s = b > 18 ? 1 : 0; if (b === 15 || b === 19) { kick[s] = (2 * Math.atan2(q[0], q[3]) + .02) * more; qmul(q, rot(1, 0, 0, kick[s]), [...q]); } else if (b === 17 || b === 21) qmul(q, rot(1, 0, 0, -kick[s]), [...q]); }
        mat(q, r9); const j = J[b], P = M[PAR[b]], O = M[b], x = aD[b * 3] / sum + j[0], y = aD[b * 3 + 1] / sum + j[1], z = aD[b * 3 + 2] / sum + j[2], t0 = x - r9[0] * j[0] - r9[1] * j[1] - r9[2] * j[2], t1 = y - r9[3] * j[0] - r9[4] * j[1] - r9[5] * j[2], t2 = z - r9[6] * j[0] - r9[7] * j[1] - r9[8] * j[2];
        for (let r = 0; r < 3; r++) { const a = P[r * 4], c = P[r * 4 + 1], d = P[r * 4 + 2]; for (let k = 0; k < 3; k++) O[r * 4 + k] = a * r9[k] + c * r9[3 + k] + d * r9[6 + k]; O[r * 4 + 3] = a * t0 + c * t1 + d * t2 + P[r * 4 + 3]; } }
      let low = 9; for (const [b, x, y, z] of soles) { const m = M[b], h = m[4] * x + m[5] * y + m[6] * z + m[7]; if (h < low) low = h; }
      const cs = Math.cos(A), sn = Math.sin(A); for (let b = 0; b < N; b++) { const m = M[b], o = b * 12; for (let k = 0; k < 4; k++) { out[o + k] = cs * m[k] + sn * m[8 + k]; out[o + 4 + k] = m[4 + k]; out[o + 8 + k] = cs * m[8 + k] - sn * m[k]; } out[o + 7] -= low; }
      tex.needsUpdate = true; api.low = low;
    },
    // the height of the lowest sole and where each heel is, for the checks
    feet() { const h = b => { let y = 9, z = 0; for (const s of soles) if (s[0] === b || s[0] === b + 1) { const o = s[0] * 12, v = out[o + 4] * s[1] + out[o + 5] * s[2] + out[o + 6] * s[3] + out[o + 7]; if (v < y) { y = v; } } const o = b * 12, j = J[b]; z = out[o + 8] * j[0] + out[o + 9] * j[1] + out[o + 10] * j[2] + out[o + 11]; return { y, z }; }; return [h(17), h(21)]; },
  };
  api.step(0, {}); return api;
}
