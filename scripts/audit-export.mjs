// Takes a copy of the permanent record out of the database, and checks a copy later. Keep the copies where dashboard admins cannot reach them.
// node --env-file=.env.supabase scripts/audit-export.mjs save  record-2027-01-01.jsonl   the copy
// node scripts/audit-export.mjs check record-2027-01-01.jsonl                            does the copy fit together?
// node --env-file=.env.supabase scripts/audit-export.mjs compare record-2027-01-01.jsonl is everything in the copy still in the database, unchanged?
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const [what, file] = process.argv.slice(2);
if (!["save", "check", "compare"].includes(what) || !file) { console.error("save | check | compare, then a file"); process.exit(1); }
const read = () => readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const chain = (rows) => { let prev = "start", n = 0; for (const r of rows) { n++; if (r.prev !== prev || Number(r.seq) !== n) return n; prev = r.hash; } return null; };
const db = async (fn) => { const { default: postgres } = await import("postgres"), sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 }); try { return await fn(sql); } finally { await sql.end(); } };
if (what === "save") {
  if (existsSync(file)) throw new Error("That file exists already");
  const rows = await db((sql) => sql.unsafe("select t.seq::text, t.at::text, t.source, t.actor, t.action, t.entity, t.entity_id, t.detail, t.prev, t.hash, app.audit_hash(t) = t.hash as fits from app.audit_trail t order by t.seq"));
  const bad = rows.find((r) => !r.fits)?.seq ?? chain(rows); writeFileSync(file, rows.map(({ fits: _f, ...r }) => JSON.stringify(r)).join("\n") + "\n", { flag: "wx" });
  console.log(`${rows.length} entries saved. Seal: ${rows.at(-1)?.hash ?? "none"}. ${bad ? `DOES NOT FIT at ${bad}` : "Complete."}`); process.exitCode = bad ? 1 : 0;
} else if (what === "check") { const rows = read(), bad = chain(rows); console.log(bad ? `DOES NOT FIT at ${bad}` : `${rows.length} entries, complete. Seal: ${rows.at(-1)?.hash}`); process.exitCode = bad ? 1 : 0; }
else { const rows = read(), now = new Map((await db((sql) => sql.unsafe("select seq::text, hash from app.audit_trail"))).map((r) => [r.seq, r.hash])), gone = rows.find((r) => now.get(r.seq) !== r.hash); console.log(gone ? `CHANGED OR MISSING in the database from entry ${gone.seq}` : `All ${rows.length} entries are still there, unchanged. The database now has ${now.size}.`); process.exitCode = gone ? 1 : 0; }
