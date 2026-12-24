// Draws the stage light used on the vote page: public/vote/beam.webp. White light in the alpha channel, so the page can tint one picture in three colours.
// Usage: node scripts/make-beam.mjs
import sharp from "sharp";
const W = 300, H = 480, LAMP = 26, px = Buffer.alloc(W * H * 4, 255);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const haze = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3) * 0.15;
let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const dust = Array.from({ length: 46 }, () => { const y = 70 + rand() * 360; return { x: W / 2 + (rand() - 0.5) * 1.3 * (10 + y * 0.24), y, r: 0.5 + rand() * 1.1, a: 0.08 + rand() * 0.2 }; });
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const dx = x + 0.5 - W / 2, fall = (y - LAMP) / (H - LAMP), half = 8 + Math.max(0, fall) * 118; // how wide the light is here
  let a = 0;
  if (fall > -0.02) {
    const off = Math.abs(dx) / half, body = Math.exp(-(off ** 2) * 1.9) * (1 - smooth(0.82, 1.22, off)), core = Math.exp(-(off ** 2) * 11) * 0.5; // brightest along the middle, no hard edge
    const angle = dx / (Math.max(0, fall) * 118 + 14), rays = 0.86 + 0.14 * Math.sin(angle * 23 + 1.3) * Math.sin(angle * 9.5) + 0.05 * Math.sin(angle * 51); // faint streaks from the lamp
    const air = 0.72 + 0.56 * haze(x / 46 + 2, y / 74), far = 0.9 / (1 + Math.max(0, fall) * 1.5) + 0.14; // drifting haze, and light that thins as it falls
    a = (body + core) * rays * air * far * smooth(-0.02, 0.05, fall) * (1 - smooth(0.86, 1, fall)); // melts into the pool on the floor
  }
  const lx = dx / 1.5, ly = y + 0.5 - LAMP, d = Math.hypot(lx, ly * 1.5); a += Math.exp(-((d / 6.5) ** 2)) * 1.1 + Math.exp(-d / 13) * 0.42 * (1 - smooth(30, 74, d)); // the lamp and its glow
  a += Math.exp(-((ly / 1.5) ** 2)) * Math.exp(-Math.abs(dx) / 26) * 0.5 * (1 - smooth(60, 120, Math.abs(dx))); // a thin flare across the lens
  for (const m of dust) { const q = (dx + W / 2 - m.x) ** 2 + (y - m.y) ** 2; if (q < 16) a += m.a * Math.exp(-q / (m.r * m.r)); }
  px[(y * W + x) * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, a * smooth(0, 5, y) * smooth(0, 12, x) * smooth(0, 12, W - 1 - x))));
}
const out = await sharp(px, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 60, alphaQuality: 92, effort: 6 }).toFile("public/vote/beam.webp");
console.log(out.width, out.height, out.size, "bytes");
