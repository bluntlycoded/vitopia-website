// The titles over the Sports, Culturals and Pro shows pages (src/components/openings), made like the VITOPIA title of the home page (sign-pictures.mjs):
// one curved word of deep paper-cut letters with bulbs in the rim, and in every letter a photograph of that page, only cropped and shaded at the foot.
//   node scripts/title-pictures.mjs [sheet.png]      writes public/art/title-<page>2.webp and .avif, and the smaller ones for phones with _m
import fs from "node:fs";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const H = 540, K = 2, DEEP = 46;
const bend = (x, y, rx, ry, from, to, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
const cubic = (a, b, c, e, n = 18) => Array.from({ length: n }, (_, i) => { const t = (i + 1) / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * e[k]); });
// "M x y  C ...  L x y" as points
const path = (s) => { const v = s.match(/[MCL]|-?[\d.]+/g), out = []; let i = 0, c = ""; while (i < v.length) { if (/[MCL]/.test(v[i])) c = v[i++]; const q = () => [Number(v[i++]), Number(v[i++])]; if (c === "C") out.push(...cubic(out.at(-1), q(), q(), q())); else out.push(q()); } return out; };
// each letter in a box 300 high
const ABC = {
  S: [194, path("M95 -3 C152 -3 188 24 190 80 L122 92 C166 108 194 150 194 206 C194 268 152 303 96 303 C38 303 4 274 2 220 L72 206 C28 190 0 146 0 92 C0 30 40 -3 95 -3")],
  P: [200, [[0, 0], ...bend(98, 110, 102, 110, -90, 90), [126, 220], [126, 300], [0, 300]]],
  O: [214, bend(107, 150, 107, 153, 0, 357, 60)],
  R: [210, [[0, 0], ...bend(98, 96, 104, 96, -90, 50), [210, 300], [128, 300], [110, 238], [88, 238], [88, 300], [0, 300]]],
  T: [208, [[0, 0], [208, 0], [208, 84], [168, 84], [168, 300], [40, 300], [40, 84], [0, 84]]],
  C: [204, path("M108 -3 C164 -3 198 26 204 88 L142 104 C128 132 128 168 142 196 L204 212 C198 274 164 303 108 303 C36 303 0 240 0 150 C0 60 36 -3 108 -3")],
  U: [204, [[0, 0], [84, 0], [90, 92], [114, 92], [120, 0], [204, 0], ...bend(102, 190, 102, 113, 0, 180)]],
  L: [158, [[0, 0], [100, 0], [100, 204], [158, 204], [158, 300], [0, 300]]],
  A: [222, [[70, 0], [152, 0], [222, 300], [136, 300], [131, 276], [91, 276], [86, 300], [0, 300]]],
  H: [210, [[0, 0], [82, 0], [82, 78], [128, 78], [128, 0], [210, 0], [210, 300], [128, 300], [128, 226], [82, 226], [82, 300], [0, 300]]],
  W: [286, [[0, 0], [82, 0], [102, 120], [114, 36], [172, 36], [184, 120], [204, 0], [286, 0], [242, 300], [162, 300], [143, 214], [124, 300], [44, 300]]],
};
// a photograph: [file, its middle point across and down, where that comes in the letter, how large against the letter]
const s26 = (f, ...r) => [`site26/${f}`, ...r], p26 = (f, ...r) => [`past26/${f}`, ...r];
const SPORTS = [["S", s26("volleyball-men", .44, .4, .5, .4, 1.15)], ["P", s26("shot-put-women", .42, .5, .48, .36, 1.1)], ["O", s26("badminton-singles-men", .53, .28, .5, .33, 1.15)], ["R", s26("running-women", .48, .25, .45, .3, 1.25)], ["T", s26("volleyball-women", .42, .47, .5, .42, 1.3)], ["S", s26("long-jump-women", .47, .3, .5, .3, 1.2)]];
const CULTURALS = [["C", s26("classical-dance", .42, .25, .4, .28, 1.1)], ["U", s26("classical-group", .53, .39, .5, .52, 1.35)], ["L", s26("western-rhythm", .5, .25, .34, .3, 1.2)], ["T", s26("v-glam-girls-traditional", .48, .21, .5, .24, 1.2)], ["U", s26("bands-classic", .78, .44, .55, .52, 1.4)], ["R", s26("western-dance", .5, .33, .45, .32, 1.1)], ["A", s26("western-group", .48, .12, .5, .16, 1)], ["L", s26("v-glam-boys-traditional", .47, .2, .34, .22, 1.15)], ["S", s26("classical-rhythm", .43, .2, .5, .25, 1.2)]];
const PRO = [["P", p26("2833", .48, .44, .46, .36, 1.9)], ["R", p26("7043", .49, .4, .42, .33, 1.6)], ["O", p26("1434", .47, .6, .5, .46, 1.5)]];
const SHOWS = [["S", p26("4144", .45, .32, .5, .33, 1.6)], ["H", p26("9241", .47, .39, .5, .48, 1.6)], ["O", p26("0783", .51, .42, .5, .5, 1.2)], ["W", p26("7456", .5, .5, .5, .5, 1)], ["S", p26("9509", .24, .3, .5, .3, 1.5)]];
const NEAR = { "TA": -26, "RA": -22, "AL": -8, "LT": -34, "PO": -4, "RT": -6 };

