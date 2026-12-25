import { body, burst, type C, dot, floor, GROUND, type Ink, keys, line, mix, type P, part, type Pose, type Scene, TAU } from "./sportScenes";
import type { Act } from "./sports";

/** The cultural events, drawn with the same figures as the sports. Every scene loops without a seam. */
const wave = (t: number, beats = 1, shift = 0) => Math.sin((t * beats + shift) * TAU);

function boards(c: C, k: Ink, t: number) {
  floor(c, k); c.fillStyle = "#ffffff12"; c.fillRect(-40, GROUND + 5, 400, 60);
  for (let i = 0; i < 12; i++) { c.globalAlpha = 0.45 + 0.5 * Math.max(0, wave(t, 2, i / 6)); dot(c, [6 + i * 28, GROUND + 14], 3, i % 2 ? k.gold : k.pink); } c.globalAlpha = 1;
}
function note(c: C, [x, y]: P, color: string, fade: number) { c.globalAlpha = Math.max(0, fade); c.save(); c.translate(x, y); c.rotate(-0.2); c.fillStyle = color; c.beginPath(); c.ellipse(0, 0, 5.5, 4, -0.3, 0, TAU); c.fill(); line(c, [[5, -1], [5, -19], [13, -15]], 2.4, color); c.restore(); c.globalAlpha = 1; }
/** Notes that rise from a point and fade. */
function notes(c: C, k: Ink, from: P, t: number, way = 1) { for (let i = 0; i < 4; i++) { const u = (t + i / 4) % 1; note(c, [from[0] + way * (10 + u * 44) + Math.sin(u * 9 + i) * 6, from[1] - u * 62], [k.gold, k.pink, k.teal][i % 3]!, Math.sin(u * Math.PI)); } }
function shape(c: C, pts: P[], fill: string | CanvasGradient, edge?: string, w = 2.4) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fillStyle = fill; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = w; c.lineJoin = "round"; c.stroke(); } }

const HOLD_A: Pose = [0, 96, 150, -96, -150, 64, -26, -64, 26], HOLD_B: Pose = [6, 150, 196, -84, -60, 74, -8, -52, 14], HOLD_C: Pose = [-6, 84, 60, -150, -196, 52, -14, -74, 8];
/** A classical dancer: knees out, a pleated fan between them, a gold belt and hair tied up. */
function classical(c: C, k: Ink, t: number, x: number, size = 1, kit = k.pink) {
  const p = body(c, k, x, keys(t, [[0, HOLD_A], [0.2, HOLD_B], [0.34, HOLD_B], [0.5, HOLD_A], [0.7, HOLD_C], [0.84, HOLD_C], [1, HOLD_A]]), { kit, size }), [hx, hy] = p.hip, r = 36 * size;
  c.beginPath(); c.moveTo(hx, hy - 4 * size); c.arc(hx, hy - 4 * size, r, Math.PI * 0.2, Math.PI * 0.8); c.closePath(); const g = c.createRadialGradient(hx, hy, 2, hx, hy, r); g.addColorStop(0, k.violet); g.addColorStop(1, kit); c.fillStyle = g; c.fill();
  c.lineWidth = 2.6 * size; c.strokeStyle = k.gold; c.beginPath(); c.arc(hx, hy - 4 * size, r, Math.PI * 0.2, Math.PI * 0.8); c.stroke();
  for (let i = 1; i < 6; i++) { const a = Math.PI * (0.2 + i * 0.1); line(c, [[hx + Math.cos(a) * 8 * size, hy - 4 * size + Math.sin(a) * 8 * size], [hx + Math.cos(a) * r, hy - 4 * size + Math.sin(a) * r]], 1.2 * size, k.gold); }
  line(c, [[hx - 9 * size, hy - 3 * size], [hx + 9 * size, hy - 3 * size]], 4.5 * size, k.gold); dot(c, [p.head[0] - 1 * size, p.head[1] - 11 * size], 5.5 * size, kit); dot(c, [p.head[0] - 1 * size, p.head[1] - 15 * size], 2.4 * size, k.gold); line(c, [[p.neck[0] - 5 * size, p.neck[1] + 1], [p.neck[0], p.neck[1] + 5 * size], [p.neck[0] + 5 * size, p.neck[1] + 1]], 2 * size, k.gold);
}
const STEP: [number, Pose][] = [[0, [-8, 104, 182, -100, -30, 44, -8, -34, -30]], [0.25, [10, 60, 0, -120, -176, 22, -20, -52, -8]], [0.5, [-14, 150, 176, -60, 20, 70, 30, -16, -30]], [0.75, [12, 96, 92, -96, -92, 40, -14, -46, -40]], [1, [-8, 104, 182, -100, -30, 44, -8, -34, -30]]];
function street(c: C, k: Ink, t: number, x: number, size = 1, kit = k.teal) {
  const p = body(c, k, x, keys(t, STEP), { kit, size, up: 7 * Math.abs(wave(t, 2)) }), [hx, hy] = p.head;
  c.fillStyle = kit; c.beginPath(); c.arc(hx, hy - 1 * size, 10.5 * size, Math.PI, TAU); c.fill(); line(c, [[hx + 3 * size, hy - 1.5 * size], [hx + 17 * size, hy - 1 * size]], 4 * size, k.gold);
}
const trio = (one: typeof classical, kits: (k: Ink) => [string, string, string]): Scene => (c, t, k) => { const [a, b, d] = kits(k); boards(c, k, t); one(c, k, t, 72, 0.84, a); one(c, k, t, 248, 0.84, d); one(c, k, t, 160, 1.08, b); };

