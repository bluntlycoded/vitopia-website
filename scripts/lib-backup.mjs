// The whole database as one encrypted file, and back. Used by scripts/backup.mjs and tried out in tests/unit/backup.test.ts.
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";
const HEAD = Buffer.from("VITOPIA-BACKUP-1\n"), LIMITS = { N: 1 << 17, r: 8, p: 1, maxmem: 1 << 28 };
export function seal(data, pass) { if (!(pass?.length >= 20)) throw new Error("BACKUP_PASSPHRASE needs 20 characters or more"); const salt = randomBytes(16), iv = randomBytes(12), c = createCipheriv("aes-256-gcm", scryptSync(pass, salt, 32, LIMITS), iv); c.setAAD(HEAD); const body = Buffer.concat([c.update(gzipSync(JSON.stringify(data))), c.final()]); return Buffer.concat([HEAD, salt, iv, c.getAuthTag(), body]); }
export function unseal(file, pass) { if (!file.subarray(0, HEAD.length).equals(HEAD)) throw new Error("Not a VITopia backup"); const b = file.subarray(HEAD.length), d = createDecipheriv("aes-256-gcm", scryptSync(pass, b.subarray(0, 16), 32, LIMITS), b.subarray(16, 28), { authTagLength: 16 }); d.setAAD(HEAD); d.setAuthTag(b.subarray(28, 44)); return JSON.parse(gunzipSync(Buffer.concat([d.update(b.subarray(44)), d.final()])).toString("utf8")); }
const q = (s) => `"${s.replaceAll('"', '""')}"`, full = (t) => t.split(".").map(q).join(".");
/** Tries, sign-ins and passes are left out: they are worth nothing after a restore, and everybody signs in again. */
const SKIP = new Set(["app.rate_hits", "app.mfa_passes", "app.mfa_invites", "public.google_sessions"]);
const TABLES = `select n.nspname || '.' || c.relname as t, (select array_agg(a.attname::text order by a.attnum) from pg_attribute a where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped and a.attgenerated = '') as cols
  from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and (n.nspname in ('public','app') or (n.nspname = 'auth' and c.relname in ('users','identities'))) order by 1`;
/** run(sql, params) gives rows. Reads everything as of one moment when it is called inside a repeatable-read transaction. */
export async function dump(run) {
  const tables = {};
  for (const { t, cols } of await run(TABLES)) if (!SKIP.has(t)) tables[t] = { cols, rows: (await run(`select to_jsonb(x)::text as j from (select ${cols.map(q).join(", ")} from ${full(t)}) x`)).map((r) => r.j) };
  return { made: new Date().toISOString(), tables };
}
/** Into a database that has the same migrations and nobody in it. Everything a table holds is replaced, inside the caller's transaction. */
export async function restore(run, data) {
  const users = Number((await run("select count(*)::int as n from auth.users"))[0].n); if (users) throw new Error(`This database has ${users} accounts. Restore only into an empty one.`);
  const here = new Map((await run(TABLES)).map((r) => [r.t, r.cols])), names = Object.keys(data.tables), odd = names.filter((t) => !here.has(t)); if (odd.length) throw new Error(`Missing here: ${odd.join(", ")}. Run the same migrations first.`);
  const steps = (l) => JSON.stringify([...l].sort()), old = data.tables["app.migrations"]; if (old && here.has("app.migrations")) { const now = (await run("select name from app.migrations")).map((r) => r.name); if (now.length && steps(now) !== steps(old.rows.map((r) => JSON.parse(r).name))) throw new Error("The migrations here are not the ones in the backup."); }
  await run("set local session_replication_role = replica"); // no triggers while rows go in, so nothing is logged or refused twice. Supabase allows this as SET, not as set_config()
  for (const t of names) { await run(`delete from ${full(t)}`); }
  for (const t of names) { const { cols, rows } = data.tables[t], list = cols.filter((c) => here.get(t).includes(c)).map(q).join(", "); for (let i = 0; i < rows.length; i += 500) await run(`insert into ${full(t)}(${list}) overriding system value select ${list} from jsonb_populate_recordset(null::${full(t)}, $1::text::jsonb)`, [`[${rows.slice(i, i + 500).join()}]`]); }
  for (const s of await run("select s.oid::regclass::text as seq, d.refobjid::regclass::text as t, a.attname as c from pg_class s join pg_depend d on d.objid = s.oid and d.deptype in ('a','i') join pg_attribute a on a.attrelid = d.refobjid and a.attnum = d.refobjsubid where s.relkind = 'S' and s.relnamespace in ('public'::regnamespace, 'app'::regnamespace)")) await run(`select setval('${s.seq}', greatest((select max(${q(s.c)}) from ${s.t}), 1))`);
  await run("set local session_replication_role = origin");
  return counts(run, names);
}
export async function counts(run, names) { const o = {}; for (const t of names) o[t] = Number((await run(`select count(*)::int as n from ${full(t)}`))[0].n); return o; }
/** A real restore, into a database that exists only in this program's memory. It uses the migrations named in the backup, so a backup from last week can be tried as well. */
export async function drill(data) {
  const { PGlite } = await import("@electric-sql/pglite"), { readFileSync } = await import("node:fs"), pg = await PGlite.create(), at = (f) => new URL(`../supabase/${f}`, import.meta.url);
  try {
    await pg.exec("create schema app; create table app.migrations (name text primary key, applied_at timestamptz not null default now())"); await pg.exec(readFileSync(at("local/00_supabase_shim.sql"), "utf8"));
    const ran = (data.tables["app.migrations"]?.rows ?? []).map((x) => JSON.parse(x).name).sort(); if (!ran.length) throw new Error("The backup does not say which migrations it had"); for (const f of ran) { if (!/^[\w.-]+\.sql$/.test(f)) throw new Error("Odd migration name"); await pg.exec(readFileSync(at(`migrations/${f}`), "utf8")); await pg.query("insert into app.migrations(name) values ($1)", [f]); }
    // the parts of Supabase's own tables that the small copy on this computer does not have
    const have = new Map((await pg.query(TABLES)).rows.map((x) => [x.t, x.cols])); for (const [t, { cols }] of Object.entries(data.tables)) if (t.startsWith("auth.")) { if (!have.has(t)) await pg.exec(`create table ${full(t)} (${cols.map((c) => `${q(c)} text`).join(", ")})`); else for (const c of cols) if (!have.get(t).includes(c)) await pg.exec(`alter table ${full(t)} add column ${q(c)} text`); }
    const n = await pg.transaction((t) => restore(async (x, p = []) => (await t.query(x, p)).rows, data)), names = Object.keys(n), off = names.filter((t) => n[t] !== data.tables[t].rows.length);
    const [c] = (await pg.query("with x as (select t.seq, t.hash, t.prev, app.audit_hash(t) as should, lag(t.hash) over (order by t.seq) as before from app.audit_trail t) select count(*)::int as n, (min(seq) filter (where hash <> should or prev <> coalesce(before, 'start')))::text as broken from x")).rows;
    return { tables: names.length, rows: names.reduce((a, t) => a + n[t], 0), off, record: c.n, broken: c.broken };
  } finally { await pg.close(); }
}
