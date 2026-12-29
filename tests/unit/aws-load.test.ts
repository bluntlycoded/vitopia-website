// The old website's data goes into a database set up like the one on AWS, where nobody is a superuser. All people here are made up.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, expect, it, vi } from "vitest";
import { dump } from "../../scripts/lib-backup.mjs";
import { holdsPeople, load } from "../../scripts/lib-aws-load.mjs";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });
const fresh = async () => {
  const pg = await PGlite.create();
  await pg.exec("create role master createrole nosuperuser; alter database postgres owner to master; set session authorization master; create schema app");
  await pg.exec(readFileSync("supabase/aws/00_base.sql", "utf8"));
  for (const f of readdirSync("supabase/migrations").sort()) await pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  await pg.exec(readFileSync("supabase/seed.sql", "utf8")); await pg.exec(readFileSync("supabase/aws/90_accounts.sql", "utf8")); return pg;
};
const put = (pg: PGlite, data: unknown) => pg.transaction((t) => load(async (s: string, p: unknown[] = []) => (await t.query(s, p)).rows, data));
const one = async (pg: PGlite, sql: string) => (await pg.query<Record<string, unknown>>(sql)).rows[0]!;
const guards = "select string_agg(tgrelid::regclass || tgname || tgenabled::text, ',' order by tgrelid::regclass::text, tgname) as g from pg_trigger where not tgisinternal";
let old: PGlite, aws: PGlite, data: { tables: Record<string, { cols: string[]; rows: string[] }> };
beforeEach(async () => {
  old = await fresh(); aws = await fresh();
  await old.exec("insert into auth.users(email, encrypted_password) values ('boss@x.test','$2a$old'), ('gone@x.test','$2a$old'); update public.profiles set role_id = (select id from public.roles where slug = 'super_admin'); update public.faqs set question = 'From the old site?' where id = (select id from public.faqs limit 1)");
  await old.exec("insert into public.activity_logs(actor_id, action, entity) select id, 'test', 'faqs' from public.profiles");
  await aws.exec("insert into auth.users(email, encrypted_password) values ('boss@x.test','new'); update public.profiles set role_id = (select id from public.roles where slug = 'super_admin')");
  data = await dump(async (s: string, p: unknown[] = []) => (await old.query(s, p)).rows) as typeof data;
});
it("brings everything over, and leaves who can sign in here alone", async () => {
  const before = await one(aws, guards), me = await one(aws, "select id from auth.users"), done = await put(aws, data);
  expect(holdsPeople(data)).toBe(true); expect(done.kept).toBe(1); expect(await one(aws, guards)).toEqual(before);
  expect(await one(aws, "select count(*)::int as n from public.faqs where question = 'From the old site?'")).toEqual({ n: 1 });
  expect((await aws.query("select u.email, u.encrypted_password as pw, p.role_id is not null as staff from auth.users u join public.profiles p using (id) order by 1")).rows).toEqual([{ email: "boss@x.test", pw: "new", staff: true }, { email: "gone@x.test", pw: null, staff: false }]);
  expect(await one(aws, `select count(*)::int as n from public.activity_logs where action = 'test' and actor_id = '${me.id}'`)).toEqual({ n: 1 });
  await put(aws, data); expect(await one(aws, "select count(*)::int as n from auth.users")).toEqual({ n: 2 }); // again does no harm
});
it("changes nothing at all when one row does not fit, or when votes are here already", async () => {
  const bad = structuredClone(data), rows = bad.tables["public.events"]!.rows; rows[0] = JSON.stringify({ ...JSON.parse(rows[0]!), category_id: "00000000-0000-4000-8000-000000000001" });
  await expect(put(aws, bad)).rejects.toThrow(); expect(await one(aws, "select count(*)::int as n from auth.users")).toEqual({ n: 1 }); expect(await one(aws, "select count(*)::int as n from public.faqs where question = 'From the old site?'")).toEqual({ n: 0 });
  await aws.exec("set session authorization postgres; set session_replication_role = replica; insert into public.shirt_voters(poll_id, google_id, email, ballot_id) values (gen_random_uuid(), 'g', 'a@x.test', gen_random_uuid()); set session_replication_role = origin; set session authorization master");
  expect(await one(aws, "select count(*)::int as n from public.shirt_voters")).toEqual({ n: 1 }); await expect(put(aws, data)).rejects.toThrow(/already has rows/);
});
