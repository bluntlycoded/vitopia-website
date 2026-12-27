// Makes the smaller AVIF copies of the home page's pictures, beside the WebP ones that older browsers still get.
//   node scripts/pictures-avif.mjs      (run it again after changing one of these pictures)
import fs from "node:fs";
import sharp from "sharp";

const Q = { pA_2k: 72, pB_2k: 72, poster: 72, poster_1k: 74, "flaglogo-2027": 72, hero_dancer: 80, m1: 80, m2: 80, "mark-2027": 80 };
const kb = (n) => Math.round(n / 1024); let was = 0, now = 0;
for (const [name, quality] of Object.entries(Q)) {
  const src = fs.readFileSync(`public/art/${name}.webp`), out = await sharp(src).avif({ quality, effort: 7, chromaSubsampling: "4:4:4" }).toBuffer();
  if (out.length >= src.length) throw new Error(`${name}: the AVIF is not smaller`);
  fs.writeFileSync(`public/art/${name}.avif`, out); was += src.length; now += out.length; console.log(name.padEnd(20), kb(src.length), "->", kb(out.length), "KB");
}
console.log("title for phones", kb(title.length), "KB; together", kb(was), "->", kb(now), "KB");
