// Makes the smaller AVIF copies of the home page's pictures, beside the WebP ones that older browsers still get.
//   node scripts/pictures-avif.mjs      (run it again after changing one of these pictures)
import fs from "node:fs";
import sharp from "sharp";

const Q = { poster: 72, poster_1k: 74, "flaglogo-2027": 72, hero_dancer2: 80, hero_ball2: 68, hero_girl: 70, "mark-2027": 80 };
// smaller copies, [from, width, quality]: the people for phones and small laptops, the logo at twice the size it is shown
const LESS = { hero_ball2_m: ["hero_ball2", 340, 78], hero_girl_m: ["hero_girl", 410, 78], hero_dancer2_m: ["hero_dancer2", 580, 78], "mark-2027_s": ["mark-2027", 400, 82] };
const kb = (n) => Math.round(n / 1024); let was = 0, now = 0;
for (const [name, quality] of Object.entries(Q)) {
  const src = fs.readFileSync(`public/art/${name}.webp`), out = await sharp(src).avif({ quality, effort: 7, chromaSubsampling: "4:4:4" }).toBuffer();
  if (out.length >= src.length) throw new Error(`${name}: the AVIF is not smaller`);
  fs.writeFileSync(`public/art/${name}.avif`, out); was += src.length; now += out.length; console.log(name.padEnd(20), kb(src.length), "->", kb(out.length), "KB");
}
for (const [name, [from, width, quality]] of Object.entries(LESS)) {
  const im = sharp(`public/art/${from}.webp`).resize({ width, kernel: "lanczos3" }), out = await im.clone().avif({ quality, effort: 7, chromaSubsampling: "4:4:4" }).toBuffer(), old = await im.clone().webp({ quality: 88, alphaQuality: 95 }).toBuffer();
  fs.writeFileSync(`public/art/${name}.avif`, out); fs.writeFileSync(`public/art/${name}.webp`, old); console.log(name.padEnd(20), kb(out.length), "KB, WebP", kb(old.length), "KB");
}
console.log("together", kb(was), "->", kb(now), "KB");