const cutUp = (r) => r.flatMap((a, i) => { const b = r[(i + 1) % r.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)); return Array.from({ length: n }, (_, j) => [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); });
const d = (r) => "M" + r.map((p) => p.map((v) => v.toFixed(2)).join(" ")).join("L") + "Z";
// from the rim inwards, [how far in it reaches, its colour above, its colour below]: the papers of the VITOPIA title, kept narrow so that the photographs have room
const SHEETS = [[23, "#4a1a80", "#33145f"], [19, "#a81f80", "#74197a"], [15, "#e8385f", "#b3246f"], [10, "#ff7a3d", "#e2475a"], [4.2, "#ffe2a4", "#ffb765"]], BULBS = 12.4;
const tint = (k) => { const a = [122, 28, 104], b = [16, 11, 44]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.min(1, k * 1.15))).join()})`; };
const photo = async (f) => { const i = sharp(`public/art/${f}.webp`), m = await i.metadata(); return { ratio: m.width / m.height, data: "data:image/png;base64," + (await i.png().toBuffer()).toString("base64") }; };

// one curved word; `id` keeps its names apart from another word's on the same sheet
async function word(letters, id, W, dy) {
  const gap = (i) => letters[i + 1] ? (letters[i + 1][0] === " " || letters[i][0] === " " ? 0 : NEAR[letters[i][0] + letters[i + 1][0]] ?? 5) : 0;
  const wide = (l) => l[0] === " " ? 62 : ABC[l[0]][0], LONG = letters.reduce((n, l, i) => n + wide(l) + gap(i), 0);
  const curve = ([x, y]) => { const u = (x - W / 2) / (LONG / 2), k = 1 - u * u, top = 18 + 64 * k, foot = 428 + 26 * k; return [x, top + (foot - top) * y / 300]; };
  let x = (W - LONG) / 2; const L = letters.map((l, i) => { const left = x, w = wide(l); x += w + gap(i); return l[0] === " " ? null : { left, w, pic: l[1], d: d(cutUp(ABC[l[0]][1]).map(([a, b]) => curve([a + left, b]))), top: Math.min(curve([left, 0])[1], curve([left + w, 0])[1]) - 6, foot: Math.max(curve([left, 300])[1], curve([left + w, 300])[1]) + 6 }; }).filter(Boolean);
  const block = Array.from({ length: DEEP }, (_, n) => { const k = (DEEP - n) / DEEP, s = 1 - k * .045; return `<g transform="translate(${W / 2 * (1 - s)} ${k * 60 + 34 * (1 - s)}) scale(${s})" fill="${tint(k)}">${L.map((l) => `<path d="${l.d}"/>`).join("")}</g>`; }).join("");
  const faces = await Promise.all(L.map(async (l, i) => {
    const [f, fx, fy, lx, ly, z] = l.pic, p = await photo(f), high = l.foot - l.top, h = Math.max(high * z, l.w / p.ratio), w = h * p.ratio, hold = (v, from, room) => Math.max(from + room, Math.min(from, v));
    const px = hold(l.left + l.w * lx - w * fx, l.left, l.w - w), py = hold(l.top + high * ly - h * fy, l.top, high - h), n = `${id}${i}`;
    return `<clipPath id="c${n}"><path d="${l.d}"/></clipPath><linearGradient id="f${n}" x1="0" x2="0" y1="${l.foot - 170}" y2="${l.foot - 10}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1a0b45" stop-opacity="0"/><stop offset="1" stop-color="#1a0b45" stop-opacity=".82"/></linearGradient>
