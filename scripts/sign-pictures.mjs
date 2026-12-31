// The VITOPIA title that lies across the foot of the opening picture: one curved word, every letter a deep paper cut with an artist standing in it.
//   node scripts/sign-pictures.mjs <the organisers' picture>
// Writes public/art/word1 (the letters) and public/art/cast1 (the seven artists, on the same sheet, so that both lie exactly over each other), .webp and .avif,
// each also at a phone's size (_m). Nothing in the faces is drawn or changed: only the outline, the crop and the shade at the foot are added.
import fs from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const W = 1400, H = 540, PW = 1042, PH = 331, K = 2, MAN = 1.52;
const OUTLINES = [
  "12,129 20,122 24,114 30,109 38,107 46,106 50,103 56,104 57,98 49,94 54,86 56,78 54,71 60,62 72,55 86,53 98,56 106,64 110,76 109,88 106,98 106,108 112,114 123,118 138,121 155,125 164,138 170,155 175,171 167,200 160,226 158,240 50,240 52,222 58,205 59,190 55,186 46,200 38,206 34,185 30,160 33,138 30,139 26,132 14,133",
  "205,130 222,122 223,113 217,108 215,98 218,94 216,84 218,70 226,63 240,59 256,61 266,70 267,80 264,88 266,104 267,114 272,120 271,126 279,128 279,150 277,172 275,200 273,240 193,240 196,214 197,200 200,178 203,150",
  "302,41 308,41 311,44 314,55 317,65 321,82 327,97 335,112 350,122 359,121 356,116 350,107 348,97 348,85 354,72 367,64 382,65 395,74 400,86 399,100 398,114 392,120 392,131 407,140 420,147 420,175 419,220 418,240 325,240 327,225 327,204 305,217 292,228 291,205 305,177 322,156 310,140 302,120 300,95 301,62",
  "448,127 465,117 487,109 490,106 485,97 486,91 494,87 495,80 492,72 497,62 512,58 527,58 542,66 550,80 550,95 545,107 544,115 550,125 582,134 592,147 606,172 607,200 605,232 604,240 469,240 469,227 455,227 446,214 445,203 452,196 446,185 445,170 450,168 457,175 461,186 466,194 471,188 471,128 462,128 450,131",
  "620,142 640,125 656,116 655,111 661,106 664,104 662,97 663,92 665,82 675,74 692,71 707,76 716,87 717,100 712,115 709,122 706,130 712,140 720,136 740,132 745,112 744,107 744,97 738,77 740,73 745,75 748,56 751,56 754,75 757,85 759,100 764,103 764,112 769,120 772,140 770,153 752,167 735,180 717,181 709,188 710,200 709,240 622,240 627,215 632,193 621,187 619,160",
  "785,142 812,131 816,122 815,110 812,100 812,95 817,92 820,80 826,74 837,71 850,74 859,82 862,100 869,120 879,142 887,148 886,175 882,212 879,240 776,240 778,232 770,230 765,212 766,197 775,172",
  "885,207 895,214 901,212 904,195 907,182 916,162 937,155 946,150 940,135 937,117 939,102 942,90 938,80 941,72 955,69 967,66 980,71 995,80 1003,92 1002,105 994,115 989,127 990,137 1010,147 1024,157 1030,180 1035,215 1036,240 890,240 889,225 884,217",
];
const BETWEEN = "477,126 492,121 497,129 505,132 482,150 477,160";   // the light between the microphone's stand and the singer

