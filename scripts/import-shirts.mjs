// Puts designs into the LOCAL T-shirt vote and hoodie vote. Usage: node scripts/import-shirts.mjs <data folder> <folder with designs.json and the pictures> [another such folder]
// A vote with 12 designs or fewer becomes 1 vs 1.
// It replaces every design and every test vote that is there now. Stop the website first: only one program can use the local database at a time.
// designs.json: [{ kind, n, reg, title, original, front, back, fit, shape, part }]. A design without a front is shown as the picture it was sent as; part: only its T-shirt, or only its hoodie, when that picture has both.
import { randomUUID } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import sharp from "sharp";
const [dir, ...folders] = process.argv.slice(2), up = path.join(dir, "uploads"); mkdirSync(up, { recursive: true });
const pg = await PGlite.create(path.join(dir, "pg")), WORD = { tshirt: "T-shirt", hoodie: "Hoodie" };
await pg.transaction(async (db) => {
  await db.exec("set local session_replication_role = replica; delete from public.shirt_voters; delete from public.shirt_fights; delete from public.shirt_ballots; delete from public.shirt_designs; update public.shirt_polls set is_open = false, show_results = false where is_current; set local session_replication_role = origin");
  for (const from of folders) for (const d of JSON.parse(readFileSync(path.join(from, "designs.json"), "utf8"))) {
    const add = async (file, what) => {
      const name = `${randomUUID()}.webp`, src = path.join(from, file), { width, height } = await sharp(src).metadata(); copyFileSync(src, path.join(up, name));
      return (await db.query("insert into public.media(path, url, alt, mime, width, height, bytes, rights_confirmed) values ($1,$2,$3,'image/webp',$4,$5,$6,true) returning id", [name, `/media/${name}`, `${WORD[d.kind]} design ${d.n}, ${what}`, width, height, statSync(src).size])).rows[0].id;
    };
    const o = await add(d.original, "as it was sent"), f = d.front ? await add(d.front, "front") : d.part ? await add(d.part, `only the ${WORD[d.kind].replace("H", "h")}`) : o, b = d.back ? await add(d.back, "back") : null, fit = d.front ? (d.fit ?? "print") : "whole";
    await db.query("insert into public.shirt_designs(kind, number, title, reg_no, front_id, back_id, original_id, front_fit, back_fit, shape, status) overriding system value values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::text::jsonb,'published')", [d.kind, d.n, d.title, d.reg, f, b, o, fit, fit === "whole" ? "print" : fit, d.shape ? JSON.stringify(d.shape) : null]);
  }
  await db.query("select setval(pg_get_serial_sequence('public.shirt_designs', 'number'), (select max(number) from public.shirt_designs))");
  await db.exec("update public.shirt_polls p set is_open = true, duel = (select count(*) <= 12 from public.shirt_designs d where d.kind = p.kind) where is_current and 3 <= (select count(*) from public.shirt_designs d where d.kind = p.kind)");
});
console.table((await pg.query("select kind, count(*)::int as designs, count(shape)::int as from_photographs, count(*) filter (where front_fit = 'whole')::int as pictures, count(reg_no)::int as with_registration_number from public.shirt_designs group by 1 order by 1 desc")).rows); await pg.close();
