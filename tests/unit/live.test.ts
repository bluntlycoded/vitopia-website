// The live tracker: each role gets the numbers of its own part and no others, and the vote's results only where a Super Admin shared them.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { textOf, type Query } from "@/lib/database/query";
import type { Role } from "@/lib/auth/permissions";
import { claims, passAll } from "./claims";
import { unlock } from "./unlock";
const S = vi.hoisted(() => ({ pg: null as unknown as PGlite, claims: null as unknown as (s: { role: string; userId: string | null }) => string }));
vi.mock("@/lib/env", () => ({ env: {}, backend: () => "local" }));
vi.mock("@/lib/database/client", () => { const tx = <T,>(role: string, userId: string | null, fn: (sql: (q: Query, p?: unknown[]) => Promise<unknown[]>) => Promise<T>) => S.pg.transaction(async (t) => { await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)", [S.claims({ role, userId }), role]); return fn(async (q, p = []) => (await t.query(textOf(q), p)).rows); });
  return { asUser: (id: string, fn: never) => tx("authenticated", id, fn), asPublic: (fn: never) => tx("anon", null, fn) }; });
import { liveFor, turnLine } from "@/lib/admin/live";

const id: Record<string, string> = {}, ROLES: Role[] = ["super_admin", "admin", "event_admin", "media_admin", "content_admin", "viewer", "coordinator", "radio_coordinator"], root = async <T = { id: string },>(s: string, p: unknown[] = []) => (await S.pg.query<T>(s, p)).rows;
const live = (role: Role) => liveFor({ id: id[role]!, role }), boss = (s: string) => S.pg.transaction(async (t) => { await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', 'authenticated', true)", [claims({ role: "authenticated", userId: id.super_admin! })]); await t.query(s); });
const hoodies: string[] = [];
beforeAll(async () => {
  S.claims = claims; S.pg = await PGlite.create(); await S.pg.exec("create schema if not exists app"); await S.pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8"));
  for (const f of readdirSync("supabase/migrations").sort()) await S.pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8")); await S.pg.exec(readFileSync("supabase/seed.sql", "utf8")); await unlock(S.pg);
  for (const r of [...ROLES, "none", "p1", "p2"]) { id[r] = (await root("insert into auth.users(email) values ($1) returning id", [`${r}@x.test`]))[0]!.id; await root("update public.profiles set role_id = (select id from public.roles where slug = $1) where id = $2", [r, id[r]]); }
  await passAll(S.pg);
  const m = (await root("insert into public.media(path, url, mime) values ('a.webp','/media/a.webp','image/webp') returning id"))[0]!.id;
  for (let i = 0; i < 3; i++) hoodies.push((await root("insert into public.shirt_designs(kind, title, reg_no, front_id, status) values ('hoodie',$1,$2,$3,'published') returning id", [`Hoodie ${i}`, `24BCE700${i}`, m]))[0]!.id);
  await boss("select app.new_shirt_round('Round one', 'hoodie')"); await boss("select app.open_shirt_poll(true, 'hoodie')");
  for (const [who, order, outs] of [["a@vitapstudent.ac.in", [0, 1, 2], [1, 2]], ["b@vitap.ac.in", [0, 1, 2], [1, 2]], ["c.26bce7001@vitapstudent.ac.in", [0, 1, 2], [0, 1]]] as [string, number[], number[]][]) { const l = (x: number[]) => `{${x.map((i) => hoodies[i]).join(",")}}`;
    const r = await S.pg.transaction(async (t) => { await t.query("select set_config('role', 'vote_desk', true)"); return (await t.query<{ r: string }>("select app.cast_shirt_fights($1,$2,$3::text::uuid[],$4::text::uuid[],'hoodie') as r", [who, who, l(order), l(outs)])).rows[0]!.r; }); expect(r).toBe("counted"); }
  await root("insert into public.page_views(day, path, theme_slug, views) values ((now() at time zone 'Asia/Kolkata')::date, '/', 'maya', 40), ((now() at time zone 'Asia/Kolkata')::date, '/sports', 'maya', 2), ((now() at time zone 'Asia/Kolkata')::date - 1, '/', 'maya', 7)");
});
const hoodie = async (r: Role) => (await live(r)).votes.find((v) => v.kind === "hoodie");

describe("the live tracker", () => {
  it("gives each role its own parts", async () => {
    const parts = async (r: Role) => { const d = await live(r); return Object.entries({ site: d.site, votes: d.votes.length > 0, visits: d.visits, clicks: d.clicks, entries: d.entries, requests: d.requests, radio: d.radio, server: d.server }).filter(([, v]) => v).map(([k]) => k); };
    expect(await parts("super_admin")).toEqual(["site", "votes", "visits", "clicks", "entries", "requests", "radio", "server"]); expect(await parts("admin")).toEqual(["site", "votes", "visits", "clicks", "entries", "requests", "radio"]);
    expect(await parts("event_admin")).toEqual(["site", "votes", "visits", "clicks", "entries", "requests"]); expect(await parts("media_admin")).toEqual(["site", "votes", "visits", "clicks", "requests"]); expect(await parts("content_admin")).toEqual(["site", "votes", "visits", "clicks", "requests", "radio"]);
    expect(await parts("viewer")).toEqual(["site", "votes", "visits", "clicks", "entries", "radio"]); expect(await parts("coordinator")).toEqual(["entries"]); expect(await parts("radio_coordinator")).toEqual(["requests", "radio"]); // the vote is not open to them, on the dashboard either
  });
  it("shows the vote's results only to Super Admins, Viewers and the roles they were shared with, from that moment", async () => {
    for (const r of ["super_admin", "viewer"] as const) { const c = (await hoodie(r))!.counts!; expect(c).toMatchObject({ voters: 3, students: 2, staff: 1 }); expect(c.duel).toBe(true); expect(c.rows.map((x) => [x.title, x.top])).toEqual([["Hoodie 0", 2], ["Hoodie 2", 1], ["Hoodie 1", 0]]); }
    for (const r of ["admin", "event_admin", "media_admin", "content_admin"] as const) expect((await hoodie(r))!.counts, r).toBeNull();
    await boss("select app.share_shirt_counts('{media_admin}', 'hoodie')"); expect((await hoodie("media_admin"))!.counts!.voters).toBe(3); expect((await hoodie("event_admin"))!.counts).toBeNull(); expect((await live("media_admin")).votes.find((v) => v.kind === "tshirt")!.counts).toBeNull(); // each vote is shared on its own
    await boss("select app.share_shirt_counts('{}', 'hoodie')"); expect((await hoodie("media_admin"))!.counts).toBeNull();
  });
  it("names nobody: no voter, no address, no student's registration number", async () => { const all = JSON.stringify(await live("super_admin")); expect(all).not.toMatch(/@|24BCE|vitapstudent/i); });
  it("counts page views by the day in India", async () => { const v = (await live("content_admin")).visits!; expect([v.today, v.yesterday, v.week.length, v.week.at(-1)!.n]).toEqual([42, 7, 7, 42]); expect(v.pages).toEqual([{ k: "/", n: 40 }, { k: "/sports", n: 2 }]); });
  it("gives someone without a role nothing", async () => { const d = await liveFor({ id: id.none!, role: "coordinator" }); expect(d.entries).toMatchObject({ total: 0, rows: [] }); expect(d.votes).toEqual([]); }); // even if the server were wrong about the role, the database is not
  it("says whose turn it is", () => {
    const on = (h: number, m = 0) => `2026-12-31T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00.000Z`, turns = { on: true, turns: [{ batch: 26, opens: on(5, 30), closes: on(6, 30) }, { batch: 25, opens: on(7), closes: on(8) }, { batch: null, opens: on(11, 30), closes: on(12, 30) }] }, say = (iso: string) => turnLine(turns, Date.parse(iso))?.replace(/\s/g, " ");
    expect(say(on(4))).toMatch(/^Next: batch 26, from 11:00 am$/i); expect(say(on(6))).toMatch(/^Batch 26 voting now, until 12:00 pm$/i); expect(say(on(6, 45))).toMatch(/^Next: batch 25, from 12:30 pm$/i); expect(say(on(12))).toMatch(/^Other batches voting now, until 6:00 pm$/i); expect(say(on(13))).toBe("Every batch has had its time"); expect(turnLine({ ...turns, on: false }, Date.now())).toBeNull(); expect(turnLine(null, Date.now())).toBeNull();
  });
});
