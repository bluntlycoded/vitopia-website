// The VITOPIA title that lies across the foot of the opening picture: one curved word, every letter a deep paper cut with an artist standing in it.
//   node scripts/sign-pictures.mjs <the organisers' picture>
// Writes public/art/word1 (the letters) and public/art/cast2 (the seven artists, on the same sheet, so that both lie exactly over each other), .webp and .avif,
// each also at a phone's size (_m). Nothing in the faces is drawn or changed: only the outline, the crop and the shade at the foot are added.
import fs from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const W = 1400, H = 540, PW = 1042, PH = 331, K = 2, MAN = 1.42;
const OUTLINES = [
  "12,129 20,122 24,114 30,109 38,107 46,106 50,103 56,104 57,98 49,94 54,86 56,78 54,71 60,62 72,55 86,53 98,56 106,64 110,76 109,88 106,98 106,108 112,114 123,118 138,121 155,125 164,138 170,155 175,171 167,200 160,226 158,240 50,240 52,222 58,205 59,190 55,186 46,200 38,206 34,185 30,160 33,138 30,139 26,132 14,133",
  "205,130 222,122 223,113 217,108 215,98 218,94 216,84 218,70 226,63 240,59 256,61 266,70 267,80 264,88 266,104 267,114 272,120 271,126 279,128 279,150 277,172 275,200 273,240 193,240 196,214 197,200 200,178 203,150",
  "302,41 308,41 311,44 314,55 317,65 321,82 327,97 335,112 350,122 359,121 356,116 350,107 348,97 348,85 354,72 367,64 382,65 395,74 400,86 399,100 398,114 392,120 392,131 407,140 420,147 420,175 419,220 418,240 328,240 330,225 330,197 317,203 304,214 292,226 291,205 305,177 322,156 310,140 302,120 300,95 301,62",
  "448,127 465,117 487,109 490,106 485,97 486,91 494,87 495,80 492,72 497,62 512,58 527,58 542,66 550,80 550,95 545,107 544,115 550,125 582,134 592,147 606,172 607,200 605,232 604,240 469,240 469,227 455,227 446,214 445,203 452,196 446,185 445,170 450,168 457,175 461,186 466,194 471,188 471,128 462,128 450,131",
  "620,142 640,125 656,116 655,111 661,106 664,104 662,97 663,92 665,82 675,74 692,71 707,76 716,87 717,100 712,115 709,122 706,130 712,140 720,136 740,132 745,112 744,107 744,97 738,77 740,73 745,75 748,56 751,56 754,75 757,85 759,100 764,103 764,112 768,120 771,140 768,151 750,164 734,177 716,178 708,186 710,200 709,240 622,240 627,215 632,193 621,187 619,160",
  "785,142 812,131 816,122 815,110 812,100 812,95 817,92 820,80 826,74 837,71 850,74 859,82 862,100 869,120 879,142 887,148 886,175 882,212 879,240 776,240 778,232 770,230 765,212 766,197 775,172",
  "885,207 895,214 901,212 904,195 907,182 916,162 937,155 946,150 940,135 937,117 939,102 942,90 938,80 941,72 955,69 967,66 980,71 995,80 1003,92 1002,105 994,115 989,127 990,137 1010,147 1024,157 1030,180 1035,215 1036,240 890,240 889,225 884,217",
];
// the light that shows through between an artist's own parts: past Darshan Raval's hand, and between the microphone's stand and Karthik
const HOLES = { 0: "50,117 55,114 59,118 60,126 52,129 45,133 39,141 36,138 41,131 47,124", 3: "477,126 492,121 497,129 505,132 482,150 477,160" };

