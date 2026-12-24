// LOCAL ONLY. Fills the T-shirt vote with test designs. Usage: node scripts/sample-shirts.mjs <data folder> <front picture> <back picture> [how many, 9 if left out]
// Stop the website first: only one program can use the local database at a time.
import { mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import sharp from "sharp";
const [dir, front, back, many = "9"] = process.argv.slice(2), up = path.join(dir, "uploads"); mkdirSync(up, { recursive: true });
const pg = await PGlite.create(path.join(dir, "pg"));
const add = async (name, img) => { const info = await img.webp({ quality: 88 }).toFile(path.join(up, `${name}.webp`)); return (await pg.query("insert into public.media(path, url, alt, mime, width, height, bytes, rights_confirmed) values ($1,$2,$3,'image/webp',$4,$5,$6,true) on conflict (path) do update set bytes = excluded.bytes returning id", [`${name}.webp`, `/media/${name}.webp`, name, info.width, info.height, info.size])).rows[0].id; };
await pg.query("insert into public.shirt_designs(title, front_id, back_id, front_fit, back_fit, status) values ('First design', $1, $2, 'full', 'print', 'published')", [await add("shirt-real-front", sharp(front)), await add("shirt-real-back", sharp(back))]);
const C = [["#f4efe4", "#7f1020", "#e8a020"], ["#1b2f6b", "#ffd84d", "#ff6b57"], ["#0f5b4c", "#ffe9c7", "#f39b2d"], ["#b8232f", "#fff1d6", "#ffc23d"], ["#24202b", "#ff7ab6", "#8be0d0"], ["#f2b632", "#31174d", "#c6283d"], ["#5a2a82", "#ffd9ec", "#ffb23e"], ["#e9e9ee", "#1d1f2c", "#e2572b"]];
const art = [(a, b) => [0, 1, 2, 3, 4, 5].map((i) => `<circle cx="600" cy="700" r="${70 + i * 62}" fill="none" stroke="${i % 2 ? a : b}" stroke-width="26"/>`).join(""), (a, b) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M160 ${420 + i * 90} Q 380 ${300 + i * 90} 600 ${420 + i * 90} T 1040 ${420 + i * 90}" fill="none" stroke="${i % 2 ? a : b}" stroke-width="30"/>`).join(""), (a, b) => Array.from({ length: 16 }, (_, i) => `<path d="M600 700 L560 300 L640 300 Z" fill="${i % 2 ? a : b}" transform="rotate(${i * 22.5} 600 700)"/>`).join(""), (a, b) => [0, 1, 2, 3].map((i) => `<rect x="${230 + i * 95}" y="${330 + i * 95}" width="${740 - i * 190}" height="${740 - i * 190}" fill="none" stroke="${i % 2 ? a : b}" stroke-width="40"/>`).join("")];
for (let i = 0; i < Number(many) - 1; i++) { const [bg, a, b] = C[i % C.length], n = Math.floor(i / C.length);
  const svg = (inner) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600"><rect width="1200" height="1600" fill="${bg}"/>${inner}</svg>`)), t = (s, y, z) => `<text x="600" y="${y}" font-family="Arial Black, Arial" font-weight="900" font-size="${z}" text-anchor="middle" fill="${a}">${s}</text>`;
  await pg.query("insert into public.shirt_designs(title, front_id, back_id, status) values ($1,$2,$3,'published')", [`Sample ${i + 1}`, await add(`shirt-sample-${i + 1}-front`, svg(art[(i + n) % 4](a, b) + t(n ? `SAMPLE ${i + 1}` : "SAMPLE", 1330, n ? 150 : 190))), await add(`shirt-sample-${i + 1}-back`, svg(t("SAMPLE", 640, 190) + t(String(i + 1), 1130, 460)))]);
}
await pg.query("update public.shirt_polls set is_open = true where is_current");
console.log((await pg.query("select count(*)::int n from public.shirt_designs")).rows[0]); await pg.close();
