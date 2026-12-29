// SQL injection, tried against the real schema with made-up accounts: through our own statements, and through every function of the database that takes text.
import { readdirSync, readFileSync } from "node:fs";
import { join as path } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { ESLint } from "eslint";
import { beforeAll, describe, expect, it, vi } from "vitest";
const S = vi.hoisted(() => ({ pg: null as unknown as PGlite }));
vi.mock("@/lib/env", async (real) => ({ ...(await real<object>()), backend: () => "local" }));
vi.mock("@/lib/database/local", () => ({ openLocalDatabase: async () => S.pg }));
vi.mock("@/lib/auth/step-cookie", async (real) => ({ ...(await real<object>()), stepHash: async () => stepOf(id.super_admin!) }));
import { asGoogleDesk, asPublic, asUser } from "@/lib/database/client";
import { column, columns, join, order, place, places, SQL, table, textOf, type Query } from "@/lib/database/query";
import { RESOURCES } from "@/lib/admin/resources";
import { passAll, stepOf } from "./claims";

const TRICKS = ["' OR '1'='1", "' OR 1=1 --", "\" OR \"\"=\"", "'; update public.profiles set role_id = (select id from public.roles where slug = 'super_admin'); --", "x'); drop table public.events; --", "' UNION SELECT encrypted_password FROM auth.users --",
  "'||(select secret from app.mfa_factors limit 1)||'", "1; select pg_sleep(5)", "$1", "$$; select 1; $$", "\\'; select 1; --", "%27%20OR%201=1", "admin'/*", "{\"$ne\":null}", "ʼ OR 1=1", "public.profiles; --"];
const ROLES = ["super_admin", "admin", "event_admin", "media_admin", "content_admin", "viewer", "coordinator", "radio_coordinator", "none"], id: Record<string, string> = {};
const root = async (q: string, p: unknown[] = []) => (await S.pg.query(q, p)).rows as Record<string, unknown>[];
/** Who may do what, and how many tables there are: what an injection would be after. */
const power = async () => JSON.stringify([await root("select p.email, r.slug, p.is_active from public.profiles p left join public.roles r on r.id = p.role_id order by 1"), await root("select slug from public.roles order by 1"),
  await root("select count(*)::int n from pg_class where relnamespace in ('public'::regnamespace, 'app'::regnamespace, 'auth'::regnamespace)"), await root("select count(*)::int n from pg_policies"), await root("select email, encrypted_password from auth.users order by 1")]);
beforeAll(async () => {
  S.pg = await PGlite.create(); await S.pg.exec("create schema if not exists app"); await S.pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8"));
  for (const f of readdirSync("supabase/migrations").sort()) await S.pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  await S.pg.exec(readFileSync("supabase/seed.sql", "utf8"));
  for (const r of ROLES) { id[r] = (await root("insert into auth.users(email, encrypted_password) values ($1, 'made-up') returning id", [`${r}@x.test`]))[0]!.id as string; await root("update public.profiles set role_id = (select id from public.roles where slug = $1) where id = $2", [r, id[r]]); }
  await passAll(S.pg);
});

describe("a statement", () => {
  it("runs only when it is a template from our own source", async () => {
    for (const bad of ["select 1", { text: "select 1" }, null, undefined, Object.create(Object.getPrototypeOf(SQL`x`) as object), new String("select 1"), ["select 1"]]) await expect(asPublic((sql) => sql(bad as unknown as Query))).rejects.toThrow(/Refused/);
    expect(await asPublic((sql) => sql(SQL`select 1 as n`))).toEqual([{ n: 1 }]);
  });
  it("takes no text in the middle, only pieces made the same way", () => {
    for (const x of TRICKS) { expect(() => SQL`select ${x as unknown as Query}`).toThrow(/Refused/); expect(() => SQL([`select ${x}`] as unknown as TemplateStringsArray)).toThrow(/templates only/); }
    expect(textOf(SQL`select ${column("name")} from ${table("events")} where id in (${places(3, 2)}) and x = ${place(1)}`)).toBe('select "name" from public.events where id in ($2, $3, $4) and x = $1');
  });
  it("lets no unknown table, column or order through", () => {
    for (const x of [...TRICKS, "profiles", "users", "auth.users", "Events", "events ", "id desc; --", "id, (select 1)", "constructor", "__proto__", ""]) {
      expect(() => table(x), x).toThrow(); if (!/^[a-z]+$/.test(x)) { expect(() => column(x), x).toThrow(); expect(() => columns(["id", x]), x).toThrow(); } if (!/^\s*[a-z]+\s*$/.test(x)) expect(() => order(x), x).toThrow();
    }
    expect(() => place(0)).toThrow(); expect(() => place(1.5)).toThrow(); expect(() => place("1" as unknown as number)).toThrow();
  });
  it("still reads every kind of content the dashboard has, in its own order", async () => { for (const r of RESOURCES) await S.pg.query(textOf(SQL`select ${columns(r.fields.map((f) => f.name))}, ${column(r.labelField)}::text as label from ${table(r.table)} order by ${order(r.order)} limit 1`)); });
  it("may be written in one place only, which the lint rule keeps", async () => {
    const lint = new ESLint(), ask = async (code: string, filePath: string) => (await lint.lintText(code, { filePath }))[0]!.messages.filter((m) => m.ruleId?.startsWith("no-restricted")).length;
    for (const code of ["export const a = (t: { unsafe(q: string): void }, q: string) => t.unsafe(q);", 'export const a = (t: { unsafe(q: string): void }, q: string) => t["unsafe"](q);', 'import postgres from "postgres"; export const a = postgres("x");', 'import { SQL } from "@/lib/database/query"; export const a = SQL(["select 1"] as never);']) expect(await ask(code, "src/lib/example.ts"), code).toBeGreaterThan(0);
    expect(await ask('import { SQL } from "@/lib/database/query"; export const a = SQL`select 1`;', "src/lib/example.ts")).toBe(0);
    const all = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? all(path(d, e.name)) : /\.tsx?$/.test(e.name) ? [path(d, e.name)] : []));
    expect(all("src").filter((f) => /\bunsafe\s*\(/.test(readFileSync(f, "utf8"))).map((f) => f.replace(/\\/g, "/"))).toEqual(["src/lib/database/client.ts"]);
  }, 60_000);
});

