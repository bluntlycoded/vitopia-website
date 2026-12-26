// Sports registration against the real migrations: who may do what, and what must be impossible.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { claims, passAll } from "./claims";
import { unlock } from "./unlock";

let pg: PGlite;
const id: Record<string, string> = {};
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
async function as(who: string | null, sql: string, params: unknown[] = []): Promise<Row[]> {
  return pg.transaction(async (t) => {
    await passAll(t);
    await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)", ((role) => [claims({ role, userId: who ? id[who]! : null }), role])(who ? "authenticated" : "anon"));
    return (await t.query<Row>(sql, params)).rows;
  });
}
const root = async (sql: string, p: unknown[] = []) => (await pg.query<Row>(sql, p)).rows;
const user = async (name: string, role?: string) => { id[name] = (await root("insert into auth.users(email) values ($1) returning id", [`${name}@x.test`]))[0]!.id; if (role) await root("update public.profiles set role_id = (select id from public.roles where slug = $1) where id = $2", [role, id[name]]); };
const details = (who: string, o: Partial<{ dob: string; gender: string; side: string; campus: string; guardian: boolean; name: string }> = {}) =>
  as(who, "select app.save_member($1,'9876543210',$2,$3,$4,$5,'22BCE1',$6,$7,$8)", [o.name ?? `Player ${who}`, o.dob ?? "2004-05-05", o.gender ?? "male", o.side ?? "men", id[o.campus ?? "north"], o.guardian ? "Parent" : "", o.guardian ? "9876500000" : "", !!o.guardian]);
const mine = async (who: string) => (await as(who, "select app.my_sports() as s"))[0]!.s as Row;
const team = async (who: string, sport: string, name: string) => (await as(who, "select app.enter_sport($1,$2,'') as id", [id[sport], name]))[0]!.id as string;
const join = async (who: string, e: string) => as(who, "select app.join_team($1)", [(await root("select join_code from public.sport_entries where id = $1", [e]))[0]!.join_code]);
const status = async (e: string) => (await root("select status from public.sport_entries where id = $1", [e]))[0]!.status;

beforeAll(async () => {
  pg = await PGlite.create();
  await pg.exec("create schema if not exists app"); await pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8"));
  for (const f of readdirSync("supabase/migrations").sort()) await pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  await pg.exec(readFileSync("supabase/seed.sql", "utf8")); await unlock(pg);
  await user("super", "super_admin"); await user("events", "event_admin"); await user("media", "media_admin"); await user("viewer", "viewer"); await user("kabaddi", "coordinator"); await user("chess", "coordinator");
  for (const p of ["a", "b", "c", "d", "e", "w", "w2", "far", "minor", "solo", "other", "stranger"]) await user(p);
  for (const c of ["north", "south"]) id[c] = (await as("events", "insert into public.campuses(name) values ($1) returning id", [c]))[0]!.id;
  const ev = async (key: string, title: string, division: string) => { id[key] = (await root("insert into public.events(edition_id, category_id, slug, title, participation, division, status) select (select current_edition_id from public.site_state), c.id, $1, $2, 'team', $3, 'published' from public.event_categories c where c.slug = 'team-sports' returning id", [`t-${key.toLowerCase()}`, title, division]))[0]!.id; };
  await ev("kabM", "Kabaddi (Men)", "men"); await ev("kabW", "Kabaddi (Women)", "women"); await ev("chessM", "Chess (Men)", "men");
});

