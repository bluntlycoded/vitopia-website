import type { Sport } from "./sports";

/** Colours come from the theme, so an admin's palette reaches the animations too. */
export interface Ink { ink: string; gold: string; violet: string; teal: string; pink: string; bg: string }
export type C = CanvasRenderingContext2D;
export type P = [number, number];
/** torso lean, then upper arm, forearm (near, far), then thigh, shin (near, far). Degrees from straight down, forward is positive. */
export type Pose = [number, number, number, number, number, number, number, number, number];
export type Scene = (c: C, t: number, k: Ink) => void;

export const GROUND = 168, TAU = Math.PI * 2, RAD = Math.PI / 180;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const ease = (v: number) => v * v * (3 - 2 * v);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const polar = (p: P, len: number, deg: number, f = 1): P => [p[0] + f * len * Math.sin(deg * RAD), p[1] + len * Math.cos(deg * RAD)];
/** Where a ball is on a throw from a to b that rises h above the straight line. */
const arc = (a: P, b: P, h: number, k: number): P => [mix(a[0], b[0], k), mix(a[1], b[1], k) - 4 * h * k * (1 - k)];
/** The pair of keyframes around a moment, and how far between them it is. */
function between<T>(t: number, frames: [number, T][]): [T, T, number] {
  const found = frames.findIndex(([at]) => at >= t), i = found < 0 ? frames.length - 1 : Math.max(1, found), a = frames[i - 1]!, b = frames[i]!;
  return [a[1], b[1], ease(part(t, a[0], b[0]))];
}
export const keys = (t: number, frames: [number, Pose][]): Pose => { const [a, b, k] = between(t, frames); return a.map((v, n) => mix(v, b[n]!, k)) as Pose; };
const num = (t: number, frames: [number, number][]): number => mix(...between(t, frames));

export function line(c: C, pts: P[], w: number, color: string | CanvasGradient) {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round";
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke();
}
export function dot(c: C, p: P, r: number, color: string | CanvasGradient) { c.fillStyle = color; c.beginPath(); c.arc(p[0], p[1], r, 0, TAU); c.fill(); }

interface Body { near: P; far: P; head: P; hip: P; neck: P }
type BodyOpts = { up?: number; face?: 1 | -1; kit?: string; size?: number; ground?: number };
/** Pure joint positions shared by body() and prop contact math so balls/batons never miss hands. */
function rig(x: number, pose: Pose, { up = 0, face = 1, size = 1, ground = GROUND }: BodyOpts = {}) {
  const torso = 33 * size, arm = 17 * size, thigh = 23 * size, [lean, a1, a2, b1, b2, t1, s1, t2, s2] = pose;
  const reach = (a: number, b: number) => thigh * (Math.cos(a * RAD) + Math.cos(b * RAD)), drop = Math.max(reach(t1, s1), reach(t2, s2)) + 4 * size;
  const hip: P = [x, ground - drop - up], neck: P = [hip[0] + face * torso * Math.sin(lean * RAD), hip[1] - torso * Math.cos(lean * RAD)];
  const limb = (from: P, len: number, d1: number, d2: number): [P, P, P] => { const m = polar(from, len, d1, face); return [from, m, polar(m, len, d2, face)]; };
  const near = limb(neck, arm, a1, a2), far = limb(neck, arm, b1, b2), leg = limb(hip, thigh, t1, s1), legFar = limb(hip, thigh, t2, s2), head = polar(neck, 14 * size, 180 - lean * 0.6, face);
  return { hip, neck, near, far, leg, legFar, head, toe: [leg[2][0] + face * 7 * size, leg[2][1] + 0.5] as P };
}
/** Stands a figure on the ground, or `up` above it, facing right (1) or left (-1). */
export function body(c: C, k: Ink, x: number, pose: Pose, opts: BodyOpts = {}): Body {
  const { up = 0, face = 1, kit = k.pink, size = 1, ground = GROUND } = opts, thigh = 23 * size, [, , , , , t1] = pose;
  const { hip, neck, near, far, leg, legFar, head } = rig(x, pose, opts);
  const shade = "#a99bd8", shoe = (p: P): P[] => [p, [p[0] + face * 7 * size, p[1] + 0.5]];
  c.fillStyle = "#0005"; c.beginPath(); c.ellipse(x, ground + 3, 26 * size * (1 - Math.min(up, 60) / 110), 4 * size, 0, 0, TAU); c.fill();
  line(c, far, 7 * size, shade); line(c, legFar, 9 * size, shade); line(c, shoe(legFar[2]), 6 * size, k.gold);
  line(c, leg, 10 * size, k.ink); line(c, shoe(leg[2]), 6.5 * size, k.gold); line(c, [hip, polar(hip, thigh * 0.5, t1, face)], 12 * size, k.violet);
  const g = c.createLinearGradient(neck[0] - 10, neck[1], neck[0] + 12, hip[1]); g.addColorStop(0, kit); g.addColorStop(1, k.violet); line(c, [[neck[0], neck[1] + 3 * size], hip], 17 * size, g);
  dot(c, head, 9.5 * size, k.ink); c.strokeStyle = kit; c.lineWidth = 3 * size; c.beginPath(); c.arc(head[0], head[1], 8.6 * size, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  line(c, near, 7.5 * size, k.ink);
  return { near: near[2], far: far[2], head, hip, neck };
}
/** One moment of a running stride: the knee folds while its leg swings forward. */
export const run = (phase: number, lean = 14): Pose => {
  const s = Math.sin(phase), d = Math.cos(phase), leg = (a: number, b: number): [number, number] => { const th = 38 * a + 6; return [th, th - 18 - 62 * Math.max(0, b)]; };
  return [lean, -46 * s, -46 * s + 82, 46 * s, 46 * s + 82, ...leg(s, d), ...leg(-s, -d)];
};

const SKINS = { leather: ["#ff7568", "#a30f16"], foot: ["#ffffff", "#aab0d6"], basket: ["#ffb055", "#c4500f"], volley: ["#fff7d6", "#f0b429"], tennis: ["#f2ff8a", "#a9c71b"], white: ["#ffffff", "#ffd9a8"], iron: ["#d5d9ec", "#4d527a"] } as const;
function ball(c: C, p: P, r: number, kind: keyof typeof SKINS, spin = 0) {
  const g = c.createRadialGradient(p[0] - r * 0.35, p[1] - r * 0.4, r * 0.1, p[0], p[1], r); g.addColorStop(0, SKINS[kind][0]); g.addColorStop(1, SKINS[kind][1]); dot(c, p, r, g);
  if (kind === "iron" || kind === "white") return;
  c.save(); c.beginPath(); c.arc(p[0], p[1], r, 0, TAU); c.clip(); c.translate(...p); c.rotate(spin); c.strokeStyle = kind === "leather" || kind === "tennis" ? "#fff" : "#1a1233"; c.lineWidth = r * 0.14; c.beginPath();
  if (kind === "leather") { c.moveTo(0, -r); c.lineTo(0, r); c.stroke(); }
  else if (kind === "tennis") { c.arc(-r * 1.1, 0, r * 0.9, 0, TAU); c.moveTo(r * 2, 0); c.arc(r * 1.1, 0, r * 0.9, 0, TAU); c.stroke(); }
  else if (kind === "foot") { c.fillStyle = "#1a1c44"; for (let i = 0; i < 6; i++) { const a = (i / 5) * TAU, d = i === 5 ? 0 : r * 0.88; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.3, 0, TAU); c.fill(); } }
  else { c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.moveTo(-r, -r); c.quadraticCurveTo(0, 0, -r, r); c.moveTo(r, -r); c.quadraticCurveTo(0, 0, r, r); c.stroke(); }
  c.restore();
}
/** Fading ghosts of a moving thing: `at` gives its position at any time. */
function trail(c: C, t: number, from: number, at: (t: number) => P, r: number, color: string) {
  for (let i = 9; i > 0; i--) { const s = t - i * 0.014; if (s < from) continue; c.globalAlpha = 0.34 * (1 - i / 10); dot(c, at(s), r * (1 - i / 14), color); }
  c.globalAlpha = 1;
}
export function burst(c: C, p: P, t: number, at: number, color: string, size = 30) {
  const k = (t - at) / 0.16; if (k < 0 || k > 1) return; c.globalAlpha = 1 - k;
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + 0.2, q = size * k * 0.45, r = size * ease(k); line(c, [[p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q], [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r]], 2.6, i % 2 ? color : "#fff"); }
  c.globalAlpha = 1;
}
export function floor(c: C, k: Ink, color = k.gold) { const g = c.createLinearGradient(-30, 0, 350, 0); g.addColorStop(0, "transparent"); g.addColorStop(0.2, color); g.addColorStop(0.8, color); g.addColorStop(1, "transparent"); line(c, [[-30, GROUND + 4], [350, GROUND + 4]], 2.5, g); }
function net(c: C, k: Ink, x: number, top: number, bottom = GROUND) {
  line(c, [[x, top - 4], [x, GROUND + 3]], 4, k.gold); c.globalAlpha = 0.6; for (let y = top; y < bottom; y += 8) line(c, [[x - 5, y], [x + 5, y + 5]], 1.2, k.ink); c.globalAlpha = 1; line(c, [[x - 6, top], [x + 6, top]], 4, k.ink);
}
type Racquet = "badminton" | "tabletennis" | "tennis";
const racquetHead = (hand: P, deg: number, face: number, kind: Racquet): P => polar(hand, kind === "tabletennis" ? 15 : 32, deg, face);
function racquet(c: C, k: Ink, hand: P, deg: number, face: number, kind: Racquet): P {
  const paddle = kind === "tabletennis", len = paddle ? 9 : 22, head = racquetHead(hand, deg, face, kind); line(c, [hand, polar(hand, len, deg, face)], 3, k.gold);
  if (paddle) { dot(c, head, 9, "#e0263f"); return head; }
  c.strokeStyle = kind === "tennis" ? k.teal : k.pink; c.lineWidth = 2.6; c.fillStyle = "#ffffff2e"; c.beginPath(); c.ellipse(head[0], head[1], 9, 12, -face * deg * RAD, 0, TAU); c.fill(); c.stroke(); return head;
}
const TARTAN = "#c94a2c";
function lanes(c: C, k: Ink, speed: number, t: number) {
  c.fillStyle = TARTAN; c.beginPath(); c.roundRect(-40, GROUND - 6, 400, 30, 6); c.fill(); for (const y of [GROUND + 3, GROUND + 13]) line(c, [[-40, y], [360, y]], 1.4, "#fff");
  c.globalAlpha = 0.5; for (let i = 0; i < 9; i++) { const x = ((((i * 52 - t * speed) % 440) + 440) % 440) - 60, y = 60 + ((i * 37) % 70); line(c, [[x, y], [x + 34, y]], 1.8, i % 2 ? k.gold : k.teal); } c.globalAlpha = 1;
}

