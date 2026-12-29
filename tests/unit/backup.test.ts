// A backup nobody has restored is a hope, not a backup: this makes one, loses the database, and brings it back.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
import { drill, dump, restore, seal, unseal } from "../../scripts/lib-backup.mjs";
import { look } from "../../scripts/lib-watch.mjs";
import { claims, passAll } from "./claims";
const PASS = "a made-up passphrase for tests";
async function fresh() {
  const pg = await PGlite.create(); await pg.exec("create schema if not exists app"); await pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8"));
  for (const f of readdirSync("supabase/migrations").sort()) await pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  return pg;
}
it("a backup comes back whole, into an empty database only", async () => {
  const a = await fresh(); await a.exec(readFileSync("supabase/seed.sql", "utf8"));
  const boss = (await a.query<{ id: string }>("insert into auth.users(email) values ('boss@x.test') returning id")).rows[0]!.id; await a.query("update public.profiles set role_id = (select id from public.roles where slug = 'super_admin') where id = $1", [boss]);
  await a.exec("insert into public.activity_logs(actor_email, action, entity, summary) select 'boss@x.test', 'update', 'faqs', 'line ' || g from generate_series(1, 40) g");
  const data = await a.transaction((t) => dump(async (s: string, p: unknown[] = []) => (await t.query(s, p)).rows)), file = seal(data, PASS);
  expect(file.includes("boss@x.test")).toBe(false); expect(unseal(file, PASS)).toEqual(data); expect(() => unseal(file, `${PASS}!`)).toThrow(); const bent = Buffer.from(file); bent[bent.length - 5]! ^= 1; expect(() => unseal(bent, PASS)).toThrow(); expect(() => seal({}, "short")).toThrow(/20 characters/);
  const b = await fresh(), back = (db: PGlite) => db.transaction((t) => restore(async (s: string, p: unknown[] = []) => (await t.query(s, p)).rows, unseal(file, PASS)));
  const n = await back(b); for (const [t, { rows }] of Object.entries(data.tables as Record<string, { rows: string[] }>)) expect(n[t], t).toBe(rows.length);
  const again = await b.transaction((t) => dump(async (s: string, p: unknown[] = []) => (await t.query(s, p)).rows)); for (const t of Object.keys(data.tables)) expect([...again.tables[t].rows].sort(), t).toEqual([...data.tables[t].rows].sort());
  await expect(back(b)).rejects.toThrow(/has 1 accounts/);
  // it works, not only looks right: the role counts, the record is whole and goes on
  await passAll(b); const as = (sql: string) => b.transaction(async (t) => { await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', 'authenticated', true)", [claims({ role: "authenticated", userId: boss })]); return (await t.query<Record<string, unknown>>(sql)).rows; });
  expect((await as("select broken, entries::int as n from app.audit_check()"))[0]).toEqual({ broken: null, n: 40 }); await b.exec("insert into public.activity_logs(actor_email, action, entity, summary) values ('boss@x.test', 'update', 'faqs', 'after')"); expect((await as("select broken, entries::int as n from app.audit_check()"))[0]).toEqual({ broken: null, n: 41 });
  await expect(b.exec("delete from app.audit_trail")).rejects.toThrow(/cannot be changed/);
}, 60_000);
it("the secret scan finds what it should, and does not say what it found", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "vitopia-scan-")), run = () => spawnSync(process.execPath, [path.resolve("scripts/scan-secrets.mjs")], { cwd: dir, encoding: "utf8" });
  try {
    execFileSync("git", ["init", "-q"], { cwd: dir }); writeFileSync(path.join(dir, "ok.ts"), "const url = process.env.DATABASE_URL; // sb_secret_ keys never go here\n"); execFileSync("git", ["add", "."], { cwd: dir }); expect(run().status).toBe(0);
    const made = { "a.ts": `const k = "sb_${"secret"}_${"A1b2".repeat(6)}";`, "b.txt": `GOCSPX${"-"}${"x9Y8".repeat(7)}`, "c.md": `postgresql${"://"}postgres.abc:${"hunter".repeat(2)}@db.example.com/postgres`, "d.sh": `VOTE${"_SECRET"}=${"0123456789abcdef".repeat(2)}`, ".env.local": "X=1", ".env.production": "SOMETHING_ELSE=1" };
    for (const [f, t] of Object.entries(made)) writeFileSync(path.join(dir, f), t); execFileSync("git", ["add", "-f", "."], { cwd: dir }); const r = run(); expect(r.status).toBe(1); for (const f of Object.keys(made)) expect(r.stdout, f).toContain(f); expect(r.stdout).not.toMatch(/A1b2A1b2|x9Y8|hunter|0123456789/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}, 30_000);
it("a backup of a hosted database is tried out in memory, and a damaged one is noticed", async () => {
  const pg = await PGlite.create(); await pg.exec("create schema app; create table app.migrations (name text primary key, applied_at timestamptz not null default now())"); await pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8")); await pg.exec("alter table auth.users add column phone text; create table auth.identities (id text, user_id uuid, provider text)");
  for (const f of readdirSync("supabase/migrations").sort()) { await pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8")); await pg.query("insert into app.migrations(name) values ($1)", [f]); } await pg.exec(readFileSync("supabase/seed.sql", "utf8")); await pg.exec("insert into auth.users(email, phone) values ('a@x.test', '1'); insert into auth.identities values ('i', null, 'email'); insert into public.activity_logs(actor_email, action, entity, summary) select 'a@x.test', 'update', 'faqs', g::text from generate_series(1, 5) g");
  const data = await pg.transaction((t) => dump(async (s: string, p: unknown[] = []) => (await t.query(s, p)).rows)), ok = await drill(data); expect(ok).toMatchObject({ off: [], broken: null, record: 5 }); expect(ok.rows).toBeGreaterThan(50);
  const bent = structuredClone(data), rows = bent.tables["app.audit_trail"].rows as string[]; rows[2] = rows[2]!.replace("a@x.test", "b@x.test"); expect((await drill(bent)).broken).toBe("3");
}, 60_000);
it("the watch is quiet on an ordinary day and speaks up about each kind of trouble, without names", async () => {
  const pg = await fresh(), see = async () => (await look(async (s: string, p: unknown[] = []) => (await pg.query(s, p)).rows, 200)) as { alarm: boolean; says: string }[]; await pg.exec(readFileSync("supabase/seed.sql", "utf8")); await pg.exec("insert into public.sign_ins(door, how, outcome, who) select 'dashboard','password','wrong','x@x.test' from generate_series(1, 5)"); expect(await see()).toEqual([]);
  await pg.exec("insert into public.sign_ins(door, how, outcome, who) select 'dashboard','password','wrong','x@x.test' from generate_series(1, 20)"); await pg.exec("insert into public.sign_ins(door, how, outcome, who) values ('dashboard','password','blocked','x@x.test')"); await pg.exec("insert into public.activity_logs(actor_email, action, entity, summary) values ('boss@x.test','set_access','profiles','someone@x.test'), ('boss@x.test','delete','shirt_votes','voter@x.test')");
  await pg.exec("insert into app.rate_hits values ('shirt:abc', 1, 40, now() + interval '1 minute')"); await pg.exec("insert into app.media_removals(bucket, path, queued_at) values ('media','a.webp', now() - interval '1 hour')"); await pg.exec("delete from public.activity_logs"); // clearing the log hides nothing
  const all = await see(), text = all.map((x) => x.says).join("\n"); for (const t of ["25 sign-ins", "guessing", "access changed", "votes deleted", "(shirt)", "public copy"]) expect(text).toContain(t); expect(text).not.toContain("@"); expect(all.every((x) => x.alarm)).toBe(true);
  await pg.exec("alter table app.audit_trail disable trigger final; update app.audit_trail set actor = 'x' where seq = 2"); expect((await see()).map((x) => x.says).join()).toContain("DOES NOT FIT from entry 2");
}, 60_000);
it("the backup's own sign-in reads everything it needs and can change nothing", async () => {
  const pg = await fresh(); await pg.exec(readFileSync("supabase/seed.sql", "utf8")); await pg.exec("insert into public.activity_logs(actor_email, action, entity, summary) values ('a@x.test', 'update', 'faqs', 'x')"); await pg.exec(readFileSync("supabase/backup_reader.sql", "utf8")); await pg.exec("set role backup_reader");
  const run = async (s: string, p: unknown[] = []) => (await pg.query(s, p)).rows, data = await pg.transaction((t) => dump(async (s: string, p: unknown[] = []) => (await t.query(s, p)).rows)); expect(data.tables["app.audit_trail"].rows).toHaveLength(1); expect(data.tables["public.faqs"].rows.length).toBeGreaterThan(0); expect(await look(run, 200)).toEqual([]);
  for (const q of ["update public.faqs set question = 'x'", "delete from app.audit_trail", "create table public.x (a int)", "select app.make_setup_code('00000000-0000-4000-8000-000000000000')"]) await expect(pg.query(q)).rejects.toThrow(/permission denied/);
}, 60_000);
it("switches triggers off the way Supabase allows: as SET, never through set_config()", async () => {
  const { readFileSync } = await import("node:fs"), code = readFileSync("scripts/lib-backup.mjs", "utf8");
  expect(code).not.toMatch(/set_config\('session_replication_role'/); expect(code).toContain("set local session_replication_role = replica"); expect(code).toContain("set local session_replication_role = origin");
});
