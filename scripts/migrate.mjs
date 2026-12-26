// Applies supabase/migrations to DATABASE_URL, once each, in order. Add --upto <start of a file name> to stop after that one.
// Add --seed to load supabase/seed.sql into an EMPTY database.
import { readdirSync, readFileSync } from "node:fs";
import postgres from "postgres";
const url = process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL first");
const sql = postgres(url, { prepare: false, max: 1 });
try {
  await sql.unsafe("create schema if not exists app; create table if not exists app.migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await sql.unsafe("select name from app.migrations")).map((r) => r.name));
  const last = process.argv.includes("--upto") ? process.argv[process.argv.indexOf("--upto") + 1] : null, files = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort();
  if (last !== null && !files.some((f) => last && f.startsWith(last))) throw new Error("No file starts with that name");
  for (const f of files) {
    if (last && f > last && !f.startsWith(last)) { console.log("later", f); continue; }
    if (done.has(f)) { console.log("skip ", f); continue; }
    await sql.begin(async (tx) => {
      await tx.unsafe(readFileSync(`supabase/migrations/${f}`, "utf8"));
      await tx.unsafe("insert into app.migrations(name) values ($1)", [f]);
    });
    console.log("apply", f);
  }
  if (process.argv.includes("--seed")) {
    const [{ n }] = await sql.unsafe("select count(*)::int as n from public.themes");
    if (n > 0) console.log("Database already has data. Seed skipped.");
    else { await sql.unsafe(readFileSync("supabase/seed.sql", "utf8")); console.log("seeded"); }
  }
} finally { await sql.end(); }