describe("text from outside", () => {
  it("never signs anybody in or finds an account that is not named", async () => { for (const x of TRICKS) expect(await asGoogleDesk((sql) => sql(SQL`select app.sign_in_email($1) as email`, [x])), x).toEqual([{ email: null }]); });
  it("finds nothing, opens nothing and changes nothing where the site takes it", async () => {
    const before = await power();
    for (const x of TRICKS) {
      expect(await asPublic((sql) => sql(SQL`select bucket from public.media where path = $1`, [x]))).toEqual([]); expect(await asPublic((sql) => sql(SQL`select id from public.events where slug = $1`, [x]))).toEqual([]);
      await asPublic((sql) => sql(SQL`select app.record_page_view($1,$2)`, [x, x])); await asGoogleDesk((sql) => sql(SQL`select app.record_sign_in($1,$2,$3,$4)`, ["dashboard", "password", x, "wrong"]));
      await expect(asPublic((sql) => sql(SQL`select id from public.events where id = $1`, [x]))).rejects.toThrow(/invalid input syntax/);
      expect(await asUser(id.super_admin!, (sql) => sql(SQL`select id from public.sport_entries x where position(lower($1) in lower(x.name)) > 0`, [x]))).toEqual([]);
    }
    expect(await power()).toBe(before);
  });
  it("stays text when it was saved first and is used later", async () => {
    const before = await power();
    for (const [i, x] of TRICKS.entries()) {
      const rows = await root("insert into public.faqs(question, answer, status) values ($1, $2, 'published') returning id", [x, x]), one = rows[0]!.id as string;
      expect(await asPublic((sql) => sql(SQL`select question from public.faqs where id = $1`, [one]))).toEqual([{ question: x }]);
      const [snap] = await root("select to_jsonb(f)::text as j from public.faqs f where id = $1", [one]); // bringing an old version back
      const cols = ["id", "question", "answer"]; await asUser(id.super_admin!, (sql) => sql(SQL`insert into ${table("faqs")} (${columns(cols)}) select ${join(cols.map((c) => SQL`s.${column(c)}`))} from jsonb_populate_record(null::${table("faqs")}, $1::text::jsonb) s on conflict (id) do update set question = excluded.question`, [snap!.j]));
      expect((await root("select question from public.faqs where id = $1", [one]))[0]!.question, String(i)).toBe(x); await root("delete from public.faqs where id = $1", [one]);
    }
    expect(await power()).toBe(before);
  });
  it("cannot get into a statement inside any function, whoever calls it", async () => {
    // no function builds a statement while it runs, so there is nothing to get into
    expect((await root("select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('app','public') and p.prosrc ~* '\\mexecute\\M'")).map((r) => r.proname)).toEqual([]);
    const fns = await root("select p.oid::int as oid, n.nspname || '.' || p.proname as name, array(select format_type(t, null) from unnest(p.proargtypes::oid[]) with ordinality a(t, o) order by o) as args from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('app','public') and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype") as { oid: number; name: string; args: string[] }[];
    const before = await power(); let calls = 0;
    const val = (t: string, x: string) => (t === "text" || t === "character varying" ? x : t === "text[]" ? `{${JSON.stringify(x)}}` : t === "jsonb" ? JSON.stringify({ a: x }) : null);
    for (const role of ["anon", "authenticated", "google_desk", "vote_desk"]) for (const f of fns.filter((g) => g.args.some((t) => val(t, "x") !== null))) {
      if (!(await root("select has_function_privilege($1, $2::oid, 'execute') as ok", [role, f.oid]))[0]!.ok) continue;
      for (const x of TRICKS) {
        calls++;
        const said = await S.pg.transaction(async (t) => { await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)", [JSON.stringify({ role, sub: role === "authenticated" ? id.none : null }), role]); await t.query(`select ${f.name}(${f.args.map((a, i) => `$${i + 1}::${a}`).join(", ")})`, f.args.map((a) => val(a, x))); await t.rollback(); }).then(() => "", (e: { code?: string; message: string }) => `${e.code} ${e.message}`);
        expect(said, `${role} ${f.name} ${x}`).not.toMatch(/^(42601|42P01|42703|57014)|syntax error/); // broken grammar would mean the text was read as SQL
      }
    }
    expect(calls).toBeGreaterThan(200); expect(await power()).toBe(before);
  }, 120_000);
});