/** Someone sitting cross-legged; the hands go where they are told. */
function seated(c: C, k: Ink, x: number, kit: string, left: P, right: P, nod = 0) {
  c.fillStyle = "#0005"; c.beginPath(); c.ellipse(x, GROUND + 3, 42, 5, 0, 0, TAU); c.fill(); line(c, [[x - 30, GROUND - 5], [x, GROUND - 12], [x + 30, GROUND - 5]], 13, k.violet); line(c, [[x - 24, GROUND - 3], [x + 24, GROUND - 3]], 8, k.ink);
  const g = c.createLinearGradient(x, 104, x, 160); g.addColorStop(0, kit); g.addColorStop(1, k.violet); line(c, [[x, 116], [x, 152]], 21, g); dot(c, [x + nod, 92], 11, k.ink); c.strokeStyle = kit; c.lineWidth = 3.4; c.beginPath(); c.arc(x + nod, 92, 10, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  line(c, [[x - 8, 114], [mix(x - 8, left[0], 0.5) - 8, mix(114, left[1], 0.5) + 6], left], 7.5, k.ink); line(c, [[x + 8, 114], [mix(x + 8, right[0], 0.5) + 6, mix(114, right[1], 0.5) + 6], right], 7.5, k.ink);
}
function drum(c: C, k: Ink, x: number, w: number, h: number, color: string) { const y = GROUND - h; shape(c, [[x - w, y], [x + w, y], [x + w * 0.78, GROUND + 2], [x - w * 0.78, GROUND + 2]], color); for (let i = -2; i < 3; i++) line(c, [[x + i * w * 0.42, y + 3], [x + i * w * 0.34, GROUND]], 1.3, k.gold); c.fillStyle = "#fff4dc"; c.beginPath(); c.ellipse(x, y, w, w * 0.32, 0, 0, TAU); c.fill(); c.strokeStyle = k.gold; c.lineWidth = 2.4; c.stroke(); c.fillStyle = "#2a1740"; c.beginPath(); c.ellipse(x, y, w * 0.4, w * 0.13, 0, 0, TAU); c.fill(); }
const PLAY: Pose = [4, 24, 88, 58, 92, 22, 0, -24, -26];
function guitar(c: C, k: Ink, t: number, x: number, face: 1 | -1, size: number, kit: string, color: string) {
  const p = body(c, k, x, [PLAY[0] + 5 * wave(t, 2), ...PLAY.slice(1)] as Pose, { face, kit, size }), at = (dx: number, dy: number): P => [p.hip[0] + face * dx * size, p.hip[1] + dy * size], hand = at(9, -14 + 5 * wave(t, 4));
  line(c, [at(8, -13), at(54, -38)], 5 * size, "#c98f48"); line(c, [at(52, -37), at(62, -42)], 8 * size, k.gold); const a = at(2, -10), b = at(14, -17); dot(c, a, 14 * size, color); dot(c, b, 10.5 * size, color); dot(c, at(8, -13), 4 * size, "#1a1233"); line(c, [at(-4, -7), at(56, -39)], 1, "#fff");
  line(c, [[p.neck[0], p.neck[1] + 3 * size], at(-9, -20), hand], 7 * size, k.ink); dot(c, at(38, -30), 4.5 * size, k.ink);
}
function mic(c: C, k: Ink, x: number, top: number, face = 1) { line(c, [[x, top + 6], [x, GROUND + 3]], 3, "#cfd3ea"); line(c, [[x - 12, GROUND + 3], [x + 12, GROUND + 3]], 4, "#cfd3ea"); line(c, [[x, top + 6], [x - face * 9, top]], 5, k.violet); dot(c, [x - face * 11, top - 2], 5.5, k.gold); }
/** A coat, a gown or a kurta: from the shoulders to the hem, swinging as its wearer walks. */
function garment(c: C, neck: P, hip: P, hem: number, half: number, swing: number, color: string, k: Ink, size: number) {
  const y = hip[1] + hem * size, g = c.createLinearGradient(0, neck[1], 0, y); g.addColorStop(0, color); g.addColorStop(1, k.violet);
  c.beginPath(); c.moveTo(neck[0] - 8 * size, neck[1]); c.lineTo(neck[0] + 8 * size, neck[1]); c.lineTo(hip[0] + 8 * size, hip[1] - 4 * size); c.lineTo(hip[0] + half * size + swing, y); c.quadraticCurveTo(hip[0] + swing, y + 5 * size, hip[0] - half * size + swing, y); c.lineTo(hip[0] - 8 * size, hip[1] - 4 * size); c.closePath(); c.fillStyle = g; c.fill();
  c.strokeStyle = k.gold; c.lineWidth = 3 * size; c.beginPath(); c.moveTo(hip[0] - half * size + swing, y); c.quadraticCurveTo(hip[0] + swing, y + 5 * size, hip[0] + half * size + swing, y); c.stroke();
}
/** Two on the ramp: traditional in front on the left, western on the right. */
const ramp = (girls: boolean): Scene => (c, t, k) => {
  shape(c, [[96, 128], [224, 128], [330, 214], [-10, 214]], "#ffffff14"); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const u = (i + ((t * 2) % 1)) / 6; dot(c, [160 + s * mix(64, 168, u), mix(128, 212, u)], mix(1.6, 4, u), i % 2 ? k.gold : k.pink); }
  [[106, k.pink], [216, k.teal]].forEach(([x, kit], i) => {
    const face = i ? -1 : 1, ph = t * TAU + i * 1.6, s = Math.sin(ph), walk: Pose = i ? [-3, 40, 108, -24 * s - 8, -14 * s, 24 * s + 4, 14 * s - 8, -24 * s + 2, -14 * s - 10] : [-2, 22 * s, 22 * s + 18, 46, 120, 24 * s + 4, 14 * s - 8, -24 * s + 2, -14 * s - 10], size = 1.22, p = body(c, k, x as number, walk, { kit: kit as string, size, face, ground: GROUND + 14 }), swing = 5 * Math.cos(ph);
    if (girls) garment(c, p.neck, p.hip, i ? 24 : 40, i ? 17 : 30, swing, kit as string, k, size); else if (!i) garment(c, p.neck, p.hip, 26, 14, swing * 0.7, kit as string, k, size); else { line(c, [[p.neck[0] - 6, p.neck[1] + 2], [p.neck[0] - face * 2, p.neck[1] + 20], [p.neck[0] + 6, p.neck[1] + 2]], 3, "#fff"); line(c, [[p.neck[0] - 1, p.neck[1] + 5], [p.neck[0] - 1, p.neck[1] + 19]], 3.4, k.gold); }
    if (girls) { line(c, [[p.head[0] - face * 8, p.head[1] - 6], [p.head[0] - face * 14, p.head[1] + 8], [p.head[0] - face * 11 - swing * 0.6, p.head[1] + 24]], 7, "#3a1f6e"); dot(c, [p.head[0] - face * 9, p.head[1] - 6], 3, k.gold); }
    if (!i) line(c, [[p.neck[0] - 7, p.neck[1] + 2], [p.neck[0] + 5, p.neck[1] + 28], [p.neck[0] + 11 + swing, p.neck[1] + (girls ? 56 : 50)]], 5, k.gold);
  });
  burst(c, [34, 72], t, 0.16, "#fff", 26); burst(c, [288, 62], t, 0.5, "#fff", 30); burst(c, [44, 108], t, 0.78, k.gold, 22);
};

