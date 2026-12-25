// Runs the real migrations, policies and seed in an in-memory Postgres, then acts as each kind of visitor.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { resource, RESOURCES } from "@/lib/admin/resources";
import { claims } from "@/lib/database/claims";

let pg: PGlite;
const ids: Record<string, string> = {};
type Q = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>;
async function as<T>(who: string | null, fn: (q: Q) => Promise<T>): Promise<T> {
  return pg.transaction(async (t) => {
    await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)", ((role) => [claims({ role, userId: who ? ids[who]! : null }), role])(who ? "authenticated" : "anon"));
    return fn(async (s, p) => (await t.query(s, p)).rows as never);
  });
}
const activeTheme = async () => (await pg.query<{ slug: string }>("select t.slug from public.site_state s join public.themes t on t.id = s.active_theme_id")).rows[0]!.slug;
beforeAll(async () => {
  pg = await PGlite.create();
  await pg.exec("create schema if not exists app");
  await pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8"));
  for (const f of readdirSync("supabase/migrations").sort()) await pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  await pg.exec(readFileSync("supabase/seed.sql", "utf8"));
  for (const r of ["super_admin", "event_admin", "media_admin", "content_admin", "radio_coordinator", "none"]) {
    const { rows } = await pg.query<{ id: string }>("insert into auth.users(email, raw_user_meta_data) values ($1, $2) returning id", [`${r}@x.test`, { role: "super_admin", role_id: "x" }]);
    ids[r] = rows[0]!.id;
    if (r !== "none") await pg.query("update public.profiles set role_id = (select id from public.roles where slug = $1) where id = $2", [r, ids[r]]);
  }
});
describe("visitors", () => {
  it("cannot write anywhere", async () => { for (const r of RESOURCES) await expect(as(null, (q) => q(`delete from public.${r.table}`))).rejects.toThrow(/permission denied/); await expect(as(null, (q) => q("update public.site_state set theme_version = 9"))).rejects.toThrow(/permission denied/); });
  it("cannot call privileged functions", async () => { for (const f of ["activate_theme('maya')", "restore_previous_theme()", "reset_theme_config('maya')", "set_user_access(gen_random_uuid(), 'super_admin', true)"]) await expect(as(null, (q) => q(`select app.${f}`))).rejects.toThrow(/permission denied/); });
  it("cannot read drafts, people or logs", async () => {
    await pg.query("insert into public.faqs(question, answer, status) values ('Secret draft?', 'x', 'draft')");
    expect(await as(null, (q) => q("select 1 from public.faqs where question = 'Secret draft?'"))).toHaveLength(0);
    for (const t of ["profiles", "activity_logs", "content_revisions", "registration_clicks", "theme_history"]) await expect(as(null, (q) => q(`select * from public.${t}`))).rejects.toThrow(/permission denied/);
    await expect(as(null, (q) => q("select draft_config from public.theme_settings"))).rejects.toThrow(/permission denied/);
  });
  it("cannot learn a hidden artist's name, by any route", async () => {
    const { rows: [a] } = await pg.query<{ id: string; edition_id: string }>("insert into public.artists(edition_id, slug, name, bio, status, reveal_at) select id, 'hidden-star', 'Hidden Star', 'bio', 'published', now() + interval '1 day' from public.festival_editions where year = 2027 returning id, edition_id");
    await pg.query("insert into public.schedules(edition_id, title, starts_at, artist_id, status) values ($1, 'Hidden Star live', now(), $2, 'published')", [a!.edition_id, a!.id]);
    await expect(as(null, (q) => q("select * from public.artists"))).rejects.toThrow(/permission denied/);
    const seen = JSON.stringify([await as(null, (q) => q("select * from public.public_artists where id = $1", [a!.id])), await as(null, (q) => q("select * from public.public_schedules where artist_id = $1", [a!.id]))]);
    expect(seen).not.toMatch(/hidden.star/i); expect(seen).toMatch(/Artist to be revealed/);
    await pg.query("update public.artists set reveal_at = now() - interval '1 minute' where id = $1", [a!.id]);
    expect((await as(null, (q) => q<{ name: string }>("select name from public.public_artists where id = $1", [a!.id])))[0]!.name).toBe("Hidden Star");
  });
  it("can be counted without being identified", async () => { await as(null, (q) => q("select app.record_page_view('/sports','maya')")); await as(null, (q) => q("select app.record_page_view('/sports','maya')")); expect((await pg.query("select views from public.page_views where path = '/sports'")).rows).toEqual([{ views: 2 }]); });
});
describe("sign-up", () => {
  it("ignores any role a person claims for themselves", async () => { expect((await pg.query("select role_id from public.profiles where id = $1", [ids.none])).rows).toEqual([{ role_id: null }]); expect((await as("none", (q) => q<{ s: boolean }>("select app.is_staff() as s")))[0]!.s).toBe(false); });
  it("does not let anyone promote themselves", async () => { for (const who of ["none", "event_admin"]) { await expect(as(who, (q) => q("update public.profiles set role_id = (select id from public.roles where slug = 'super_admin') where id = auth.uid()"))).rejects.toThrow(/permission denied/); await expect(as(who, (q) => q("select app.set_user_access(auth.uid(), 'super_admin', true)"))).rejects.toThrow(/Super Admin/); } });
  it("gives people without a role nothing beyond public content", async () => { expect(await as("none", (q) => q("select 1 from public.faqs where status = 'draft'"))).toHaveLength(0); expect(await as("none", (q) => q("select 1 from public.artists"))).toHaveLength(0); });
});
describe("usernames", () => {
  it("find the right account, whatever the capitals, and nothing for a disabled or unknown one", async () => {
    await pg.query("update public.profiles set username = 'festlead' where id = $1", [ids.content_admin]);
    const find = async (u: string) => (await as(null, (q) => q<{ e: string | null }>("select app.sign_in_email($1) as e", [u])))[0]!.e;
    expect(await find("FestLead")).toBe("content_admin@x.test"); expect(await find("nobody")).toBeNull();
    await pg.query("update public.profiles set is_active = false where id = $1", [ids.content_admin]); expect(await find("festlead")).toBeNull();
    await pg.query("update public.profiles set is_active = true where id = $1", [ids.content_admin]);
  });
  it("cannot be read by visitors or claimed by staff", async () => {
    await expect(as(null, (q) => q("select username from public.profiles"))).rejects.toThrow(/permission denied/);
    await expect(as("event_admin", (q) => q("update public.profiles set username = 'boss' where id = auth.uid()"))).rejects.toThrow(/permission denied/);
  });
});
describe("roles", () => {
  const add = (who: string, table: string, cols: string, vals: string) => as(who, (q) => q(`insert into public.${table}(${cols}) values (${vals})`));
  it("event admins edit events but not FAQs", async () => { expect(await as("event_admin", (q) => q("update public.events set venue = 'Ground 1' where slug = 'kabaddi-women-2026' returning id"))).toHaveLength(1); await expect(add("event_admin", "faqs", "question, answer", "'a','b'")).rejects.toThrow(/row-level security/); });
  it("content admins edit FAQs but not events", async () => { await add("content_admin", "faqs", "question, answer", "'a','b'"); expect(await as("content_admin", (q) => q("update public.events set venue = 'X' returning id"))).toHaveLength(0); });
  it("only Super Admins change general settings", async () => { expect(await as("content_admin", (q) => q("update public.site_settings set value = '{}' where key = 'general' returning id"))).toHaveLength(0); expect(await as("content_admin", (q) => q("update public.site_settings set value = value || '{\"aboutTitle\":\"Hi\"}' where key = 'homepage' returning id"))).toHaveLength(1); });
  it("stops a disabled account at once", async () => { await as("super_admin", (q) => q("select app.set_user_access($1, 'media_admin', false)", [ids.media_admin])); expect((await as("media_admin", (q) => q<{ s: boolean }>("select app.is_staff() as s")))[0]!.s).toBe(false); });
  it("never removes the last Super Admin", async () => { await expect(as("super_admin", (q) => q("select app.set_user_access(auth.uid(), null, true)"))).rejects.toThrow(/at least one active Super Admin/); expect((await as("super_admin", (q) => q<{ s: boolean }>("select app.is_super() as s")))[0]!.s).toBe(true); });
  it("rejects registration links outside the portal, even from a Super Admin", async () => { await expect(as("super_admin", (q) => q("update public.registration_settings set url = 'https://evil.example/' where event_id is null"))).rejects.toThrow(/check constraint/); });
});
describe("themes", () => {
  it("only Super Admins switch, and it can be undone", async () => {
    await expect(as("event_admin", (q) => q("select app.activate_theme('maya')"))).rejects.toThrow(/Super Admin/); expect(await activeTheme()).toBe("rangverse");
    await as("super_admin", (q) => q("select app.activate_theme('maya')")); expect(await activeTheme()).toBe("maya");
    await as("super_admin", (q) => q("select app.restore_previous_theme()")); expect(await activeTheme()).toBe("rangverse");
  });
  it("leaves everything as it was when a switch fails", async () => { const before = (await pg.query("select * from public.site_state")).rows; await expect(as("super_admin", (q) => q("select app.activate_theme('nope')"))).rejects.toThrow(/Unknown/); expect((await pg.query("select * from public.site_state")).rows).toEqual(before); });
  it("keeps drafts private until they are published, then lets you go back", async () => {
    const live = async () => (await as(null, (q) => q<{ config: Record<string, unknown> }>("select config from public.theme_settings ts join public.themes t on t.id = ts.theme_id where t.slug = 'maya'")))[0]!.config;
    await as("super_admin", (q) => q("select app.save_theme_draft('maya', '{\"headingScale\":1.1}'::jsonb)")); expect(await live()).toEqual({});
    await as("super_admin", (q) => q("select app.publish_theme_draft('maya')")); expect(await live()).toEqual({ headingScale: 1.1 });
    const { rows: [h] } = await pg.query<{ id: string }>("select id from public.theme_history where action = 'customise' order by created_at desc limit 1");
    await as("super_admin", (q) => q("select app.restore_theme_config($1)", [h!.id])); expect(await live()).toEqual({});
  });
});
describe("audit and content", () => {
  it("logs who changed what, and nobody can rewrite it", async () => { expect((await pg.query("select 1 from public.activity_logs where actor_email = 'event_admin@x.test' and entity = 'events'")).rows.length).toBeGreaterThan(0); await expect(as("super_admin", (q) => q("delete from public.activity_logs"))).rejects.toThrow(/permission denied/); });
  it("bumps the content version so caches refresh", async () => { const v = async () => (await pg.query<{ v: number }>("select content_version::int as v from public.site_state")).rows[0]!.v; const a = await v(); await as("event_admin", (q) => q("update public.events set venue = 'Ground 2' where slug = 'kabaddi-women-2026'")); expect(await v()).toBe(a + 1); });
  it("has a column for every admin field", async () => { for (const r of RESOURCES) await pg.query(`select ${r.fields.map((f) => f.name).join(", ")} from public.${r.table} order by ${r.order} limit 1`); expect(resource("events")).toBeDefined(); });
  it("ships no invented 2027 content", async () => { const { rows: [e] } = await pg.query<{ id: string; dates_confirmed: boolean; starts_at: string | null }>("select id, dates_confirmed, starts_at from public.festival_editions where year = 2027"); expect(e).toMatchObject({ dates_confirmed: false, starts_at: null }); for (const t of ["events", "sponsors", "merchandise", "contacts", "teams"]) expect((await pg.query(`select 1 from public.${t} where edition_id = $1`, [e!.id])).rows).toHaveLength(0); });
  it("lets only content and media admins manage merchandise, and hides drafts", async () => {
    const add = (status: string) => (q: (s: string, p?: unknown[]) => Promise<unknown>) => q(`insert into public.merchandise(edition_id, name, status) select id, 'Test ${status}', '${status}' from public.festival_editions where year = 2027`);
    for (const role of [null, "event_admin"] as const) await expect(as(role, add("published"))).rejects.toThrow();
    await expect(as("media_admin", add("draft"))).rejects.toThrow(/row-level security/); // still disabled by the test above
    await pg.query("update public.profiles set is_active = true where id = $1", [ids.media_admin]); await as("media_admin", add("draft")); await as("content_admin", add("published"));
    expect(await as(null, (q) => q("select name from public.merchandise"))).toEqual([{ name: "Test published" }]);
    await pg.query("delete from public.merchandise");
  });
  it("turns row security on for every table", async () => expect((await pg.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")).rows).toEqual([]));
});
describe("the radio desk", () => {
  const add = (who: string, status: string) => as(who, (q) => q<{ published_at: Date | null }>("insert into public.radio_updates(title, body, status) values ('T', 'B', $1) returning published_at", [status]));
  it("lets radio coordinators and content admins publish, and stamps the time", async () => { for (const who of ["radio_coordinator", "content_admin"]) { expect((await add(who, "published"))[0]!.published_at).not.toBeNull(); expect((await add(who, "draft"))[0]!.published_at).toBeNull(); } });
  it("keeps everyone else out, and drafts away from visitors", async () => { for (const who of ["event_admin", "none"]) await expect(add(who, "published")).rejects.toThrow(/row-level security/); expect(await as(null, (q) => q("select 1 from public.radio_updates where status <> 'published'"))).toHaveLength(0); });
  it("gives a radio coordinator nothing else", async () => {
    await pg.query("insert into public.faqs(question, answer, status) values ('Another draft?', 'x', 'draft')");
    expect(await as("radio_coordinator", (q) => q("select 1 from public.faqs where status = 'draft'"))).toHaveLength(0);
    for (const t of ["artists", "activity_logs", "content_revisions", "page_views", "registration_clicks", "coordinator_events"]) expect(await as("radio_coordinator", (q) => q(`select 1 from public.${t}`)), t).toHaveLength(0);
    expect(await as("radio_coordinator", (q) => q("select 1 from public.profiles"))).toHaveLength(1); // their own
    for (const r of RESOURCES.filter((x) => x.key !== "radio")) expect(await as("radio_coordinator", (q) => q(`delete from public.${r.table} returning id`)), r.table).toHaveLength(0);
    await expect(as("radio_coordinator", (q) => q("select app.set_user_access(auth.uid(), 'super_admin', true)"))).rejects.toThrow(/Super Admin/);
  });
});