/** Two players and a net. The ball crosses both ways in one loop, meeting each racket head exactly at peak swing. */
const rally = (kind: Racquet): Scene => (c, t, k) => {
  const table = kind === "tabletennis", xs: P = table ? [56, 264] : [58, 262], high = kind === "badminton" ? 56 : kind === "tennis" ? 30 : 18;
  const pose = (w: number): Pose => [mix(4, 10, w), mix(-30, 56, w), mix(20, 74, w), 34, 74, 26, 2, -22, -34];
  const hitAt = (x: number, face: 1 | -1): P => racquetHead(rig(x, pose(1), { face, up: 3 }).near[2], 128, face, kind);
  const a = hitAt(xs[0], 1), b = hitAt(xs[1], -1);
  floor(c, k);
  if (table) { for (const [p, q] of [[116, 110], [204, 210]] as const) line(c, [[p, 131], [q, 170]], 4, k.ink); line(c, [[102, 128], [218, 128]], 7, "#1c5fd6"); line(c, [[102, 125], [218, 125]], 1.6, "#fff"); line(c, [[160, 124], [160, 112]], 2.4, k.ink); }
  else net(c, k, 160, kind === "tennis" ? 132 : 104, kind === "tennis" ? GROUND : 134);
  const at = (s: number): P => {
    const u = ((s % 1) + 1) % 1, right = u < 0.5, v = right ? u * 2 : u * 2 - 1, [p, q] = right ? [a, b] : [b, a]; if (kind === "badminton") return arc(p, q, high, v);
    const land: P = [mix(p[0], q[0], 0.72), table ? 120 : 162]; return v < 0.72 ? arc(p, land, high, v / 0.72) : arc(land, q, table ? 10 : 12, (v - 0.72) / 0.28);
  };
  xs.forEach((x, i) => {
    const u = (t + (i ? 0.5 : 0) + 0.12) % 1, w = u < 0.24 ? Math.sin((u / 0.24) * Math.PI) : 0, face = i ? -1 : 1;
    const f = body(c, k, x, pose(w), { face, kit: i ? k.teal : k.pink, up: w * 3 }); racquet(c, k, f.near, mix(150, 128, w), face, kind);
  });
  const r = table ? 5 : 6, p = at(t), q = at(t + 0.01); trail(c, t, -9, at, r - 1, k.gold); burst(c, a, t, 0, k.gold, 20); burst(c, b, t, 0.5, k.gold, 20);
  if (kind !== "badminton") return ball(c, p, r, table ? "white" : "tennis", t * 20);
  c.save(); c.translate(...p); c.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(2, -2.5); c.lineTo(-14, -8); c.lineTo(-14, 8); c.lineTo(2, 2.5); c.fill(); for (const f of [-4, 0, 4]) line(c, [[2, f / 3], [-13, f * 1.6]], 1, "#8a8fc0"); dot(c, [3, 0], 4.2, k.pink); c.restore();
};
const jump = (hops: number): Scene => (c, t, k) => {
  const start = 0.3, end = 0.86, from = 96, to = 268, pit = hops > 1 ? 224 : 176; floor(c, k);
  const g = c.createLinearGradient(0, GROUND, 0, GROUND + 16); g.addColorStop(0, "#f2cf8a"); g.addColorStop(1, "#a3713a"); c.fillStyle = g; c.beginPath(); c.roundRect(pit, GROUND, 324 - pit, 14, 4); c.fill(); line(c, [[from - 4, GROUND + 4], [from + 12, GROUND + 4]], 5, "#fff");
  const u = part(t, start, end), n = Math.min(hops - 1, Math.floor(u * hops)), v = u * hops - n, flying = u > 0 && u < 1, x = t < start ? mix(-20, from, t / start) : mix(from, to, u), up = flying ? 4 * (hops > 1 ? [22, 20, 40][n]! : 54) * v * (1 - v) : 0;
  const air = keys(v, [[0, [6, 60, 90, -60, -20, 60, 10, -40, -70]], [0.5, [-6, 150, 170, 140, 160, 40, -30, 10, -50]], [1, [34, 70, 80, 60, 70, 84, 66, 72, 56]]]);
  if (flying) { for (let i = 5; i > 0; i--) { c.globalAlpha = 0.07 * (6 - i); dot(c, [x - i * 9, GROUND - 40 - up + i * 3], 13, k.teal); } c.globalAlpha = 1; }
  body(c, k, x, t < start ? run(t * 46) : u >= 1 ? [46, 80, 90, 60, 70, 96, 8, 88, 0] : air, { up });
  if (t <= end) return;
  const s = part(t, end, 1); c.globalAlpha = 1 - s; for (let i = 0; i < 16; i++) { const a = Math.PI * (0.12 + 0.76 * (i / 15)); dot(c, [to + Math.cos(a) * 46 * s, GROUND - Math.sin(a) * (24 + (i % 4) * 9) * s + 26 * s * s], 2.4, "#f2cf8a"); } c.globalAlpha = 1;
};
/** A spike over the net. The other player gets low and digs it back up. */
const spike: Scene = (c, t, k) => {
  const hit = 0.44, dug = 0.74, ready: Pose = [12, 60, 70, 40, 50, 40, -10, -6, -30], dig: Pose = [24, 58, 62, 54, 58, 62, -22, 6, -50];
  const one = (s: number): [number, Pose, BodyOpts] => [num(s, [[0, 98], [hit, 134], [1, 140]]), keys(s, [[0, [22, -40, -20, -50, -30, 50, -20, 20, -40]], [0.3, [-10, -160, -120, 130, 150, 10, -50, -20, -80]], [hit, [8, 162, 168, 60, 40, 0, -30, -10, -50]], [0.62, [24, 60, 40, -30, 0, 20, -20, 0, -30]], [1, [10, 30, 60, -10, 30, 30, -10, -10, -34]]]), { up: 32 * Math.sin(Math.PI * part(s, 0.18, 0.72)) }];
  const two = (s: number): [number, Pose, BodyOpts] => [num(s, [[0, 262], [hit, 262], [dug, 268], [1, 262]]), keys(s, [[0, ready], [hit, ready], [dug - 0.06, dig], [dug, dig], [0.86, [4, 104, 112, 98, 106, 30, 0, -10, -26]], [1, ready]]), { face: -1 }];
  const palm = rig(...one(hit)).near[2], wrist = rig(...two(dug)).near[2], hand: P = [palm[0] + 6, palm[1] - 6], land: P = [wrist[0] - 1, wrist[1] - 11], from: P = [84, 120];
  const at = (s: number): P => (s < hit ? arc(from, hand, 28, clamp(s / hit)) : s < dug ? arc(hand, land, 2, part(s, hit, dug)) : arc(land, [214, -20], 6, part(s, dug, 1)));
  floor(c, k); net(c, k, 178, 78, 112); body(c, k, ...one(t)); const [x, p, o] = two(t); body(c, k, x, p, { ...o, kit: k.teal });
  trail(c, t, 0, at, 9, k.gold); ball(c, at(t), 9, "volley", t * 12); burst(c, hand, t, hit, k.gold); burst(c, land, t, dug, k.teal, 22);
};
/** Throwball: each player catches in both hands, winds up and throws it back. The two are half a loop apart, so the scene has no seam. */
const catchThrow: Scene = (c, t, k) => {
  const caught = 0.8, flight = 0.3; // a player lets go at 0 and catches the return at `caught`
  const at = (s: number, i: number) => (((s + (i ? 0 : 0.5)) % 1) + 1) % 1, face = (i: number) => (i ? -1 : 1);
  const pose = (u: number) => keys(u, [[0, [16, 152, 142, 30, 60, 34, 2, -26, -44]], [0.12, [26, 80, 50, -20, 10, 36, 4, -28, -50]], [0.34, [8, 66, 118, 54, 106, 26, 4, -20, -28]], [0.66, [8, 84, 128, 72, 114, 30, 0, -22, -34]], [caught, [2, 122, 134, 114, 128, 22, 4, -22, -30]], [0.86, [-4, 96, 150, 80, 132, 26, 2, -20, -28]], [0.92, [-14, 186, 226, 110, 100, 30, 6, -30, -46]], [1, [16, 152, 142, 30, 60, 34, 2, -26, -44]]]);
  const stand = (u: number, i: number): [number, BodyOpts] => [(i ? 246 : 74) + face(i) * num(u, [[0, 8], [0.34, 0], [caught, -2], [0.92, -8], [1, 8]]), { face: face(i), up: 7 * Math.sin(Math.PI * part(u, caught - 0.08, caught + 0.06)) }];
  const held = (u: number, i: number): P => { const [x, o] = stand(u, i), p = pose(u); return polar(rig(x, p, o).near[2], 7, p[2], face(i)); };
  const ballAt = (s: number): P => { const i = at(s, 1) < 0.5 ? 1 : 0, u = at(s, i); return u < flight ? arc(held(0, i), held(caught, 1 - i), 28, u / flight) : held(at(s, 1 - i), 1 - i); };
  floor(c, k); net(c, k, 160, 78, 112);
  for (const i of [0, 1]) { const u = at(t, i), [x, o] = stand(u, i); body(c, k, x, pose(u), { ...o, kit: i ? k.teal : k.pink }); }
  const go = t < 0.5 ? 0 : 0.5; if (t - go < flight) trail(c, t, go, ballAt, 9, k.gold);
  ball(c, ballAt(t), 9, "volley", TAU * (part(t, 0.5, 0.5 + flight) - part(t, 0, flight))); burst(c, ballAt(t), t, 0.3, k.gold, 22); burst(c, ballAt(t), t, 0.8, k.teal, 22);
};
const field = (disc: boolean): Scene => (c, t, k) => {
  const go = 0.48, one = (s: number): [number, Pose] => [num(s, [[0, 78], [0.45, 108], [1, 112]]), keys(s, disc ? [[0, [16, -80, -80, 60, 80, 40, -6, 0, -30]], [0.3, [14, -84, -86, 80, 90, 44, -4, 0, -34]], [0.48, [4, 104, 112, -60, -40, 24, 4, -30, -40]], [1, [16, 30, 10, -40, -30, 30, 0, -34, -44]]] : [[0, [30, 60, 190, 40, 60, 56, -20, 40, -40]], [0.28, [-14, 40, 180, 80, 110, 44, -20, 10, -30]], [0.48, [16, 128, 130, -30, 0, 14, 2, -30, -36]], [1, [24, 60, 40, -40, -10, 34, 0, -34, -50]]])];
  const palm = rig(...one(go)).near[2], from: P = [palm[0], palm[1] - (disc ? 0 : 6)], at = (s: number): P => arc(from, [340, disc ? 96 : 150], disc ? 60 : 44, part(s, go, 1)); floor(c, k); c.strokeStyle = k.ink; c.lineWidth = 2; c.beginPath(); c.ellipse(100, GROUND + 5, 48, 8, 0, 0, TAU); c.stroke();
  c.globalAlpha = 0.35; for (let i = 1; i < 5; i++) { c.beginPath(); c.ellipse(100, GROUND + 5, 48 + i * 48, 8 + i * 5, 0, -0.5, 0.5); c.stroke(); } c.globalAlpha = 1;
  const face = disc && Math.cos(part(t, 0.05, 0.42) * TAU * 2) < 0 ? -1 : 1;
  const p = body(c, k, ...one(t), { face });
  const held = t < go, o: P = held ? [p.near[0], p.near[1] - (disc ? 0 : 6)] : at(t); if (!held) trail(c, t, go, at, 8, k.gold);
  if (disc) { c.save(); c.translate(...o); c.rotate(-0.25); const g = c.createLinearGradient(0, -5, 0, 5); g.addColorStop(0, "#fff0c4"); g.addColorStop(1, k.gold); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 12, 4.5, 0, 0, TAU); c.fill(); c.restore(); } else ball(c, o, 9, "iron");
  burst(c, from, t, go, k.gold, 26);
};
function goal(c: C, k: Ink, top: number, bulge: number) {
  c.globalAlpha = 0.55; c.strokeStyle = k.ink; c.lineWidth = 1.1; for (let i = 0; i <= 5; i++) { const y = mix(top + 4, GROUND, i / 5); c.beginPath(); c.moveTo(264, y); c.quadraticCurveTo(290 + bulge * 2, y + 2, 312, y + 3); c.stroke(); } for (let i = 0; i <= 5; i++) { const x = 266 + i * 9; c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + bulge, mix(top, GROUND, 0.5), x + 2, GROUND + 3); c.stroke(); }
  c.globalAlpha = 1; line(c, [[312, GROUND + 3], [312, top + 6], [262, top], [262, GROUND + 3]], 5, "#fff");
}
/** Two fighters on a mat: one steps in and kicks, the other guards and gives way. */
const bout = (high: boolean): Scene => (c, t, k) => {
  const hit = 0.46, on = part(t, hit, 0.66), guard: Pose = [6, 70, 130, 50, 120, 34, 0, -24, -34], white = "#f6f2ff"; c.fillStyle = high ? "#1c5fd6" : "#c0342e"; c.beginPath(); c.roundRect(24, GROUND, 272, 12, 4); c.fill(); line(c, [[44, GROUND + 6], [276, GROUND + 6]], 1.6, "#ffffffb0");
  const chamber: Pose = [-8, 60, 130, 40, 110, 96, 10, -6, -10], kick: Pose = high ? [-34, 40, 90, -40, 10, 122, 120, -8, -4] : [-18, 50, 120, -50, 20, 92, 90, -10, -6];
  const other = body(c, k, num(t, [[0, 236], [hit, high ? 206 : 216], [0.66, 244], [1, 236]]), keys(t, [[0, guard], [0.3, guard], [hit, [-6, 100, 150, 90, 140, 30, 4, -26, -34]], [0.66, [-20, 90, 130, 70, 110, 44, 10, -30, -30]], [1, guard]]), { face: -1, kit: high ? "#2f7df0" : white });
  const one = (s: number): [number, Pose, BodyOpts] => [num(s, [[0, 86], [0.3, 132], [hit, 146], [0.66, 132], [1, 86]]), keys(s, [[0, guard], [0.3, chamber], [hit, kick], [0.56, kick], [0.68, chamber], [1, guard]]), { kit: high ? "#e8343f" : white, up: high ? 10 * Math.sin(Math.PI * part(s, 0.32, 0.68)) : 0 }], me = body(c, k, ...one(t));
  for (const [b, f, color] of [[me, 1, high ? k.gold : "#17142b"], [other, -1, high ? k.gold : k.pink]] as const) { line(c, [[b.hip[0] - 8, b.hip[1] - 2], [b.hip[0] + 8, b.hip[1] - 2]], 4, color); line(c, [[b.hip[0], b.hip[1] - 1], [b.hip[0] - f * (8 + on * 5), b.hip[1] + 12]], 3, color); }
  burst(c, rig(...one(hit)).toe, t, hit, k.gold, 38);
};
/** Two boxers in the ring: a jab, then a cross, both taken on the other one's gloves. */
const box: Scene = (c, t, k) => {
  const jab = 0.28, cross = 0.52, red = "#ef3340", blue = "#2f7df0", guard: Pose = [8, 42, 150, 62, 158, 28, -4, -22, -36];
  for (const [i, color] of [red, "#ffffff", blue].entries()) { const y = 96 + i * 21; line(c, [[20, y], [300, y]], 2.6, color + "c0"); }
  for (const [x, color] of [[18, red], [302, blue]] as const) { line(c, [[x, 86], [x, GROUND + 4]], 7, k.ink); for (let i = 0; i < 3; i++) line(c, [[x, 92 + i * 21], [x, 100 + i * 21]], 10, color); }
  c.fillStyle = "#3a6fb8"; c.beginPath(); c.roundRect(8, GROUND, 304, 13, 4); c.fill(); line(c, [[20, GROUND + 6], [300, GROUND + 6]], 1.6, "#ffffffa0");
  const step = 2.5 * Math.abs(Math.sin(t * TAU * 2)), one = (s: number): [number, Pose, BodyOpts] => [num(s, [[0, 92], [jab, 126], [0.4, 116], [cross, 130], [0.7, 112], [1, 92]]),
    keys(s, [[0, guard], [0.16, guard], [jab, [12, 42, 150, 98, 98, 34, 4, -26, -38]], [0.4, [2, 20, 140, 56, 156, 28, -4, -22, -36]], [cross, [22, 98, 98, 60, 158, 44, 6, -30, -44]], [0.6, [20, 92, 100, 60, 158, 42, 4, -30, -44]], [0.76, guard], [1, guard]]), { kit: red, up: s < 0.16 || s > 0.76 ? step : 0 }];
  const cover: Pose = [4, 58, 164, 74, 166, 26, -4, -24, -36], other = body(c, k, num(t, [[0, 226], [jab, 190], [0.4, 194], [cross, 198], [0.64, 212], [1, 226]]), keys(t, [[0, guard], [0.18, cover], [cross, cover], [0.62, [-12, 60, 162, 76, 166, 30, 6, -26, -34]], [0.82, guard], [1, guard]]), { face: -1, kit: blue, up: t > 0.82 ? step : 0 }), me = body(c, k, ...one(t));
  for (const [b, f, dark, light] of [[other, -1, "#1c4fae", blue], [me, 1, "#b01824", red]] as const) for (const [p, color] of [[b.far, dark], [b.near, light]] as const) { dot(c, p, 8, color); dot(c, [p[0] - f * 2.5, p[1] - 5.5], 3.4, color); dot(c, [p[0] + f * 2.5, p[1] - 3], 1.8, "#ffffffb0"); }
  burst(c, [rig(...one(jab)).far[2][0] + 8, rig(...one(jab)).far[2][1]], t, jab, k.teal, 26); burst(c, [rig(...one(cross)).near[2][0] + 8, rig(...one(cross)).near[2][1]], t, cross, k.gold, 38);
};
const KNIGHT = "M58 232 L148 232 L148 214 L136 204 C134 170 152 150 152 112 C152 66 122 38 92 32 L86 12 L70 36 C52 52 46 78 34 100 C28 112 38 126 52 122 L70 112 C84 112 92 106 96 98 C98 136 66 150 66 204 L58 214Z M50 238 L156 238 L156 250 L50 250Z";

