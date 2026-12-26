// A backup nobody has restored is a hope, not a backup: this makes one, loses the database, and brings it back.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
import { dump, restore, seal, unseal } from "../../scripts/lib-backup.mjs";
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