export const ACTS: Record<Act, Scene> = {
  classicaldance(c, t, k) { boards(c, k, t); c.globalAlpha = 0.5; notes(c, k, [206, 128], t); notes(c, k, [114, 128], t + 0.12, -1); c.globalAlpha = 1; classical(c, k, t, 160, 1.42); },
  westerndance(c, t, k) { boards(c, k, t); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const h = 14 + 30 * Math.abs(wave(t, 2, i / 7)); line(c, [[160 + s * (72 + i * 14), GROUND - 2], [160 + s * (72 + i * 14), GROUND - 2 - h]], 7, i % 2 ? k.violet : k.pink); } street(c, k, t, 160, 1.42); },
  classicalgroup: trio(classical, (k) => [k.teal, k.pink, k.teal]),
  westerngroup: trio(street, (k) => [k.pink, k.teal, k.pink]),
  classicalmusic(c, t, k) {
    boards(c, k, t); const beat = Math.abs(wave(t, 2)), beat2 = Math.abs(wave(t, 2, 0.25)); notes(c, k, [182, 76], t);
    line(c, [[78, 152], [112, 40]], 6, "#c98f48"); line(c, [[112, 40], [116, 28]], 9, k.gold); dot(c, [76, 152], 19, "#b5672a"); dot(c, [76, 152], 13, "#d98e46"); for (const o of [-1.6, 1.6]) { c.globalAlpha = 0.9; c.strokeStyle = "#fff"; c.lineWidth = 0.9; c.beginPath(); c.moveTo(78 + o, 152); c.quadraticCurveTo(96 + o + 3 * wave(t, 8), 96, 112 + o, 42); c.stroke(); } c.globalAlpha = 1;
    seated(c, k, 124, k.pink, [94, 112], [150, 116 - 10 * beat], 2 * wave(t)); drum(c, k, 196, 19, 30, k.violet); drum(c, k, 240, 24, 25, k.pink); burst(c, [196, 136], t % 0.5, 0.02, k.gold, 22);
    seated(c, k, 276, k.teal, [208, 134 - 12 * beat], [244, 140 - 12 * beat2], -2 * wave(t));
  },
  westernmusic(c, t, k) { boards(c, k, t); for (const x of [52, 268]) { c.fillStyle = "#1b1550"; c.beginPath(); c.roundRect(x - 24, 104, 48, 66, 5); c.fill(); c.strokeStyle = k.violet; c.lineWidth = 2.5; c.stroke(); for (const y of [123, 150]) { dot(c, [x, y], 10 + 1.6 * wave(t, 4), k.violet); dot(c, [x, y], 5, k.pink); } } notes(c, k, [200, 96], t); guitar(c, k, t, 150, 1, 1.4, k.teal, k.pink); },
  band(c, t, k) {
    boards(c, k, t);
    const beat = wave(t, 2), rDown = Math.max(0, beat), lDown = Math.max(0, -beat);
    const x = 160, shY = 92, hipY = 122, shW = 11, hipW = 8.5, headY = shY - 13;
    // front-facing drummer behind the kit: symmetric shoulders, torso and head facing the camera
    const g = c.createLinearGradient(x, shY, x, hipY); g.addColorStop(0, k.gold); g.addColorStop(1, k.violet);
    c.fillStyle = g; c.beginPath(); c.moveTo(x - shW, shY); c.lineTo(x + shW, shY); c.lineTo(x + hipW, hipY + 12); c.lineTo(x - hipW, hipY + 12); c.closePath(); c.fill();
    line(c, [[x - shW, shY + 2], [x + shW, shY + 2]], 5.5, k.gold);
    dot(c, [x, headY], 9.2, k.ink);
    c.strokeStyle = k.gold; c.lineWidth = 2.8; c.beginPath(); c.arc(x, headY, 8.2, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
    // symmetric arms → hands → drumsticks aimed down onto left/right toms
    for (const [s, down] of [[-1, lDown], [1, rDown]] as const) {
      const elb: P = [x + s * (18 + 2 * (1 - down)), 104 - 4 * (1 - down)];
      const hand: P = [x + s * mix(21, 18, down), mix(106, 118, down)];
      const tip: P = [x + s * mix(34, 24, down), mix(104, 132, down)];
      line(c, [[x + s * shW, shY + 3], elb, hand], 6.2, k.ink);
      line(c, [hand, tip], 2.8, "#f2cf8a"); dot(c, tip, 2.4, "#fff4dc"); dot(c, hand, 3.2, k.ink);
    }
    line(c, [[110, 108], [116, GROUND]], 2, "#cfd3ea"); line(c, [[210, 108], [204, GROUND]], 2, "#cfd3ea");
    for (const [cx, w] of [[110, -lDown], [210, rDown]] as const) { c.save(); c.translate(cx, 106); c.rotate(0.12 * w); c.fillStyle = k.gold; c.beginPath(); c.ellipse(0, 0, 18, 3.8, 0, 0, TAU); c.fill(); c.restore(); }
    for (const [tx, ty, w] of [[136, 132, 15], [184, 132, 15]] as const) { c.fillStyle = k.pink; c.fillRect(tx - w, ty, w * 2, 14); c.fillStyle = "#fff4dc"; c.beginPath(); c.ellipse(tx, ty, w, 4.5, 0, 0, TAU); c.fill(); }
    burst(c, [136, 131], t % 0.5, 0.36, k.gold, 18); burst(c, [184, 131], t % 0.5, 0.12, k.gold, 18);
    dot(c, [160, 148], 24, k.gold); dot(c, [160, 148], 21, "#fff4dc"); dot(c, [160, 148], 8 + 2 * Math.max(lDown, rDown), k.pink);
    guitar(c, k, t, 56, 1, 1.0, k.pink, k.teal); const s = body(c, k, 254, keys(t, [[0, [-4, 60, 130, -40, -90, 20, 0, -20, -20]], [0.5, [-12, 66, 130, -100, -150, 26, 0, -24, -24]], [1, [-4, 60, 130, -40, -90, 20, 0, -20, -20]]]), { kit: k.teal, size: 1.08, face: -1 }); mic(c, k, s.head[0] - 28, s.head[1] + 4, -1);
  },
  acappella(c, t, k) {
    boards(c, k, t); ([[84, 1, k.teal, 0], [236, -1, k.pink, 0.33], [160, 1, k.gold, 0.66]] as const).forEach(([x, face, kit, s], i) => {
      const size = i === 2 ? 1.3 : 1.1, p = body(c, k, x, [4 * wave(t, 1, s), 74, 150, i === 2 ? -110 + 14 * wave(t) : 20, i === 2 ? -140 : 50, 16, 0, -16, -14], { face, kit, size }), m: P = [p.head[0] + face * 13 * size, p.head[1] + 3];
      line(c, [p.near, m], 4, k.violet); dot(c, m, 5, "#fff"); c.strokeStyle = kit; c.lineWidth = 2.4; for (let r = 0; r < 3; r++) { const u = (t * 2 + r / 3 + s) % 1; c.globalAlpha = 1 - u; const a = face > 0 ? 0 : Math.PI; c.beginPath(); c.arc(m[0], m[1], 8 + u * 30, a - 0.7, a + 0.5); c.stroke(); } c.globalAlpha = 1;
    });
  },
  glamboys: ramp(false), glamgirls: ramp(true),
  designers(c, t, k) {
    boards(c, k, t); const sway = 3 * wave(t); line(c, [[160, 128], [160, GROUND + 3]], 5, k.gold); line(c, [[138, GROUND + 3], [182, GROUND + 3]], 5, k.gold); dot(c, [160, 36], 5, k.gold); line(c, [[160, 36], [160, 48]], 6, "#f2cf8a");
    const g = c.createLinearGradient(0, 46, 0, 158); g.addColorStop(0, k.pink); g.addColorStop(1, k.violet); c.fillStyle = g; c.beginPath(); c.moveTo(146, 48); c.quadraticCurveTo(160, 56, 174, 48); c.quadraticCurveTo(190, 62, 181, 78); c.quadraticCurveTo(170, 92, 176, 100); c.quadraticCurveTo(196, 126, 210 + sway, 154); c.quadraticCurveTo(160 + sway, 166, 110 + sway, 154); c.quadraticCurveTo(126, 126, 144, 100); c.quadraticCurveTo(150, 92, 139, 78); c.quadraticCurveTo(130, 62, 146, 48); c.fill();
    c.strokeStyle = k.gold; c.lineWidth = 3.4; c.beginPath(); c.moveTo(210 + sway, 154); c.quadraticCurveTo(160 + sway, 166, 110 + sway, 154); c.stroke(); line(c, [[144, 100], [176, 100]], 5, k.gold); c.setLineDash([5, 6]); c.strokeStyle = "#fff"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(160, 58); c.lineTo(160 + sway * 0.6, 158); c.stroke(); c.setLineDash([]);
    const cut = 0.34 * Math.abs(wave(t, 2)); for (const s of [-1, 1]) { c.save(); c.translate(78, 104); c.rotate(0.5 + s * cut); line(c, [[-20, 0], [34, 0]], 5, s > 0 ? "#dfe3f5" : "#aab0d6"); c.strokeStyle = k.teal; c.lineWidth = 4; c.beginPath(); c.arc(-27, s * 6, 8, 0, TAU); c.stroke(); c.restore(); } dot(c, [78, 104], 3, "#1a1233");
    c.strokeStyle = k.gold; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(236, 60); c.bezierCurveTo(270, 76, 232, 104 + sway, 262, 122); c.stroke(); for (let i = 0; i < 5; i++) dot(c, [243 + (i % 2) * 9 + (i > 2 ? 3 : 0), 68 + i * 12], 1.3, "#1a1233");
  },
  standup(c, t, k) {
    boards(c, k, t); const p = body(c, k, 132, keys(t, [[0, [2, 76, 150, -30, -10, 16, 0, -18, -16]], [0.3, [-8, 76, 150, -92, -150, 18, 0, -20, -20]], [0.55, [10, 80, 150, 60, 20, 24, 0, -22, -24]], [1, [2, 76, 150, -30, -10, 16, 0, -18, -16]]]), { kit: k.pink, size: 1.42 }); mic(c, k, p.head[0] + 36, p.head[1] + 6);
    c.textAlign = "center"; c.textBaseline = "middle"; ([[236, 66, 24, 0.3, k.gold], [278, 98, 18, 0.42, k.teal], [48, 74, 20, 0.5, k.gold]] as const).forEach(([x, y, z, at, color]) => { const u = part(t, at, at + 0.12), out = 1 - part(t, 0.86, 1); c.save(); c.translate(x, y - 6 * u); c.rotate(x < 160 ? -0.2 : 0.16); c.scale(0.6 + 0.4 * u, 0.6 + 0.4 * u); c.globalAlpha = u * out; c.fillStyle = color; c.font = `700 ${z}px sans-serif`; c.fillText("HA!", 0, 0); c.restore(); });
  },
  nukkad(c, t, k) {
    floor(c, k); const beat = Math.abs(wave(t, 2)), l = body(c, k, 62, [8, 120 + 30 * beat, 176, -30, 20, 34, 0, -30, -30], { kit: k.teal, size: 1.16 }); line(c, [[l.near[0], l.near[1] + 8], [l.near[0] + 2, l.near[1] - 26]], 3.4, "#c98f48"); shape(c, [[l.near[0] + 2, l.near[1] - 28], [l.near[0] + 34, l.near[1] - 20 + 4 * wave(t, 2)], [l.near[0] + 2, l.near[1] - 8]], k.gold);
    const m = body(c, k, 142, [-4, 34, 96, 30, 100 + 20 * beat, 30, 0, -30, -24], { kit: k.gold, size: 1.3 }), d: P = [m.near[0] + 6, m.near[1] - 2]; dot(c, d, 19, "#c4500f"); dot(c, d, 15.5, "#fff4dc"); burst(c, d, t % 0.5, 0.1, k.gold, 30);
    const r = body(c, k, 272, [6, 74, 140, -40 - 40 * beat, -90, 30, 0, -26, -26], { kit: k.pink, size: 1.16, face: -1 }), h: P = [r.head[0] - 14, r.head[1] + 2]; shape(c, [[h[0], h[1] - 3], [h[0] - 24, h[1] - 14], [h[0] - 24, h[1] + 13], [h[0], h[1] + 4]], k.teal, "#fff", 1.6);
    for (let i = 0; i < 9; i++) { const x = 8 + i * 38, up = 2.5 * wave(t, 2, i / 3); dot(c, [x, 198 - up], 10, "#0c0a2e"); c.fillStyle = "#0c0a2e"; c.beginPath(); c.ellipse(x, 220 - up, 18, 15, 0, Math.PI, TAU); c.fill(); }
  },
  stage(c, t, k) {
    boards(c, k, t); const at: [number, number, string][] = [[60, 0, k.pink], [104, 0.4, k.teal], [222, 0.2, k.gold], [268, 0.6, k.pink], [36, 0.7, k.gold], [290, 0.1, k.teal]]; for (const [x, s, color] of at) { const u = (t + s) % 1; c.save(); c.globalAlpha = Math.sin(u * Math.PI); c.translate(x + 8 * Math.sin(u * 7), 24 + u * 130); c.rotate(u * 9); c.fillStyle = color; c.fillRect(-4, -7, 8, 14); c.restore(); }
    const lean = 0.06 * wave(t); c.save(); c.translate(160, GROUND); c.rotate(lean); line(c, [[0, 0], [0, -74]], 5, "#cfd3ea"); line(c, [[-22, 2], [22, 2]], 6, "#cfd3ea"); line(c, [[0, -74], [0, -96]], 13, k.violet); dot(c, [0, -114], 19, k.gold); c.strokeStyle = "#7a4e14"; c.lineWidth = 1.4; for (let i = -2; i < 3; i++) { c.beginPath(); c.ellipse(0, -114, Math.abs(i) * 8 + 1, 18, 0, 0, TAU); c.stroke(); line(c, [[-17, -114 + i * 6], [17, -114 + i * 6]], 1.2, "#7a4e14"); } line(c, [[-14, -98], [14, -98]], 5, k.pink); c.restore();
  },
};