export const SCENES: Record<Sport, Scene> = {
  cricket(c, t, k) {
    const hit = 0.44, pitch: P = [120, GROUND - 5];
    const cricketPose = (s: number) => keys(s, [[0, [22, 30, 20, 40, 30, 24, 0, -22, -20]], [0.3, [10, -30, -80, 0, -50, 30, 0, -24, -20]], [hit, [24, 48, 40, 40, 44, 44, 10, -34, -40]], [0.66, [2, 130, 170, 120, 160, 34, 4, -30, -34]], [1, [-4, 140, 190, 130, 180, 24, 4, -24, -28]]]);
    const batDeg = (s: number) => num(s, [[0, 10], [0.3, -150], [hit, 30], [0.62, 170], [1, 200]]);
    const spot: P = polar(rig(232, cricketPose(hit), { face: -1 }).near[2], 30, batDeg(hit), -1);
    const at = (s: number): P => (s < 0.24 ? arc([-16, 84], pitch, 6, s / 0.24) : s < hit ? arc(pitch, spot, 9, part(s, 0.24, hit)) : arc(spot, [-30, -46], 44, part(s, hit, 1)));
    floor(c, k, "#e2c07a"); for (const x of [262, 269, 276]) line(c, [[x, 118], [x, GROUND + 2]], 3.6, k.gold); line(c, [[261, 116], [277, 116]], 3, k.ink);
    const p = body(c, k, 232, cricketPose(t), { face: -1, kit: k.teal });
    const deg = batDeg(t), top = polar(p.near, 10, deg, -1), toe = polar(p.near, 46, deg, -1), g = c.createLinearGradient(...top, ...toe); g.addColorStop(0, "#f8e0ac"); g.addColorStop(1, "#c98f48"); line(c, [p.near, top], 4, k.pink); line(c, [top, toe], 10, g);
    trail(c, t, 0, at, 7, k.gold); ball(c, at(t), 7.5, "leather", t * 26); burst(c, spot, t, hit, k.gold, 40);
  },
  football(c, t, k) {
    const kick = 0.36, strike: Pose = [-8, -60, -30, 70, 80, 46, 40, -8, -14], runX = (s: number) => num(s, [[0, 60], [0.34, 110], [1, 122]]), from: P = [rig(runX(kick), strike).toe[0] + 8, GROUND - 6], to: P = [288, 104], bulge = 14 * Math.sin(Math.PI * part(t, 0.68, 0.96)); floor(c, k, k.teal); c.globalAlpha = 0.55; c.strokeStyle = k.ink; c.lineWidth = 1.1;
    for (let i = 0; i <= 6; i++) { const y = 88 + i * 13.5; c.beginPath(); c.moveTo(262, y); c.quadraticCurveTo(290 + bulge * 2, y + 2, 312, y + 6); c.stroke(); } for (let i = 0; i <= 5; i++) { const x = 264 + i * 9.6; c.beginPath(); c.moveTo(x, 86); c.quadraticCurveTo(x + bulge, 128, x + 3, GROUND + 3); c.stroke(); }
    c.globalAlpha = 1; line(c, [[312, GROUND + 3], [312, 90], [260, 84], [260, GROUND + 3]], 5, "#fff");
    const at = (s: number): P => (s < kick ? from : s < 0.68 ? arc(from, to, 26, part(s, kick, 0.68)) : arc(to, [276, GROUND - 6], 4, part(s, 0.68, 1)));
    body(c, k, runX(t), t < 0.2 ? run(t * 40) : keys(t, [[0.2, [10, 50, 90, -50, 0, -40, -96, 20, 6]], [kick, strike], [0.52, [-16, -70, -50, 84, 90, 86, 74, -4, -10]], [1, [2, 20, 50, -20, 20, 20, 4, -14, -20]]]));
    trail(c, t, kick, at, 9, k.gold); ball(c, at(t), 9.5, "foot", t < kick ? 0 : t * 18); burst(c, from, t, kick, k.gold, 32); burst(c, to, t, 0.68, k.teal, 34);
  },
  volleyball: spike, throwball: catchThrow,
  basketball(c, t, k) {
    const hoop: P = [262, 72], go = 0.34, one = (s: number): [number, Pose, BodyOpts] => [96, keys(s, [[0, [16, 60, 130, 50, 120, 40, -14, 10, -30]], [0.2, [22, 70, 140, 60, 130, 54, -30, 24, -44]], [0.36, [0, 156, 168, 140, 160, 4, -4, -8, -20]], [0.6, [4, 150, 110, 120, 90, 8, 0, -10, -16]], [1, [16, 60, 130, 50, 120, 40, -14, 10, -30]]]), { up: 22 * Math.sin(Math.PI * part(s, 0.22, 0.6)) }];
    const palm = rig(...one(go)).near[2], hand: P = [palm[0] + 5, palm[1] - 9], sway = Math.sin(part(t, 0.72, 0.92) * Math.PI) * 5; floor(c, k); line(c, [[300, GROUND + 3], [300, 60], [286, 60]], 6, k.violet); c.fillStyle = "#ffffffd9"; c.fillRect(282, 34, 5, 46);
    const at = (s: number): P => (s < 0.72 ? arc(hand, hoop, 30, part(s, go, 0.72)) : [hoop[0], mix(hoop[1], GROUND - 9, part(s, 0.72, 0.96) ** 2)]);
    const p = body(c, k, ...one(t));
    if (t >= go) trail(c, t, go, at, 10, k.gold); ball(c, t < go ? [p.near[0] + 5, p.near[1] - 9] : at(t), 10.5, "basket", t < go ? 0 : -t * 10);
    c.strokeStyle = "#fff"; c.lineWidth = 1.5; for (let i = 0; i <= 4; i++) { const x = -16 + i * 8; c.beginPath(); c.moveTo(hoop[0] + x, hoop[1]); c.quadraticCurveTo(hoop[0] + x * 0.7 + sway, hoop[1] + 14, hoop[0] + x * 0.5, hoop[1] + 26 + sway); c.stroke(); } line(c, [[hoop[0] - 18, hoop[1]], [hoop[0] + 20, hoop[1]]], 4.5, "#ff5a26"); burst(c, hoop, t, 0.72, k.gold, 34);
  },
  khokho(c, t, k) {
    const squat: Pose = [30, 60, 20, 50, 10, 96, -34, 84, -46], reach: Pose = [30, 72, 62, -40, -10, 50, 4, -36, -70], tag = 0.42, back = rig(192, squat).neck, stop = back[0] - 7 - rig(0, reach).near[2][0], touch = rig(stop, reach).near[2]; floor(c, k); for (const x of [18, 302]) line(c, [[x, 92], [x, GROUND + 3]], 6, k.gold);
    [84, 132, 236].forEach((x, i) => body(c, k, x, squat, { face: i % 2 ? -1 : 1, kit: k.violet, size: 0.86 }));
    if (t < tag + 0.12) { c.globalAlpha = 1 - part(t, tag, tag + 0.12); body(c, k, mix(-24, stop, part(t, 0, tag)), t < 0.3 ? run(t * 44) : keys(t, [[0.3, run(13.2)], [tag, reach], [0.6, reach]])); c.globalAlpha = 1; }
    body(c, k, mix(192, 292, part(t, 0.5, 1)), t < 0.6 ? keys(t, [[0, squat], [tag, squat], [0.6, run(26, 24)]]) : run(26 + (t - 0.6) * 44, 20), { kit: t > tag ? k.pink : k.violet }); body(c, k, mix(200, 350, t), run(t * 44 + 1.6), { kit: k.teal, size: 0.94 }); burst(c, touch, t, tag, k.gold, 32);
  },
  kabaddi(c, t, k) {
    const touch = 0.46; floor(c, k); line(c, [[56, GROUND - 2], [40, GROUND + 14]], 5, "#fff");
    for (const [x, i] of [[232, 0], [270, 1], [304, 2]] as const) body(c, k, x + num(t, [[0, 4], [touch, i ? 0 : 6], [0.7, -26 - i * 4], [1, -44]]), keys(t, [[0, [26, 66, 80, 60, 74, 46, -10, 14, -40]], [0.5, [6, 60, 70, 50, 60, 30, -4, -4, -30]], [0.72, [50, 92, 92, 86, 88, 60, 8, -34, -60]], [1, [56, 96, 96, 90, 90, 64, 10, -36, -62]]]), { face: -1, kit: k.teal });
    body(c, k, num(t, [[0, 30], [0.2, 108], [touch, 158], [0.62, 128], [1, 18]]), keys(t, [[0, [18, 70, 90, -40, 0, 44, -4, -16, -50]], [0.24, [24, 80, 96, 60, 90, 40, -20, 10, -40]], [touch, [54, 98, 92, -60, -50, 78, 20, -52, -58]], [0.66, [10, 60, 60, -30, 10, 40, -10, -20, -60]], [1, [-6, 40, 60, -40, -10, 30, -6, -30, -70]]])); burst(c, [214, 122], t, touch, k.gold, 38); burst(c, [44, GROUND - 6], t, 0.84, k.pink, 30);
  },
  badminton: rally("badminton"), tabletennis: rally("tabletennis"), tennis: rally("tennis"),
  chess(c, t, k) {
    const at = (x: number, y: number): P => [160 + (x - y) * 28, 78 + (x + y) * 14], n = 5;
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) {
      const hot = (x === 1 && y === 3) || (x === 2 && y === 1); c.fillStyle = (x + y) % 2 ? k.violet : "#f3e6cf"; c.beginPath(); [at(x - 0.5, y - 0.5), at(x + 0.5, y - 0.5), at(x + 0.5, y + 0.5), at(x - 0.5, y + 0.5)].forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill();
      if (hot) { c.globalAlpha = 0.45 + 0.3 * Math.sin(t * TAU * 2); c.fillStyle = k.gold; c.fill(); c.globalAlpha = 1; }
    }
    const u = ease(part(t, 0.22, 0.56)), a = at(1, 3), b = at(2, 1), gone = part(t, 0.54, 0.86), [x, y] = arc(a, b, 48, u);
    const pawn = (p: P, color: string, turn = 0, fade = 1) => { c.save(); c.globalAlpha = fade; c.translate(p[0], p[1] + 4); c.rotate(turn); c.fillStyle = color; c.beginPath(); c.moveTo(-11, 0); c.quadraticCurveTo(-3, -8, -4, -20); c.lineTo(4, -20); c.quadraticCurveTo(3, -8, 11, 0); c.fill(); dot(c, [0, -26], 7.5, color); c.restore(); };
    pawn(at(0, 1), "#8d7be0"); if (gone < 1) pawn([b[0] + gone * 70, b[1] - Math.sin(gone * 3) * 34], "#8d7be0", gone * 5, 1 - gone); pawn(at(4, 2), k.gold);
    c.fillStyle = "#0006"; c.beginPath(); c.ellipse(mix(a[0], b[0], u), mix(a[1], b[1], u) + 4, 17, 6, 0, 0, TAU); c.fill();
    const squash = Math.sin(part(t, 0.56, 0.7) * Math.PI) * 0.1, path = new Path2D(KNIGHT); c.save(); c.translate(x, y + 7); c.scale(-0.3 * (1 + squash), 0.3 * (1 - squash)); c.translate(-103, -250); const g = c.createLinearGradient(40, 0, 156, 0); g.addColorStop(0, "#fff4cf"); g.addColorStop(1, k.gold); c.fillStyle = g; c.fill(path); c.lineWidth = 4; c.strokeStyle = "#7a4e14"; c.stroke(path); c.restore(); burst(c, [b[0], b[1] - 8], t, 0.55, k.gold, 44);
  },
  sprint(c, t, k) {
    lanes(c, k, 620, t); c.globalAlpha = 0.5; for (let i = 0; i < 2; i++) body(c, k, num(t, [[0, 60], [0.72, 214], [1, 260]]) - 58 - i * 44 - t * 12, run(t * 44 + i * 2 + 1), { kit: i ? k.violet : k.teal, size: 0.9, ground: GROUND - 3 }); c.globalAlpha = 1; line(c, [[246, 84], [246, GROUND]], 4, k.gold);
    const p = run(t * 44, t > 0.74 ? -4 : 18); if (t > 0.74) p.splice(1, 4, 150, 172, 146, 168); body(c, k, num(t, [[0, 60], [0.72, 214], [1, 260]]), p, { ground: GROUND + 6 });
    const s = part(t, 0.74, 1); c.strokeStyle = k.pink; c.lineWidth = 5; c.beginPath(); c.moveTo(246, 108); c.bezierCurveTo(250 + s * 30, 108 + Math.sin(t * 30) * 10 * s, 258 + s * 44, 122 + s * 22, 258 + s * 66, 104 + Math.sin(t * 24) * 18 * s); c.stroke(); burst(c, [246, 108], t, 0.74, k.gold, 44);
  },
  relay(c, t, k) {
    const pass = 0.46, reach = Math.sin(Math.PI * part(t, 0.24, 0.68)), p = run(t * 44), q = run(t * 44 + 1.4); lanes(c, k, 620, t);
    p[1] = mix(p[1], 88, reach); p[2] = mix(p[2], 92, reach); q[3] = mix(q[3], -72, reach); q[4] = mix(q[4], -80, reach);
    // at pass, shift runner 1 horizontally so both hands meet cleanly
    const pPass = run(pass * 44), qPass = run(pass * 44 + 1.4), rPass = Math.sin(Math.PI * part(pass, 0.24, 0.68));
    pPass[1] = mix(pPass[1], 88, rPass); pPass[2] = mix(pPass[2], 92, rPass); qPass[3] = mix(qPass[3], -72, rPass); qPass[4] = mix(qPass[4], -80, rPass);
    const x2Pass = 204, r1Pass = rig(140, pPass, { ground: GROUND + 4 }), r2Pass = rig(x2Pass, qPass, { ground: GROUND + 4 });
    const x1Pass = 140 + (r2Pass.far[2][0] - r1Pass.near[2][0]);
    const x1 = num(t, [[0, 48], [pass, x1Pass], [1, Math.max(82, x1Pass - 32)]]), x2 = num(t, [[0, 224], [pass, x2Pass], [1, 286]]);
    const r1 = rig(x1, p, { ground: GROUND + 4 }), r2 = rig(x2, q, { ground: GROUND + 4 });
    // attach baton directly to holder's hand and rotate with their forearm (one cohesive asset)
    const handoff = part(t, pass - 0.04, pass + 0.04), h: P = [mix(r1.near[2][0], r2.far[2][0], handoff), mix(r1.near[2][1], r2.far[2][1], handoff)];
    const a1 = Math.atan2(r1.near[2][1] - r1.near[1][1], r1.near[2][0] - r1.near[1][0]), a2 = Math.atan2(r2.far[2][1] - r2.far[1][1], r2.far[2][0] - r2.far[1][0]);
    const angle = mix(a1, a2, handoff) + (t < pass ? -0.18 : 0.18);
    const one = body(c, k, x1, p, { ground: GROUND + 4 });
    c.save(); c.translate(h[0], h[1]); c.rotate(angle);
    line(c, [[-12, 0], [12, 0]], 8.5, "#fff8ea"); line(c, [[-11, 0], [11, 0]], 5.5, k.gold); line(c, [[-3, 0], [3, 0]], 5.5, k.pink);
    c.restore();
    body(c, k, x2, q, { kit: k.teal, ground: GROUND + 4 });
    // draw both hands/forearms visibly reaching onto the baton during handoff
    if (Math.abs(t - pass) < 0.16) line(c, [r2.far[1], r2.far[2]], 7, "#a99bd8");
    if (t < pass + 0.04) dot(c, one.near, 4, k.ink);
    if (t > pass - 0.04) dot(c, r2.far[2], 4, "#a99bd8");
    burst(c, h, t, pass, k.gold, 34);
  },
  longjump: jump(1), triplejump: jump(3), shotput: field(false), discus: field(true),
  lifting(c, t, k) {
    // front-facing lifter: symmetric stance, torso, arms and barbell locked straight onto both hands
    const x = 160, plateH = 23, barTop = 44, barFloor = GROUND + 3 - plateH;
    const by = num(t, [[0, barFloor], [0.14, barFloor], [0.34, 102], [0.46, 86], [0.6, barTop], [1, barTop]]) + (t > 0.6 ? Math.sin(t * 90) * 0.8 : 0);
    const hipY = num(t, [[0, 140], [0.14, 140], [0.34, 118], [0.46, 122], [0.6, 116], [1, 116]]);
    const shY = num(t, [[0, 104], [0.14, 104], [0.34, 84], [0.46, 86], [0.6, 80], [1, 80]]);
    const shW = 14, hipW = 10, footX = 18, kneeOut = num(t, [[0, 26], [0.14, 26], [0.34, 20], [0.46, 22], [0.6, 18], [1, 18]]);
    const gripX = num(t, [[0, 24], [0.46, 24], [0.6, 28], [1, 28]]), elbY = num(t, [[0, 126], [0.14, 126], [0.34, 92], [0.46, 102], [0.6, 60], [1, 60]]);
    const elbX = num(t, [[0, 24], [0.14, 24], [0.34, 30], [0.46, 28], [0.6, 26], [1, 26]]);
    floor(c, k);
    c.fillStyle = "#0005"; c.beginPath(); c.ellipse(x, GROUND + 3, 42, 4.5, 0, 0, TAU); c.fill();
    // legs & shoes
    for (const s of [-1, 1]) {
      const hip: P = [x + s * hipW * 0.7, hipY], knee: P = [x + s * kneeOut, (hipY + GROUND) / 2 + 2], foot: P = [x + s * footX, GROUND];
      line(c, [hip, knee, foot], 9.5, k.ink); line(c, [[foot[0] - s * 2, foot[1] + 0.5], [foot[0] + s * 6, foot[1] + 0.5]], 6.5, k.gold);
      line(c, [hip, [mix(hip[0], knee[0], 0.5), mix(hip[1], knee[1], 0.5)]], 11.5, k.violet);
    }
    // torso & head facing the camera
    const g = c.createLinearGradient(x, shY, x, hipY); g.addColorStop(0, k.pink); g.addColorStop(1, k.violet);
    c.fillStyle = g; c.beginPath(); c.moveTo(x - shW, shY); c.lineTo(x + shW, shY); c.lineTo(x + hipW, hipY + 3); c.lineTo(x - hipW, hipY + 3); c.closePath(); c.fill();
    line(c, [[x - shW, shY + 2], [x + shW, shY + 2]], 6, k.pink);
    const headY = shY - 9; dot(c, [x, headY], 10, k.ink);
    c.strokeStyle = k.pink; c.lineWidth = 3; c.beginPath(); c.arc(x, headY, 9, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
    // arms connecting shoulders → elbows → exact barbell grip points
    for (const s of [-1, 1]) line(c, [[x + s * shW, shY + 3], [x + s * elbX, elbY], [x + s * gripX, by]], 7, k.ink);
    // barbell & plates
    line(c, [[x - 92, by], [x + 92, by]], 4.2, "#dfe3f5");
    for (const s of [-1, 1]) for (const [d, h, color] of [[62, plateH, k.pink], [71, 19, k.teal], [79, 13, k.gold]] as const) { c.fillStyle = color; c.beginPath(); c.roundRect(x + s * d - 4, by - h, 8, h * 2, 3); c.fill(); }
    for (const s of [-1, 1]) dot(c, [x + s * gripX, by], 4.5, k.ink);
    burst(c, [x, by], t, 0.6, k.gold, 70);
  },
  hockey(c, t, k) {
    const hit = 0.4;
    const hockeyPose = (s: number) => keys(s, [[0, [34, 40, 50, 20, 44, 50, -20, -20, -50]], [0.22, [20, -60, -90, -40, -80, 40, -6, -30, -50]], [hit, [36, 48, 44, 34, 40, 56, 4, -36, -44]], [0.62, [24, 110, 130, 100, 120, 40, 0, -34, -56]], [1, [20, 60, 70, 40, 60, 34, 0, -26, -40]]]);
    const stickDeg = (s: number) => num(s, [[0, 38], [0.22, -110], [hit, 34], [0.6, 128], [1, 60]]);
    const hookAtHit = polar(polar(rig(90, hockeyPose(hit)).near[2], 44, stickDeg(hit)), 5, stickDeg(hit) + 84);
    const from: P = [hookAtHit[0], GROUND - 5], to: P = [288, 148], at = (s: number): P => (s < hit ? [mix(from[0] - 58, from[0], s / hit), from[1]] : s < 0.68 ? arc(from, to, 5, part(s, hit, 0.68)) : arc(to, [278, GROUND - 5], 2, part(s, 0.68, 1)));
    floor(c, k, k.teal); goal(c, k, 104, 13 * Math.sin(Math.PI * part(t, 0.68, 0.94)));
    const p = body(c, k, num(t, [[0, 48], [hit, 90], [1, 104]]), hockeyPose(t));
    const deg = stickDeg(t), top = polar(p.near, 9, deg + 180), toe = polar(p.near, 44, deg), hook = polar(toe, 10, deg + 84); line(c, [top, p.near], 5, k.pink); line(c, [p.near, toe, hook], 5.5, "#f0c987");
    trail(c, t, hit, at, 5.5, k.gold); ball(c, at(t), 6, "white"); burst(c, from, t, hit, k.gold, 32); burst(c, to, t, 0.68, k.teal, 30);
  },
  handball(c, t, k) {
    const go = 0.44, one = (s: number): [number, Pose, BodyOpts] => [num(s, [[0, 40], [0.24, 104], [go, 138], [1, 156]]), s < 0.22 ? run(s * 42) : keys(s, [[0.22, run(0.22 * 42)], [0.32, [-14, -130, -190, 90, 100, 70, 0, -20, -80]], [go, [12, 158, 150, 20, 40, 30, -10, -30, -80]], [0.6, [30, 60, 40, -30, 0, 34, -10, -20, -50]], [1, [14, 40, 60, -20, 20, 30, -6, -20, -40]]]), { up: 34 * Math.sin(Math.PI * part(s, 0.2, 0.66)) }];
    const palm = rig(...one(go)).near[2], hand: P = [palm[0], palm[1] - 5], to: P = [288, 126], at = (s: number): P => (s < 0.7 ? arc(hand, to, 4, part(s, go, 0.7)) : arc(to, [276, GROUND - 7], 4, part(s, 0.7, 1))); floor(c, k); goal(c, k, 86, 14 * Math.sin(Math.PI * part(t, 0.7, 0.96)));
    const p = body(c, k, ...one(t));
    if (t >= go) trail(c, t, go, at, 8, k.gold); ball(c, t < go ? [p.near[0], p.near[1] - 5] : at(t), 8, "leather", t * 14); burst(c, hand, t, go, k.gold, 26); burst(c, to, t, 0.7, k.teal, 32);
  },
  karate: bout(false), taekwondo: bout(true), boxing: box,
  yoga(c, t, k) {
    const k1 = ease(part(t, 0.08, 0.36)) * (1 - ease(part(t, 0.74, 0.98))), at: P = [160, 92]; c.globalAlpha = 0.16 + 0.12 * k1; dot(c, at, 62 + 10 * k1, k.gold); c.globalAlpha = 1; c.strokeStyle = k.gold; c.lineWidth = 1.6; for (let i = 0; i < 3; i++) { const u = (t + i / 3) % 1; c.globalAlpha = 0.5 * (1 - u) * k1; c.beginPath(); c.arc(...at, 66 + u * 40, 0, TAU); c.stroke(); } c.globalAlpha = 1;
    c.fillStyle = k.teal; c.beginPath(); c.roundRect(88, GROUND + 1, 144, 8, 4); c.fill();
    // standing, then the tree: one foot to the other knee, palms together overhead
    const pose = [0, 14, 6, -14, -6, 6, 2, -6, -2].map((v, n) => mix(v, [0, 158, 196, -158, -196, 62, -58, 0, 0][n]!, k1)) as Pose; body(c, k, 160, pose, { kit: k.pink });
  },
  torch(c, t, k) {
    lanes(c, k, 440, t); const p = run(t * TAU * 5); p[1] = 118; p[2] = 160; const h = body(c, k, 160, p, { ground: GROUND + 4 }).near, tip: P = [h[0] + 5, h[1] - 20]; line(c, [h, tip], 6, k.gold);
    for (let i = 0; i < 13; i++) { const s = (t * 4 + i / 13) % 1; c.globalAlpha = 1 - s; dot(c, [tip[0] - s * 44, tip[1] - 5 - s * 15 + Math.sin(i * 2 + t * 40) * 3], 9 * (1 - s) + 1, i % 3 ? "#ff8a1c" : "#fff0a8"); } c.globalAlpha = 1;
  },
};
/** The gate every scene plays in: a turning ring of petals with the night behind it. */
export function drawGate(c: C, k: Ink, turn: number, open: number) {
  const g = c.createRadialGradient(160, 104, 10, 160, 104, 150); g.addColorStop(0, k.violet); g.addColorStop(1, k.bg); c.save(); c.translate(160, 104); c.scale(open, open); c.translate(-160, -104); dot(c, [160, 104], 150, g); c.restore();
  c.save(); c.translate(160, 104); c.scale(open, open); c.strokeStyle = k.gold; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 150, 0, TAU); c.stroke(); c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 176, 0, TAU); c.stroke(); c.rotate(turn); c.fillStyle = k.gold;
  for (let i = 0; i < 32; i++) { c.rotate(TAU / 32); c.beginPath(); c.ellipse(0, -163, 4.4, 9, 0, 0, TAU); c.fill(); } c.restore();
}
