// The lock: whatever way in someone finds, only a Super Admin's change stays. And the requests that lead to one.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, expect, it } from "vitest";
import { claims, passAll } from "./claims";

let pg: PGlite;
const id: Record<string, string> = {}, STAFF = ["admin", "event_admin", "media_admin", "content_admin", "coordinator", "radio_coordinator"];
type Q = (sql: string, p?: unknown[]) => Promise<Record<string, any>[]>; // eslint-disable-line @typescript-eslint/no-explicit-any
const as = <T,>(who: string, fn: (q: Q) => Promise<T>) => pg.transaction(async (t) => {
    await passAll(t);
  await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', 'authenticated', true)", [claims({ role: "authenticated", userId: id[who]! })]);
  return fn(async (s, p) => (await t.query(s, p)).rows as never);
});
const root = async (sql: string, p: unknown[] = []) => (await pg.query<Record<string, any>>(sql, p)).rows; // eslint-disable-line @typescript-eslint/no-explicit-any
const LOCK = /A Super Admin has to approve this/;
const ask = (who: string, args = '["faqs"]', title = "A change") => as(who, async (q) => (await q("select app.ask_approval('deleteRecord', $1::text::jsonb, 'faqs:1', $2, '[]') as id", [args, title]))[0]!.id as string);

beforeAll(async () => {
  pg = await PGlite.create(); await pg.exec("create schema if not exists app"); await pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8"));
  for (const f of readdirSync("supabase/migrations").sort()) await pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  await pg.exec(readFileSync("supabase/seed.sql", "utf8"));
  for (const r of ["super_admin", "viewer", "player", "captain", ...STAFF]) { id[r] = (await root("insert into auth.users(email) values ($1) returning id", [`${r}@x.test`]))[0]!.id; await root("update public.profiles set role_id = (select id from public.roles where slug = $1) where id = $2", [r, id[r]]); }
});

it("lets only a Super Admin clear a log, and keeps who did it", async () => {
  const line = () => root("insert into public.activity_logs(actor_email, action, entity, summary) values ('x', 'update', 'faqs', 'A')"), n = async (t: string) => Number((await root(`select count(*) as n from public.${t}`))[0]!.n);
  await line(); await line(); await root("insert into public.sign_ins(door, how, outcome, who) values ('dashboard','password','in','a@b.test')"); const kept = await n("content_revisions");
  for (const who of ["viewer", "player", ...STAFF]) for (const w of ["changes", "sign-ins"]) await expect(as(who, (q) => q("select app.clear_log($1)", [w])), who).rejects.toThrow(); expect(await n("sign_ins")).toBe(1); expect(await n("activity_logs")).toBeGreaterThan(1);
  await expect(as("super_admin", (q) => q("select app.clear_log('profiles')"))).rejects.toThrow(/Choose which log/);
  for (const w of ["sign-ins", "changes", "changes"]) await as("super_admin", (q) => q("select app.clear_log($1)", [w])); // the second time there is nothing left to clear
  expect(await n("sign_ins")).toBe(0); const left = await root("select actor_email, action, summary from public.activity_logs order by created_at"); expect(left.map((r) => [r.actor_email, r.action])).toEqual([["super_admin@x.test", "clear"], ["super_admin@x.test", "clear"]]); expect(left[0]!.summary).toBe("the list of sign-ins (1 entry)");
  expect(await n("content_revisions")).toBe(kept); await root("delete from public.activity_logs");
});

