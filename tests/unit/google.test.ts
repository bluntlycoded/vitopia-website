import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

describe("sessions opened with Google", () => {
  let pg: PGlite, n = 0; const id: Record<string, string> = {};
  const as = <T,>(role: string, sql: string, p: unknown[] = [], user = "") => pg.transaction(async (t) => {
    await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)", [JSON.stringify({ sub: user }), role]);
    return (await t.query<T>(sql, p)).rows;
  });
  const hash = () => (++n).toString(16).padStart(64, "0");
  const open = async (email: string, staff: boolean, campus: boolean, h = hash()) => [(await as<{ r: string }>("google_desk", "select app.google_open($1,$2,$3,$4) as r", [email, h, staff, campus]))[0]!.r, h] as const;
  const whose = async (h: string) => (await as<{ id: string | null }>("google_desk", "select app.google_session($1) as id", [h]))[0]!.id;
  beforeAll(async () => {
    pg = await PGlite.create(); await pg.exec("create schema if not exists app"); await pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8"));
    for (const f of readdirSync("supabase/migrations").sort()) await pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
    await pg.exec(readFileSync("supabase/seed.sql", "utf8"));
    for (const [email, role] of [["boss@vitap.ac.in", "super_admin"], ["left@vitap.ac.in", "media_admin"], ["boss@gmail.com", "super_admin"], ["player@gmail.com", null], ["student@vitapstudent.ac.in", null]] as const) {
      id[email] = (await pg.query<{ id: string }>("insert into auth.users(email) values ($1) returning id", [email])).rows[0]!.id;
      if (role) await pg.query("update public.profiles set role_id = (select id from public.roles where slug = $1) where id = $2", [role, id[email]]);
    }
    await pg.query("update public.profiles set is_active = false where id = $1", [id["left@vitap.ac.in"]]);
  });
  it("opens the dashboard only for campus accounts that a Super Admin added", async () => {
    const [r, h] = await open(" Boss@VITAP.ac.in", true, true); expect(r).toBe("ok"); expect(await whose(h)).toBe(id["boss@vitap.ac.in"]);
    for (const [email, campus, why] of [["nobody@vitap.ac.in", true, "unknown"], ["student@vitapstudent.ac.in", true, "unknown"], ["player@gmail.com", false, "unknown"], ["left@vitap.ac.in", true, "unknown"], ["boss@gmail.com", false, "domain"]] as const) { const [no, x] = await open(email, true, campus); expect(no, email).toBe(why); expect(await whose(x), email).toBeNull(); }
  });
  it("never lets an organiser in through the players' door with a private account", async () => {
    expect((await open("boss@gmail.com", false, false))[0]).toBe("domain"); expect((await open("left@vitap.ac.in", false, true))[0]).toBe("unknown");
    const player = async (e: string) => (await pg.query<{ p: boolean }>("select is_participant p from public.profiles where id = $1", [id[e]])).rows[0]!.p;
    expect(await player("player@gmail.com")).toBe(false); await open("boss@vitap.ac.in", false, true); expect(await player("boss@vitap.ac.in")).toBe(false);
    expect((await open("player@gmail.com", false, false))[0]).toBe("ok"); expect(await player("player@gmail.com")).toBe(true); // so thousands of players never fill the Users list
    expect((await open("first-time@gmail.com", false, false))[0]).toBe("new");
  });
  it("trusts the sign-in address, not the one shown in a profile", async () => {
    await pg.query("update public.profiles set email = 'boss@vitap.ac.in' where id = $1", [id["player@gmail.com"]]);
    const [, h] = await open("boss@vitap.ac.in", true, true); expect(await whose(h)).toBe(id["boss@vitap.ac.in"]);
  });
  it("ends when signed out, when its time is up, and with the account", async () => {
    const [, a] = await open("player@gmail.com", false, false), [, b] = await open("player@gmail.com", false, false), [, c] = await open("student@vitapstudent.ac.in", false, true);
    await as("google_desk", "select app.google_close($1)", [a]); expect(await whose(a)).toBeNull(); expect(await whose(b)).toBe(id["player@gmail.com"]);
    await pg.query("update public.google_sessions set expires_at = now() - interval '1 second' where token_hash = $1", [b]); expect(await whose(b)).toBeNull();
    await pg.query("delete from auth.users where id = $1", [id["student@vitapstudent.ac.in"]]); expect(await whose(c)).toBeNull();
  });
  it("is out of reach for everyone but the server", async () => {
    for (const role of ["anon", "authenticated", "vote_desk"]) for (const sql of ["select app.google_open('boss@vitap.ac.in', repeat('a', 64), true, true)", "select app.google_session(repeat('a', 64))", "select app.google_close(repeat('a', 64))", "select * from public.google_sessions", "insert into public.google_sessions values (repeat('a', 64), gen_random_uuid(), now(), now())"]) await expect(as(role, sql, [], id["boss@vitap.ac.in"]), `${role}: ${sql}`).rejects.toThrow(/permission denied/);
    for (const sql of ["select * from public.google_sessions", "select * from public.profiles", "select * from auth.users", "select app.cast_shirt_vote('x','x@vitap.ac.in','{}')"]) await expect(as("google_desk", sql), sql).rejects.toThrow(/permission denied/);
  });
});