const bend = (x, y, rx, ry, from, to, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
// each letter in a box 300 high; man: the artist's middle in the picture, and where that comes in the letter; up: so much higher; k: so much larger; behind: these pieces of the letter stand in front of them (the picture ends in the middle of Armaan Malik's hand, so the arm goes up behind the T; where it cuts a shoulder off straight, the letter's frame hides that)
const WORD = [
  { w: 218, out: [[0, 0], [84, 0], [109, 104], [134, 0], [218, 0], [166, 300], [52, 300]], man: [104, 110] },
  { w: 134, out: [[0, 0], [134, 0], [134, 300], [0, 300]], man: [236, 66], k: 1.5, behind: [[[122, -60], [240, -60], [240, 340], [122, 340]], [[-90, -60], [12, -60], [12, 340], [-90, 340]]] },
  { w: 208, out: [[0, 0], [208, 0], [208, 84], [168, 84], [168, 300], [40, 300], [40, 84], [0, 84]], man: [366, 103], up: 38, behind: [[[-40, -60], [64, -60], [64, 95], [-40, 95]], [[157, 60], [280, 60], [280, 340], [157, 340]]] },
  { w: 214, out: bend(107, 150, 107, 153, 0, 357), man: [530, 108] },
  { w: 200, out: [[0, 0], ...bend(98, 110, 102, 110, -90, 90), [126, 220], [126, 300], [0, 300]], man: [676, 82]},
  { w: 134, out: [[0, 0], [134, 0], [134, 300], [0, 300]], man: [824, 67] },
  { w: 222, out: [[70, 0], [152, 0], [222, 300], [136, 300], [131, 276], [91, 276], [86, 300], [0, 300]], man: [962, 114] },
];
const GAPS = [-14, 8, 4, 6, 2, -10], LONG = WORD.reduce((n, l) => n + l.w, 0) + GAPS.reduce((a, b) => a + b, 0), X0 = (W - LONG) / 2;
// the word's own curve: high at both ends and lower in the middle, like the roof of Central Block, and full at the foot
const curve = ([x, y]) => { const u = (x - W / 2) / (LONG / 2), k = 1 - u * u, top = 18 + 74 * k, foot = 428 + 30 * k; return [x, top + (foot - top) * y / 300]; };
const cutUp = (r) => r.flatMap((a, i) => { const b = r[(i + 1) % r.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)); return Array.from({ length: n }, (_, j) => [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); });
const d = (r) => "M" + r.map((p) => p.map((v) => v.toFixed(2)).join(" ")).join("L") + "Z";
const smooth = (s) => { const a = s.split(" ").map((p) => p.split(",").map(Number)), m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = a.length; let t = "M" + m(a[n - 1], a[0]); for (let i = 0; i < n; i++) t += "Q" + a[i] + " " + m(a[i], a[(i + 1) % n]); return t + "Z"; };
// a line that runs inside the outline, so far from it
function inside(r, far) {
  const n = r.length, line = r.map((a, i) => { const b = r[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; return { p: [a[0] + nx * far, a[1] + ny * far], v: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; });
  return line.map((b, i) => { const a = line[(i + n - 1) % n], c = a.v[0] * b.v[1] - a.v[1] * b.v[0]; if (Math.abs(c) < .05) return b.p; const t = ((b.p[0] - a.p[0]) * b.v[1] - (b.p[1] - a.p[1]) * b.v[0]) / c; return [a.p[0] + a.v[0] * t, a.p[1] + a.v[1] * t]; });
}
const beads = (r) => { const n = r.reduce((t, a, i) => { const b = r[(i + 1) % r.length]; return t + Math.hypot(b[0] - a[0], b[1] - a[1]); }, 0); return (n / Math.round(n / 12)).toFixed(4); };
let x = X0; const L = WORD.map((l, i) => { const left = x; x += l.w + (GAPS[i] ?? 0); const r = cutUp(l.out).map(([a, b]) => curve([a + left, b])), foot = curve([left + l.man[1], 300])[1]; return { ...l, left, r, d: d(r), foot, tx: left + l.man[1] - l.man[0] * (l.k ?? MAN), ty: foot - 6 - 236 * (l.k ?? MAN) - (l.up ?? 0) }; });

// the paper: from the rim inwards, [how far in it reaches, its colour above, its colour below]
const SHEETS = [[41, "#2b1468", "#1a0f4a"], [33, "#5a1c86", "#3d1670"], [25.5, "#a81f80", "#74197a"], [18.5, "#e8385f", "#b3246f"], [11.5, "#ff7a3d", "#e2475a"], [4.5, "#ffe2a4", "#ffb765"]];
const DEEP = 46, tint = (k) => { const a = [122, 28, 104], b = [16, 11, 44]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, k * 1.15))).join()})`; };
const block = Array.from({ length: DEEP }, (_, n) => { const k = (DEEP - n) / DEEP, s = 1 - k * .055; return `<g transform="translate(${W / 2 * (1 - s)} ${k * 62 + 40 * (1 - s)}) scale(${s})" fill="${tint(k)}">${L.map((l) => `<path d="${l.d}"/>`).join("")}</g>`; }).join("");
const letters = L.map((l, i) => `<clipPath id="c${i}"><path d="${l.d}"/></clipPath><g clip-path="url(#c${i})"><path d="${l.d}" fill="url(#well)"/><path d="${l.d}" fill="url(#rays)"/>
${SHEETS.map(([far], n) => `<path d="${l.d}" fill="none" stroke="url(#s${n})" stroke-width="${far * 2}" stroke-linejoin="round" filter="url(#lift)"/>`).join("")}
<path d="${d(inside(l.r, 15))}" fill="none" stroke="#fff0c9" stroke-width="3.3" stroke-linecap="round" stroke-dasharray="0 ${beads(inside(l.r, 15))}"/></g>`).join("");
const defs = `<linearGradient id="well" x1="0" x2="0" y1="0" y2="450" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3a1670"/><stop offset=".55" stop-color="#1c0f4c"/><stop offset="1" stop-color="#0b0a26"/></linearGradient>
<radialGradient id="rays" cx="${W / 2}" cy="230" r="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff5d7a" stop-opacity=".25"/><stop offset="1" stop-color="#ff5d7a" stop-opacity="0"/></radialGradient>
${SHEETS.map(([, a, b], n) => `<linearGradient id="s${n}" x1="0" x2="0" y1="20" y2="450" gradientUnits="userSpaceOnUse"><stop offset=".1" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join("")}
<filter id="lift" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse"><feDropShadow dx="1.5" dy="3.4" stdDeviation="2.6" flood-color="#0a0420" flood-opacity=".62"/></filter>`;
const src = process.argv[2]; if (!src) throw new Error("say which picture: node scripts/sign-pictures.mjs <file>");
// ---------- the artists, cut out whole: arms, elbows and hands stand in front of the letter, and only the foot melts into it.
// Along each outline the edge is worked out from the picture itself: how much of every pixel is the artist and how much the red light behind, and that light is taken out again.
const Z = 3, BW = PW * Z, BH = PH * Z;
const soft = await sharp(src).removeAlpha().resize(BW, BH, { kernel: "lanczos3" }).blur(.7).raw().toBuffer();
const rgb = await sharp(soft, { raw: { width: BW, height: BH, channels: 3 } }).clahe({ width: 260, height: 260, maxSlope: 1 }).sharpen({ sigma: 2.6, m1: .5, m2: 2.4, x1: 1.5, y2: 14, y3: 16 }).sharpen({ sigma: 1.1, m1: .3, m2: 1.2 }).modulate({ brightness: 1.05, saturation: 1.06 }).raw().toBuffer();
const flat = async (inner) => (await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${BW}" height="${BH}" viewBox="0 0 ${PW} ${PH}"><rect width="100%" height="100%"/>${inner}</svg>`)).removeAlpha().extractChannel(0).raw().toBuffer());
const shapes = []; for (const [i, o] of OUTLINES.entries()) shapes.push(await flat(`<path d="${smooth(o)}" fill="#fff"/>${HOLES[i] ? `<path d="${smooth(HOLES[i])}"/>` : ""}`));
const RAYS = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]), IN = 7, OUT = 5;
function reach(m, on) { const D = new Float32Array(BW * BH).fill(1e3); for (let i = 0; i < D.length; i++) if ((m[i] > 127) === on) D[i] = 0; const near = (i, j, c) => { if (D[j] + c < D[i]) D[i] = D[j] + c; };
  for (let y = 1; y < BH - 1; y++) for (let x = 1; x < BW - 1; x++) { const i = y * BW + x; near(i, i - 1, 1); near(i, i - BW, 1); near(i, i - BW - 1, 1.414); near(i, i - BW + 1, 1.414); }
  for (let y = BH - 2; y > 0; y--) for (let x = BW - 2; x > 0; x--) { const i = y * BW + x; near(i, i + 1, 1); near(i, i + BW, 1); near(i, i + BW + 1, 1.414); near(i, i + BW - 1, 1.414); } return D; }
async function cut(k) {
  const m = shapes[k], out = Buffer.alloc(BW * BH * 4), toOut = reach(m, false), toIn = reach(m, true), a = new Float32Array(BW * BH), col = Buffer.from(rgb);
  const others = new Uint8Array(BW * BH); shapes.forEach((s, n) => { if (n !== k) for (let i = 0; i < s.length; i++) if (s[i] > 127) others[i] = 1; });
  for (let y = 2; y < BH - 2; y++) for (let x = 2; x < BW - 2; x++) {
    const i = y * BW + x; if (toOut[i] > IN) { a[i] = 1; continue; } if (toIn[i] > OUT) continue;
    const F = [], B = []; for (const [dx, dy] of RAYS) { let f = false, b = false; for (let t = 1; t < 34 && !(f && b); t += 1.5) { const X = Math.round(x + dx * t), Y = Math.round(y + dy * t); if (X < 0 || Y < 0 || X >= BW || Y >= BH) break; const j = Y * BW + X; if (!f && toOut[j] > IN) { F.push([j * 3, t]); f = true; } if (!b && toIn[j] > OUT && !others[j]) { B.push([j * 3, t]); b = true; } } }
    const dist = toOut[i] > 0 ? toOut[i] : -toIn[i], prior = Math.max(0, Math.min(1, (dist + .5) / 4)); if (!F.length || !B.length) { a[i] = prior; continue; }
    let best = 1e9, A = prior, P = null; const c = [0, 1, 2].map((n) => soft[i * 3 + n]);
    for (const [f, tf] of F) for (const [b, tb] of B) { let up = 0, down = 1; for (let n = 0; n < 3; n++) { const d = soft[f + n] - soft[b + n]; up += (c[n] - soft[b + n]) * d; down += d * d; } const q = Math.max(0, Math.min(1, up / down)); let e = 0; for (let n = 0; n < 3; n++) e += (c[n] - q * soft[f + n] - (1 - q) * soft[b + n]) ** 2; e = Math.sqrt(e) + (tf + tb) * .5 + Math.abs(q - prior) * 26; if (e < best) { best = e; A = q; P = [f, b]; } }
    a[i] = Math.max(0, Math.min(1, (A * .5 + prior * .5 - .12) / .76));
    if (P && toOut[i] < IN) for (let n = 0; n < 3; n++) { const w = Math.min(1, (1 - a[i]) * 1.1 + (toOut[i] < 3 ? .35 : 0)); col[i * 3 + n] = Math.round(rgb[i * 3 + n] * (1 - w) + rgb[P[0] + n] * w); }
  }
  for (let i = 0; i < a.length; i++) { out[i * 4] = col[i * 3]; out[i * 4 + 1] = col[i * 3 + 1]; out[i * 4 + 2] = col[i * 3 + 2]; out[i * 4 + 3] = Math.round(a[i] * 255); }
  const alpha = await sharp(out, { raw: { width: BW, height: BH, channels: 4 } }).extractChannel(3).blur(.8).raw().toBuffer(); for (let i = 0; i < a.length; i++) out[i * 4 + 3] = alpha[i];
  return (await sharp(out, { raw: { width: BW, height: BH, channels: 4 } }).png().toBuffer()).toString("base64");
}
const people = (await Promise.all(L.map(async (l, i) => `<linearGradient id="h${i}" x1="0" x2="0" y1="${l.foot - 74 - (l.up ?? 0) * .7}" y2="${l.foot - 27 - (l.up ?? 0) * .7}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".72"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="m${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#h${i})"/>${(l.behind ?? []).map((r, n) => `<path filter="url(#${i === 2 && !n ? "melt" : "soft"})" d="${d(cutUp(r).map(([a, b]) => curve([a + l.left, b])))}" fill="#000"/>`).join("")}</mask>
<g mask="url(#m${i})"><image filter="url(#stand)" href="data:image/png;base64,${await cut(i)}" width="${PW}" height="${PH}" transform="translate(${l.tx} ${l.ty}) scale(${l.k ?? MAN})"/></g>`))).join("");
const svg = (inner) => `<style>html,body{margin:0;background:transparent}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${inner}</svg>`;
const b = await chromium.launch({ channel: process.platform === "win32" ? "msedge" : undefined }), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: K });
const draw = async (inner) => { await p.setContent(svg(inner)); await p.waitForTimeout(500); return p.screenshot({ omitBackground: true }); };
const word = await draw(`<defs>${defs}</defs>${block}${letters}`), cast = await draw(`<defs><filter id="melt" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="10"/></filter><filter id="soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="4"/></filter><filter id="stand" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="1.6" stdDeviation="2.6" flood-color="#0a0420" flood-opacity=".7"/></filter></defs>${people}`); await b.close();
for (const [name, shot] of [["word1", word], ["cast2", cast]]) for (const [n, w] of [[name, 2400], [`${name}_m`, 1200]]) {
  await sharp(shot).resize(w).webp({ quality: 84, alphaQuality: 92 }).toFile(`public/art/${n}.webp`); await sharp(shot).resize(w).avif({ quality: 60 }).toFile(`public/art/${n}.avif`);
  console.log(n, fs.statSync(`public/art/${n}.webp`).size, fs.statSync(`public/art/${n}.avif`).size);
}
console.log("letters, in hundredths of the sheet:", L.map((l) => [l.left, l.left + l.w].map((v) => (v / W * 100).toFixed(2)).join("-")).join("  "));
if (process.argv[3]) await sharp({ create: { width: W * K, height: H * K, channels: 3, background: "#0b0c28" } }).composite([{ input: word }, { input: cast }]).png().toBuffer().then((t) => sharp(t).resize(1800).toFile(process.argv[3]));