it("any email address may register unless an admin limits it", async () => {
  const may = async (e: string) => (await as(null, "select app.may_register($1) as ok", [e]))[0]!.ok;
  expect([await may("anyone@gmail.com"), await may("x@y@z"), await may("")]).toEqual([true, false, false]);
  for (const w of ["a", "kabaddi", "media"]) await expect(as(w, "select app.allow_any_email(false)")).rejects.toThrow(/Not allowed/);
  await as("events", "select app.allow_any_email(false)");
});
it("only approved email addresses may register", async () => {
  const may = async (e: string) => (await as(null, "select app.may_register($1) as ok", [e]))[0]!.ok;
  expect(await may("a@x.test")).toBe(false); await as("events", "select app.open_sports_registration(true)"); await expect(details("a")).rejects.toThrow(/not approved/); await as("events", "select app.open_sports_registration(false)");
  await as("events", "insert into public.portal_emails(name) values ('one@y.test')"); expect([await may("ONE@y.test "), await may("two@y.test"), await may("a@x.test")]).toEqual([true, false, false]);
  await as("events", "insert into public.portal_emails(name) values ('@x.test')"); expect([await may("a@x.test"), await may("a@sub.x.test"), await may("a@evilx.test"), await may("@x.test@evil.test"), await may("")]).toEqual([true, false, false, false, false]);
  for (const w of ["a", "kabaddi", "media"]) { await expect(as(w, "insert into public.portal_emails(name) values ('@evil.test')")).rejects.toThrow(/row-level security/); expect(await as(w, "select 1 from public.portal_emails")).toHaveLength(0); }
  await expect(as(null, "select 1 from public.portal_emails")).rejects.toThrow(/permission denied/);
});
it("nothing can be entered until an Event Admin opens it", async () => {
  await expect(details("a")).rejects.toThrow(/not open/);
  for (const w of ["a", "kabaddi", "media"]) await expect(as(w, "select app.open_sports_registration(true)")).rejects.toThrow(/Not allowed/);
  await expect(as(null, "select app.open_sports_registration(true)")).rejects.toThrow(/permission denied/);
  await as("events", "select app.open_sports_registration(true)");
  await details("a"); await expect(team("a", "kabM", "Too Early")).rejects.toThrow(/not taking entries/);
  for (const [s, min, max] of [["kabM", 2, 3], ["kabW", 2, 3], ["chessM", 1, 1]]) await as("events", "select app.save_sport_settings($1,true,$2,$3)", [id[s as string], min, max]);
});
it("a member's details are checked", async () => {
  await expect(details("minor", { dob: "2010-01-01" })).rejects.toThrow(/under 18/);
  await details("minor", { dob: "2010-01-01", guardian: true });
  await expect(details("b", { gender: "male", side: "women" })).rejects.toThrow(/check constraint/);
  for (const p of ["b", "c", "d", "e", "solo", "kabaddi"]) await details(p);
  for (const p of ["w", "w2"]) await details(p, { gender: "female", side: "women" });
  await details("far", { campus: "south" }); await details("other", { gender: "other", side: "women" });
});
describe("teams", () => {
  let t1: string, t2: string, tw: string;
  it("are one campus, one side, one team per sport, with unique names", async () => {
    t1 = await team("a", "kabM", "Thunder"); tw = await team("w", "kabW", "Thunder"); // same name is fine in another sport
    await expect(team("b", "kabM", " thunder ")).rejects.toThrow(/already has that name/);
    await expect(team("w2", "kabM", "Wrong Side")).rejects.toThrow(/men's event/); await expect(team("b", "kabW", "Wrong Side")).rejects.toThrow(/women's event/);
    await expect(join("far", t1)).rejects.toThrow(/another campus/); await expect(join("w2", t1)).rejects.toThrow(/men's event/);
    await expect(as("a", "select app.submit_team($1,'')", [t1])).rejects.toThrow(/need 2 players/);
    await join("b", t1); t2 = await team("c", "kabM", "Second");
    await expect(join("b", t2)).rejects.toThrow(/already in a team/); await expect(team("b", "kabM", "Third")).rejects.toThrow(/already have an entry/);
    await expect(details("a", { campus: "south" })).rejects.toThrow(/campus are fixed/);
  });
  it("invite quietly, and nobody is added without agreeing", async () => {
    for (const mail of ["d@x.test", "far@x.test", "w2@x.test", "nobody@x.test"]) await as("a", "select app.invite_to_team($1,$2)", [t1, mail]); // the same answer each time
    expect(await root("select 1 from public.sport_entry_members where state = 'invited'")).toHaveLength(1);
    await expect(as("b", "select app.invite_to_team($1,'e@x.test')", [t1])).rejects.toThrow(/Not allowed/);
    const seen = (await mine("d")).entries[0]; expect(seen.state).toBe("invited"); expect(seen.code).toBeNull();
    await as("d", "select app.answer_invite($1,true)", [t1]); await expect(join("e", t1)).rejects.toThrow(/full/);
  });
  it("lock once sent, and only the captain can manage them", async () => {
    await expect(as("b", "select app.submit_team($1,'')", [t1])).rejects.toThrow(/Not allowed/);
    await expect(as("b", "select app.remove_from_team($1,$2)", [t1, id.d])).rejects.toThrow(/Not allowed/);
    await as("a", "select app.submit_team($1,'PAY-1')", [t1]);
    await expect(as("b", "select app.remove_from_team($1,$2)", [t1, id.b])).rejects.toThrow(/locked/);
    await expect(details("b", { name: "Someone Else" })).rejects.toThrow(/fixed now/);
    await expect(as("a", "select app.delete_member()")).rejects.toThrow(/withdraw/);
  });
  it("coordinators see and decide only their own sports", async () => {
    await as("super", "select app.set_coordinator_sports($1,$2::uuid[])", [id.kabaddi, [id.kabM]]); await as("super", "select app.set_coordinator_sports($1,$2::uuid[])", [id.chess, [id.chessM]]);
    for (const w of ["events", "kabaddi", "a"]) await expect(as(w, "select app.set_coordinator_sports($1,$2::uuid[])", [id.chess, [id.kabM]])).rejects.toThrow(/Super Admin/);
    await expect(as("super", "select app.set_coordinator_sports($1,$2::uuid[])", [id.a, [id.kabM]])).rejects.toThrow(/Coordinator role/);
    expect((await as("kabaddi", "select name from public.sport_entries")).map((r) => r.name)).toEqual(["Thunder"]); // the unsent team stays private
    expect(await as("kabaddi", "select 1 from public.sport_members where user_id <> $1", [id.kabaddi])).toHaveLength(3);
    for (const w of ["chess", "media", "a", "stranger"]) { expect(await as(w, "select 1 from public.sport_entries")).toHaveLength(0); expect(await as(w, "select 1 from public.sport_members where user_id <> $1", [id[w]])).toHaveLength(0); await expect(as(w, "select app.decide_entry($1,'confirmed','')", [t1])).rejects.toThrow(/Not allowed/); await expect(as(w, "select app.check_member_id($1,true,'')", [id.a])).rejects.toThrow(/Not allowed/); }
  });
  it("confirm only after every ID is checked, and then each player has a ticket", async () => {
    await expect(as("kabaddi", "select app.decide_entry($1,'confirmed','')", [t1])).rejects.toThrow(/every player's ID/);
    await expect(as("kabaddi", "select app.check_member_id($1,false,'')", [id.b])).rejects.toThrow(/does not match/);
    await as("kabaddi", "select app.check_member_id($1,false,'Name differs')", [id.b]); await details("b", { name: "Corrected Name" });
    for (const p of ["a", "b", "d"]) await as("kabaddi", "select app.check_member_id($1,true,'')", [id[p]]);
    expect(await root("select 1 from public.sport_tickets")).toHaveLength(0);
    await as("kabaddi", "select app.decide_entry($1,'confirmed','')", [t1]);
    const codes = await root("select code from public.sport_tickets"); expect(new Set(codes.map((r) => r.code)).size).toBe(3); for (const c of codes) expect(c.code).toMatch(/^([0-9A-F]{4}-){3}[0-9A-F]{4}$/);
    await expect(as("kabaddi", "select app.decide_entry($1,'confirmed','')", [t1])).rejects.toThrow(/already changed/);
  });
  it("a ticket works once, for the right coordinator, and its code stays secret", async () => {
    const code = (await mine("a")).entries[0].ticket.code as string, scan = async (w: string, c = code) => (await as(w, "select app.scan_ticket($1) as r", [c]))[0]!.r as Row;
    for (const w of ["kabaddi", "super", "a"]) await expect(as(w, "select code from public.sport_tickets")).rejects.toThrow(/permission denied/);
    expect(JSON.stringify(await mine("b"))).not.toContain(code);
    await expect(scan("a")).rejects.toThrow(/Not allowed/); await expect(scan("media")).rejects.toThrow(/Not allowed/);
    expect((await scan("chess")).result).toBe("invalid"); expect((await scan("chess")).name).toBeUndefined(); expect((await scan("kabaddi", "FFFF")).result).toBe("invalid");
    const first = await scan("kabaddi", `VITOPIA:${code.toLowerCase()}`); expect(first).toMatchObject({ result: "valid", team: "Thunder", sport: "Kabaddi (Men)" });
    expect((await scan("kabaddi")).result).toBe("used");
    await expect(as("kabaddi", "select app.decide_entry($1,'cancelled','No show')", [t1])).rejects.toThrow(/already checked in/);
    await expect(as("chess", "select app.undo_scan($1)", [first.ticket])).rejects.toThrow(/Not allowed/);
    await as("kabaddi", "select app.undo_scan($1)", [first.ticket]);
    await as("kabaddi", "select app.reissue_ticket($1)", [first.ticket]); expect((await scan("kabaddi")).result).toBe("invalid"); // the old picture stops working
    const again = (await mine("a")).entries[0].ticket.code; expect(again).not.toBe(code);
    await as("kabaddi", "select app.decide_entry($1,'cancelled','Venue clash')", [t1]); expect((await scan("kabaddi", again)).result).toBe("invalid"); expect(await status(t1)).toBe("cancelled");
    await team("b", "kabM", "Fresh Start"); // cancelled players are free again
  });
  it("nobody decides on an entry they play in", async () => {
    await join("kabaddi", t2); await as("c", "select app.submit_team($1,'')", [t2]);
    await expect(as("kabaddi", "select app.decide_entry($1,'rejected','because')", [t2])).rejects.toThrow(/You are playing/); await expect(as("kabaddi", "select app.check_member_id($1,true,'')", [id.kabaddi])).rejects.toThrow(/own ID/);
    await as("events", "select app.decide_entry($1,'returned','Add a player')", [t2]); expect(await status(t2)).toBe("forming");
    await as("c", "select app.withdraw_entry($1)", [t2]); expect(await status(t2)).toBe("withdrawn"); expect(await status(tw)).toBe("forming");
  });
});
it("solo sports go straight to the coordinator", async () => { const e = await team("solo", "chessM", ""); expect(await status(e)).toBe("submitted"); await expect(as("events", "select app.save_sport_settings($1,true,2,3)", [id.chessM])).rejects.toThrow(/solo and team/); });
it("losing the role or the account stops everything at once", async () => {
  await root("update public.profiles set is_active = false where id = $1", [id.chess]); await expect(as("chess", "select app.scan_ticket('X')")).rejects.toThrow(/Not allowed/); expect(await as("chess", "select 1 from public.sport_entries")).toHaveLength(0);
});
it("tables cannot be written directly, even by organisers", async () => {
  for (const w of [null, "a", "kabaddi", "super"]) for (const t of ["sports_registration", "sport_settings", "coordinator_events", "sport_members", "sport_entries", "sport_entry_members", "sport_tickets"]) await expect(as(w, `delete from public.${t}`)).rejects.toThrow(/permission denied/);
  for (const t of ["sport_members", "sport_entries", "sport_tickets", "coordinator_events"]) await expect(as(null, `select * from public.${t}`)).rejects.toThrow(/permission denied/);
  for (const f of ["add_to_team(null,null)", "short_code(1)", "me_as_member()", "lock_entry(gen_random_uuid())"]) await expect(as("a", `select app.${f}`)).rejects.toThrow(/permission denied/);
});
it("a coordinator gets nothing else in the dashboard", async () => {
  await root("insert into public.faqs(question, answer, status) values ('Hidden draft?', 'x', 'draft')");
  expect(await as("kabaddi", "select 1 from public.faqs where status = 'draft'")).toHaveLength(0); expect(await as("kabaddi", "select 1 from public.profiles")).toHaveLength(1); expect(await as("media", "select 1 from public.profiles where role_id is null")).toHaveLength(0);
  expect(await as("kabaddi", "update public.events set title = 'x' returning 1")).toHaveLength(0);
});
it("one DigiLocker account verifies one person", async () => {
  await expect(as("e", "select app.record_digilocker('ref1','E Verified','2004-05-05','male')")).rejects.toThrow(/permission denied/); // nobody can vouch for themselves
  const vouch = (who: string, sql: string) => pg.transaction(async (t) => { await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', 'google_desk', true)", [claims({ role: "google_desk", userId: id[who]! })]); await t.query(sql); });
  await vouch("e", "select app.record_digilocker('ref1','E Verified','2004-05-05','male')"); expect((await mine("e")).member.digilocker_ref).toBeUndefined(); expect((await mine("e")).member.full_name).toBe("E Verified");
  await expect(vouch("solo", "select app.record_digilocker('ref1','X Y','2004-05-05','male')")).rejects.toThrow(/another registration/); await expect(vouch("solo", "select app.record_digilocker('ref2','X Y','2004-05-05','female')")).rejects.toThrow(/different gender/);
});
it("someone already registered keeps their access when an approval is removed", async () => { await as("events", "delete from public.portal_emails where name = '@x.test'"); expect((await as(null, "select app.may_register('a@x.test') as a, app.may_register('stranger@x.test') as b"))[0]).toEqual({ a: true, b: false }); });
it("a player can add a university, which stays off the public list until an admin accepts it", async () => {
  const add = async (w: string, n: string) => (await as(w, "select app.add_my_campus($1) as id", [n]))[0]!.id;
  const x = await add("a", "  Example   State University "); expect(await add("b", "example state university")).toBe(x);
  expect(await as(null, "select 1 from public.campuses where id = $1", [x])).toHaveLength(0); expect(await as("a", "select 1 from public.campuses where id = $1", [x])).toHaveLength(0);
  for (const n of ["ab", "1234", "see www.spam.test", "<b>University</b>"]) await expect(add("a", n)).rejects.toThrow(/full name/);
  await add("a", "Second University"); await add("a", "Third University"); await expect(add("a", "Fourth University")).rejects.toThrow(/several/);
  await expect(as("a", "insert into public.campuses(name) values ('Direct')")).rejects.toThrow(/row-level security/); await expect(as("a", "select app.merge_campus($1,$2)", [x, id.north])).rejects.toThrow(/Not allowed/);
  await as("events", "select app.merge_campus($1,$2)", [x, id.north]); expect(await as("events", "select 1 from public.campuses where id = $1", [x])).toHaveLength(0);
  await as("events", "update public.campuses set is_active = false where name = 'Second University'"); await expect(add("b", "Second University")).rejects.toThrow(/not taking part/);
});
it("a member can remove their details", async () => { await as("other", "select app.delete_member()"); expect((await mine("other")).member).toBeNull(); });
it("a viewer gets the right totals and no player's details", async () => {
  const right = await root("select e.event_id as id, count(*)::int as n from public.sport_entries e where status in ('submitted','confirmed') group by 1 union all select campus_id, count(*)::int from public.sport_members group by 1 order by 1"), totals = (w: string) => as(w, "select id, n from app.sports_numbers() order by 1");
  expect(right.length).toBeGreaterThan(2); for (const w of ["viewer", "events", "super"]) expect(await totals(w), w).toEqual(right);
  for (const w of ["media", "kabaddi", "a"]) expect(await totals(w), w).toHaveLength(0); await expect(as(null, "select * from app.sports_numbers()")).rejects.toThrow(/permission denied/);
  for (const t of ["sport_members", "sport_entries", "sport_entry_members", "portal_emails"]) { expect(await as("viewer", `select 1 from public.${t}`), t).toHaveLength(0); expect((await root(`select 1 from public.${t}`)).length, t).toBeGreaterThan(0); }
  expect(await as("viewer", "select id from public.sport_tickets")).toHaveLength(0);
});
it("a viewer cannot decide, check or scan anything", async () => {
  const [e] = await root("select id from public.sport_entries where status in ('submitted','confirmed') limit 1"), [k] = await root("select id, code, member_id from public.sport_tickets limit 1"), whole = async () => root("select (select md5(string_agg(x::text, '|' order by x::text)) from public.sport_entries x) as e, (select md5(string_agg(x::text, '|' order by x::text)) from public.sport_tickets x) as t, (select md5(string_agg(x::text, '|' order by x::text)) from public.sport_members x) as m");
  expect([e, k].every(Boolean)).toBe(true); const before = await whole();
  for (const [f, p] of [["decide_entry($1,'cancelled','because')", e!.id], ["reissue_ticket($1)", k!.id], ["undo_scan($1)", k!.id], ["check_member_id($1,true,'')", k!.member_id], ["scan_ticket($1)", k!.code]]) await expect(as("viewer", `select app.${f}`, [p]), f).rejects.toThrow(/Not allowed/);
  expect(await whole()).toEqual(before);
});