it("logs sign-ins for Super Admins alone, and leaves out what is no address", async () => {
  const note = (typed: string, outcome: string) => pg.transaction(async (t) => { await t.query("set local role google_desk"); await t.query("select app.record_sign_in('dashboard','password',$1,$2)", [typed, outcome]); });
  await note(" ADMIN@x.test ", "in"); await note("player@x.test", "in"); await note("someone@else.test", "wrong"); await note("hunter2 secret", "wrong");
  expect((await as("super_admin", (q) => q("select who, outcome, user_id is not null as known from public.sign_ins order by id"))).map((r) => [r.who, r.outcome, r.known])).toEqual([["admin@x.test", "in", true], ["player@x.test", "no_access", true], ["someone@else.test", "wrong", false], ["", "wrong", false]]);
  for (const who of ["viewer", "player", ...STAFF]) expect(await as(who, (q) => q("select 1 from public.sign_ins")), who).toHaveLength(0);
  await expect(as("super_admin", (q) => q("select app.record_sign_in('dashboard','password','x@y.test','in')"))).rejects.toThrow(/permission denied/); for (const s of ["delete from public.sign_ins", "update public.sign_ins set who = ''"]) await expect(as("super_admin", (q) => q(s))).rejects.toThrow(/permission denied/);
  await root("update public.sign_ins set at = now() - interval '181 days' where who = ''"); for (let i = 0; i < 305; i++) await note(`g${i}@guess.test`, "wrong"); expect(Number((await root("select count(*) as n from public.sign_ins"))[0]!.n)).toBe(301); // one good sign-in, a flood stops at 300 failures, the old one is gone
});
it("covers every table that signed-in people can write to", async () => {
  const open = (await root("select distinct table_name as t from information_schema.role_table_grants where grantee = 'authenticated' and table_schema = 'public' and privilege_type in ('INSERT','UPDATE','DELETE') union select distinct table_name from information_schema.column_privileges where grantee = 'authenticated' and table_schema = 'public' and privilege_type in ('INSERT','UPDATE')")).map((r) => r.t).sort();
  const locked = (await root("select tgrelid::regclass::text as t from pg_trigger where tgname = 'needs_super'")).map((r) => r.t.replace("public.", ""));
  expect(open.length).toBeGreaterThan(15); expect(open.filter((t) => !locked.includes(t))).toEqual(["profiles"].filter((t) => open.includes(t))); // a person's own name
});
it("keeps no direct change by anyone below a Super Admin", async () => {
  const before = await root("select content_version from public.site_state");
  for (const [who, sql] of [["event_admin", "update public.events set venue = 'X'"], ["admin", "update public.events set venue = 'X'"], ["admin", "delete from public.faqs"], ["admin", "insert into public.faqs(question, answer) values ('a','b')"], ["content_admin", "update public.site_settings set value = '{}' where key = 'homepage'"],
    ["radio_coordinator", "insert into public.radio_updates(title, body, status) values ('a','b','published')"], ["event_admin", "insert into public.campuses(name) values ('Somewhere')"], ["event_admin", "insert into public.portal_emails(name) values ('@x.test')"], ["event_admin", "select app.open_sports_registration(true)"], ["event_admin", "select app.allow_any_email(false)"],
    ["content_admin", "select app.set_current_edition((select id from public.festival_editions where year = 2026))"]] as const) await expect(as(who, (q) => q(sql)), `${who}: ${sql}`).rejects.toThrow(LOCK);
  expect(await root("select content_version from public.site_state")).toEqual(before); expect(await root("select 1 from public.events where venue = 'X'")).toHaveLength(0); expect(await root("select 1 from public.activity_logs")).toHaveLength(0);
  await as("super_admin", (q) => q("update public.events set venue = 'Y' where slug = 'kabaddi-women-2026'")); expect(await root("select 1 from public.events where venue = 'Y'")).toHaveLength(1);
});
it("gives an Admin no Super Admin powers", async () => {
  expect(await as("admin", (q) => q("update public.site_settings set value = '{}' where key = 'general' returning 1"))).toHaveLength(0);
  for (const s of ["set_user_access(auth.uid(), 'super_admin', true)", "activate_theme('maya')", "open_shirt_poll(true, 'hoodie')", "settle_approval(gen_random_uuid(), true, '')"]) await expect(as("admin", (q) => q(`select app.${s}`)), s).rejects.toThrow(/Super Admin/);
  expect(await as("admin", (q) => q("select 1 from public.activity_logs"))).toHaveLength(0);
  const [p] = await root("select id from public.shirt_polls where is_current limit 1"), sees = async (who: string) => (await as(who, (q) => q("select app.can_see_shirt_counts($1) as s", [p!.id])))[0]!.s;
  await as("super_admin", (q) => q("select app.share_shirt_counts('{event_admin}')")); const [t] = await root("select id from public.shirt_polls where results_for <> '{}'");
  expect(t!.id === p!.id ? [await sees("event_admin"), await sees("admin"), await sees("viewer"), await sees("super_admin")] : null).toEqual([true, false, true, true]);
  await as("super_admin", (q) => q("select app.share_shirt_counts('{admin}')")); expect([await sees("event_admin"), await sees("admin")]).toEqual([false, true]);
});
it("lets each person see and take back only their own requests", async () => {
  const mine = await ask("event_admin"); expect(await ask("event_admin")).toBe(mine); const other = await ask("admin"); expect(other).not.toBe(mine); // pressed twice is one request
  const see = async (who: string) => (await as(who, (q) => q("select id from public.approvals"))).length;
  expect([await see("event_admin"), await see("admin"), await see("media_admin"), await see("viewer"), await see("super_admin")]).toEqual([1, 1, 0, 0, 2]);
  await expect(as("admin", (q) => q("select app.withdraw_approval($1)", [mine]))).rejects.toThrow(/already settled/); await as("event_admin", (q) => q("select app.withdraw_approval($1)", [mine]));
  await expect(as("super_admin", (q) => q("select app.settle_approval($1, true, '')", [mine]))).rejects.toThrow(/already settled/);
  for (const who of ["viewer", "player", "super_admin"]) await expect(ask(who), who).rejects.toThrow(/Not allowed/);
  for (const s of ["update public.approvals set status = 'approved'", "delete from public.approvals", "insert into public.approvals default values"]) for (const who of ["admin", "super_admin"]) await expect(as(who, (q) => q(s)), s).rejects.toThrow(/permission denied/);
});
it("settles a request once, records who did it, and forgets what it held", async () => {
  const [a] = await root("select id from public.approvals where status = 'waiting'"); for (const who of STAFF) await expect(as(who, (q) => q("select app.settle_approval($1, true, '')", [a!.id])), who).rejects.toThrow(/Super Admin/);
  await as("super_admin", (q) => q("select app.settle_approval($1, false, ' Not yet ')", [a!.id])); await expect(as("super_admin", (q) => q("select app.settle_approval($1, true, '')", [a!.id]))).rejects.toThrow(/already settled/);
  expect((await root("select status, note, args, settled_by from public.approvals where id = $1", [a!.id]))[0]).toEqual({ status: "declined", note: "Not yet", args: {}, settled_by: id.super_admin });
  expect(await as("super_admin", (q) => q("select 1 from public.activity_logs where entity = 'approvals'"))).toHaveLength(1); expect(await as("viewer", (q) => q("select 1 from public.activity_logs where entity = 'approvals'"))).toHaveLength(0);
});
it("stops at a hundred waiting requests", async () => { for (let i = 0; i < 100; i++) await ask("content_admin", `[${i}]`); await expect(ask("content_admin", "[100]")).rejects.toThrow(/100 changes waiting/); });
it("leaves players free, scanning immediate and the coordinator's decisions waiting", async () => {
  const boss = (s: string, p?: unknown[]) => as("super_admin", (q) => q(s, p));
  await boss("insert into public.campuses(name) values ('North')"); await boss("select app.open_sports_registration(true)"); await boss("select app.allow_any_email(true)");
  const [e] = await root("select e.id from public.events e join public.event_categories c on c.id = e.category_id where c.grouping = 'sports' and e.division = 'men' limit 1"), [c] = await root("select id from public.campuses where name = 'North'");
  await root("update public.events set status = 'published' where id = $1", [e!.id]); await root("update public.site_state set current_edition_id = (select edition_id from public.events where id = $1)", [e!.id]); await boss("select app.save_sport_settings($1, true, 1, 1)", [e!.id]); await root("insert into public.coordinator_events values ($1, $2)", [id.coordinator, e!.id]);
  // a player, and a player who also works on the dashboard, both register freely
  for (const who of ["player", "radio_coordinator"]) { await as(who, (q) => q("select app.save_member($1,'9876543210','2004-05-05','male','men',$2,'22BCE1','','',false)", [`Player ${who}`.replace("_", " "), c!.id])); await as(who, (q) => q("select app.add_my_campus($1)", [`University of ${who.replace("_", " ")}`])); }
  const entry = (await as("player", (q) => q("select app.enter_sport($1,'','') as id", [e!.id])))[0]!.id, own = (await as("radio_coordinator", (q) => q("select app.enter_sport($1,'','') as id", [e!.id])))[0]!.id;
  const check = "select app.check_member_id($1,true,'')", decide = "select app.decide_entry($1,'confirmed','')";
  await expect(as("coordinator", (q) => q(check, [id.player]))).rejects.toThrow(LOCK); await boss(check, [id.player]); await boss(check, [id.radio_coordinator]);
  await expect(as("coordinator", (q) => q(decide, [entry]))).rejects.toThrow(LOCK); expect(await root("select 1 from public.sport_tickets")).toHaveLength(0); await boss(decide, [entry]); await boss(decide, [own]);
  const [t] = await root("select id, code from public.sport_tickets where entry_id = $1", [entry]);
  expect((await as("coordinator", (q) => q("select app.scan_ticket($1) as r", [t!.code])))[0]!.r.result).toBe("valid"); expect((await root("select status from public.sport_tickets where id = $1", [t!.id]))[0]!.status).toBe("used");
  await expect(as("coordinator", (q) => q("select app.undo_scan($1)", [t!.id]))).rejects.toThrow(LOCK); await boss("select app.undo_scan($1)", [t!.id]);
  await expect(as("coordinator", (q) => q("select app.reissue_ticket($1)", [t!.id]))).rejects.toThrow(LOCK);
});