<g clip-path="url(#c${n})"><image href="${p.data}" x="${px}" y="${py}" width="${w}" height="${h}" preserveAspectRatio="none"/><rect x="${l.left}" y="${l.top}" width="${l.w}" height="${high}" fill="url(#f${n})"/>
${SHEETS.map(([far], k) => `<path d="${l.d}" fill="none" stroke="url(#s${k})" stroke-width="${far * 2}" stroke-linejoin="round" filter="url(#lift)"/>`).join("")}</g><path class="rim" data-d="${l.d}"/>`; }));
  return `<g transform="translate(0 ${dy})">${block}${faces.join("")}</g>`;
}
const long = (letters) => letters.reduce((n, l) => n + (l[0] === " " ? 62 : ABC[l[0]][0]) + 3, 0);
const b = await chromium.launch({ channel: process.platform === "win32" ? "msedge" : undefined }), shown = [];
async function sheet(rows, sizes) {
  const W = Math.round(Math.max(...rows.map(long)) + 60), high = H + (rows.length - 1) * 440, defs = `${SHEETS.map(([, a, c], n) => `<linearGradient id="s${n}" x1="0" x2="0" y1="20" y2="450" gradientUnits="userSpaceOnUse"><stop offset=".1" stop-color="${a}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join("")}<filter id="lift" x="0" y="0" width="${W}" height="${high}" filterUnits="userSpaceOnUse"><feDropShadow dx="1.5" dy="3.2" stdDeviation="2.4" flood-color="#0a0420" flood-opacity=".62"/></filter>`;
  const words = []; for (const [i, r] of rows.entries()) words.push(await word(r, "abc"[i], W, i * 440));
  const p = await b.newPage({ viewport: { width: W, height: high }, deviceScaleFactor: K });
  await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${high}" viewBox="0 0 ${W} ${high}"><defs>${defs}</defs>${words.reverse().join("")}</svg>`);
  // the bulbs: dots that stand evenly inside the outline, wherever a point lies just that far from every edge
  await p.evaluate(([far]) => { for (const e of document.querySelectorAll(".rim")) { const q = document.createElementNS("http://www.w3.org/2000/svg", "path"); q.setAttribute("d", e.dataset.d); e.before(q); q.setAttribute("fill", "none"); const all = q.getTotalLength(), P = Array.from({ length: Math.round(all / 1.5) }, (_, i) => q.getPointAtLength(i * 1.5)), g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("fill", "#fff0c9"); let last = null, first = null;
    for (let i = 0; i < P.length; i++) { const a = P[(i + P.length - 2) % P.length], c = P[(i + 2) % P.length], l = Math.hypot(c.x - a.x, c.y - a.y) || 1, x = P[i].x - (c.y - a.y) / l * far, y = P[i].y + (c.x - a.x) / l * far; if (P.some((o) => Math.hypot(o.x - x, o.y - y) < far - .7)) continue; if (last && Math.hypot(last[0] - x, last[1] - y) < 11.6) continue; if (first && Math.hypot(first[0] - x, first[1] - y) < 8.5) continue; last = [x, y]; first ??= last; const o = document.createElementNS("http://www.w3.org/2000/svg", "circle"); o.setAttribute("cx", x); o.setAttribute("cy", y); o.setAttribute("r", 1.75); g.append(o); } q.remove(); e.replaceWith(g); } }, [BULBS]);
  await p.waitForTimeout(700); const shot = await p.screenshot({ omitBackground: true }); await p.close(); shown.push([shot, W, high]);
  for (const [n, w] of sizes) { await sharp(shot).resize(w).webp({ quality: 82, alphaQuality: 92 }).toFile(`public/art/${n}.webp`); await sharp(shot).resize(w).avif({ quality: 58 }).toFile(`public/art/${n}.avif`); console.log(n, `${W}x${high}`, fs.statSync(`public/art/${n}.webp`).size, fs.statSync(`public/art/${n}.avif`).size); }
}
await sheet([SPORTS], [["title-sports2", 1700], ["title-sports2_m", 1100]]);
await sheet([CULTURALS], [["title-culturals2", 2000], ["title-culturals2_m", 1200]]);
await sheet([[...PRO, [" "], ...SHOWS]], [["title-shows2", 2000]]);
await sheet([PRO, SHOWS], [["title-shows2_m", 1100]]);
await b.close();
if (process.argv[2]) { let y = 0; const all = []; for (const [shot, w, h] of shown) { const q = Math.round(w * .8); all.push({ input: await sharp(shot).resize(q).toBuffer(), left: 0, top: y }); y += Math.round(h * .8) + 10; } await sharp({ create: { width: 1600, height: y, channels: 3, background: "#0b0c28" } }).composite(all).png().toFile(process.argv[2]); }