const bend = (x, y, rx, ry, from, to, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
// each letter in a box 300 high; man: the artist's middle in the picture, and where that comes in the letter; free: above this line of the picture, and in these pieces, they may reach over the letter
const WORD = [
  { w: 218, out: [[0, 0], [84, 0], [109, 104], [134, 0], [218, 0], [166, 300], [52, 300]], man: [104, 110], free: 118, more: "0,90 74,90 74,186 0,186" },
  { w: 134, out: [[0, 0], [134, 0], [134, 300], [0, 300]], man: [236, 66], free: 100 },
  { w: 208, out: [[0, 0], [208, 0], [208, 84], [168, 84], [168, 300], [40, 300], [40, 84], [0, 84]], man: [366, 106], free: 118, more: "280,20 350,20 350,232 280,232" },
  { w: 214, out: bend(107, 150, 107, 153, 0, 357), man: [530, 108], free: 122, more: "438,112 480,112 480,150 438,150" },
  { w: 200, out: [[0, 0], ...bend(98, 110, 102, 110, -90, 90), [126, 220], [126, 300], [0, 300]], man: [676, 82], free: 172, more: "716,60 790,60 790,232 716,232"},
  { w: 134, out: [[0, 0], [134, 0], [134, 300], [0, 300]], man: [824, 67], free: 112 },
  { w: 222, out: [[70, 0], [152, 0], [222, 300], [136, 300], [131, 276], [91, 276], [86, 300], [0, 300]], man: [962, 114], free: 132 },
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
let x = X0; const L = WORD.map((l, i) => { const left = x; x += l.w + (GAPS[i] ?? 0); const r = cutUp(l.out).map(([a, b]) => curve([a + left, b])), foot = curve([left + l.man[1], 300])[1]; return { ...l, left, r, d: d(r), foot, tx: left + l.man[1] - l.man[0] * MAN, ty: foot - 6 - 236 * MAN }; });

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
const big = await sharp(src).resize(PW * 3, PH * 3, { kernel: "lanczos3" }).sharpen({ sigma: 1.4, m1: .5, m2: 1.4 }).png().toBuffer();
const back = (l, p) => p.split(" ").map((q) => q.split(",").map(Number)).map(([a, b]) => [a * MAN + l.tx, b * MAN + l.ty].map((v) => v.toFixed(1)).join(",")).join(" ");
const people = L.map((l, i) => `<linearGradient id="h${i}" x1="0" x2="0" y1="${l.free * MAN + l.ty - 24}" y2="${l.free * MAN + l.ty}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="e${i}" x1="0" x2="0" y1=".55" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="p${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><path d="${d(l.r)}" fill="#fff"/><path d="${d(l.r)}" fill="none" stroke="#000" stroke-width="38" stroke-linejoin="round"/><rect x="${l.left - 60}" width="${l.w + 120}" y="0" height="${l.free * MAN + l.ty}" fill="url(#h${i})"/>${l.more ? `<polygon points="${back(l, l.more)}" fill="url(#e${i})"/>` : ""}</mask>
<linearGradient id="f${i}" x1="0" x2="0" y1="${l.foot - 150}" y2="${l.foot - 16}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1a0b45" stop-opacity="0"/><stop offset="1" stop-color="#1a0b45" stop-opacity=".9"/></linearGradient>
<mask id="m${i}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><g filter="url(#b)" mask="url(#p${i})"><g fill="#fff" transform="translate(${l.tx} ${l.ty}) scale(${MAN})"><path d="${smooth(OUTLINES[i])}"/>${i === 3 ? `<path d="${smooth(BETWEEN)}" fill="#000"/>` : ""}</g></g></mask>
<g mask="url(#m${i})"><image href="data:image/png;base64,${big.toString("base64")}" width="${PW}" height="${PH}" transform="translate(${l.tx} ${l.ty}) scale(${MAN})"/><rect x="${l.left - 60}" width="${l.w + 120}" y="${l.foot - 150}" height="150" fill="url(#f${i})"/></g>`).join("");
const svg = (inner) => `<style>html,body{margin:0;background:transparent}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${inner}</svg>`;
const b = await chromium.launch({ channel: process.platform === "win32" ? "msedge" : undefined }), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: K });
const draw = async (inner) => { await p.setContent(svg(inner)); await p.waitForTimeout(500); return p.screenshot({ omitBackground: true }); };
const word = await draw(`<defs>${defs}</defs>${block}${letters}`), cast = await draw(`<defs><filter id="b" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation=".8"/></filter></defs>${people}`); await b.close();
for (const [name, shot] of [["word1", word], ["cast1", cast]]) for (const [n, w] of [[name, 2400], [`${name}_m`, 1200]]) {
  await sharp(shot).resize(w).webp({ quality: 84, alphaQuality: 92 }).toFile(`public/art/${n}.webp`); await sharp(shot).resize(w).avif({ quality: 60 }).toFile(`public/art/${n}.avif`);
  console.log(n, fs.statSync(`public/art/${n}.webp`).size, fs.statSync(`public/art/${n}.avif`).size);
}
console.log("letters, in hundredths of the sheet:", L.map((l) => [l.left, l.left + l.w].map((v) => (v / W * 100).toFixed(2)).join("-")).join("  "));
if (process.argv[3]) await sharp({ create: { width: W * K, height: H * K, channels: 3, background: "#0b0c28" } }).composite([{ input: word }, { input: cast }]).png().toBuffer().then((t) => sharp(t).resize(1800).toFile(process.argv[3]));
