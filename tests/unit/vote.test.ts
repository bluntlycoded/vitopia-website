import { readdirSync, readFileSync } from "node:fs";
import { generateKeyPairSync, createSign, type KeyObject } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readGoogle, seal, unseal } from "@/lib/vote/token";
import type { Shape } from "@/components/vote/fit";
import shapes from "@/lib/vote/shapes.json";
import { shapeFor, withShape } from "@/lib/vote/shapes";
import { claims, passAll } from "./claims";
import { unlock } from "./unlock";

describe("a voter's cookie", () => {
  const S = "s".repeat(40);
  it("opens only with the same secret and use, before it expires, untouched", () => {
    const t = seal(S, "voter", { id: "1" }, 60, 1_000_000);
    expect(unseal(S, "voter", t, 1_000_000)).toEqual({ id: "1" });
    expect(unseal(S, "voter", t, 1_000_000 + 61_000)).toBeNull();
    expect(unseal("x".repeat(40), "voter", t, 1_000_000)).toBeNull(); expect(unseal(S, "nonce", t, 1_000_000)).toBeNull();
    const [b, s] = t.split("."), other = Buffer.from(JSON.stringify([{ id: "2" }, 9e9])).toString("base64url");
    for (const bad of [undefined, "", b, `${b}.`, `.${s}`, `${other}.${s}`, `${b}.${s}.x`, `${b}.${s!.slice(0, -2)}`, "x".repeat(3000)]) expect(unseal(S, "voter", bad, 1_000_000)).toBeNull();
  });
});

describe("Google's answer", () => {
  const real = generateKeyPairSync("rsa", { modulusLength: 2048 }), fake = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const now = 1_800_000_000_000, s = now / 1000, b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const good = { iss: "https://accounts.google.com", aud: "ours", azp: "ours", sub: "1234", email: "Asha.21BCE@vitapstudent.ac.in", email_verified: true, hd: "vitapstudent.ac.in", nonce: "n", iat: s - 5, exp: s + 3600 };
  const sign = (claims: object, key: KeyObject = real.privateKey, head: object = { alg: "RS256", kid: "k" }) => { const body = `${b64(head)}.${b64(claims)}`; return `${body}.${createSign("RSA-SHA256").update(body).sign(key).toString("base64url")}`; };
  const read = (jwt: string, nonce = "n", anyone = false) => readGoogle(jwt, { client: "ours", nonce, now, anyone, key: async (k) => (k === "k" ? (real.publicKey.export({ format: "jwk" }) as JsonWebKey) : undefined) });
  it("lets both campus domains in", async () => {
    expect(await read(sign(good))).toEqual({ id: "1234", email: "asha.21bce@vitapstudent.ac.in" });
    expect(await read(sign({ ...good, email: "dean@vitap.ac.in", hd: "vitap.ac.in" }))).toMatchObject({ email: "dean@vitap.ac.in" });
  });
  it("refuses forgeries and answers meant for someone else", async () => {
    const [h, , sig] = sign(good).split(".");
    for (const t of [sign(good, fake.privateKey), sign(good, real.privateKey, { alg: "none", kid: "k" }), sign(good, real.privateKey, { alg: "HS256", kid: "k" }), sign(good, real.privateKey, { alg: "RS256", kid: "other" }), `${h}.${b64({ ...good, sub: "9" })}.${sig}`, `${b64({ alg: "none" })}.${b64(good)}.`, "", "a.b.c", "x".repeat(9000)]) expect(await read(t)).toBe("google");
    for (const c of [{ iss: "https://evil.test" }, { aud: "another-app" }, { azp: "another-app" }, { nonce: "old" }, { exp: s - 60 }, { iat: s - 4000 }, { iat: s + 600 }, { sub: "" }, { email: undefined }]) expect(await read(sign({ ...good, ...c })), JSON.stringify(c)).toBe("google");
    expect(await read(sign({ ...good, nonce: "" }), "")).toBe("google");
  });
  it("refuses every account the campus does not run", async () => {
    for (const c of [{ email: "a@gmail.com" }, { email: "a@vitap.ac.in.evil.test" }, { email: "a@x.vitap.ac.in" }, { email: "a@vit.ac.in" }, { email_verified: false }, { email_verified: "true" }, { hd: undefined }, { hd: "" }]) expect(await read(sign({ ...good, ...c })), JSON.stringify(c)).toBe("domain");
  });
  it("lets sports players in with any address that Google itself looks after", async () => {
    for (const c of [{}, { email: "Player@gmail.com", hd: undefined }, { email: "p@another-university.edu", hd: "another-university.edu" }]) expect(await read(sign({ ...good, ...c }), "n", true), JSON.stringify(c)).toMatchObject({ id: "1234" });
    for (const c of [{ email: "p@another-university.edu", hd: undefined }, { email: "p@gmail.com.evil.test", hd: undefined }, { email: "a@b@gmail.com", hd: undefined }, { email: "p@gmail.com", hd: undefined, email_verified: false }]) expect(await read(sign({ ...good, ...c }), "n", true), JSON.stringify(c)).toBe("domain");
    expect(await read(sign({ ...good, aud: "another-app" }), "n", true)).toBe("google"); expect(await read(sign(good, fake.privateKey), "n", true)).toBe("google");
  });
});

describe("the vote", () => {
  let pg: PGlite; const who: Record<string, string> = {}, d: string[] = [], h: string[] = [];
  type Q = <T = Record<string, unknown>>(sql: string, p?: unknown[]) => Promise<T[]>;
  const as = <T,>(role: string, fn: (q: Q) => Promise<T>) => pg.transaction(async (t) => {
    await passAll(t);
    await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)", ((r) => [claims({ role: r, userId: who[role] ?? null }), r])(who[role] ? "authenticated" : role));
    return fn(async (s, p) => (await t.query(s, p)).rows as never);
  });
  const vote = async (id: string, email: string, picks: readonly (string | undefined)[], kind = "tshirt") => (await as("vote_desk", (q) => q<{ r: string }>("select app.cast_shirt_vote($1,$2,$3::text::uuid[],$4) as r", [id, email, `{${picks.join(",")}}`, kind])))[0]!.r;
  const boss = (sql: string, p?: unknown[]) => as("super_admin", (q) => q(sql, p));
  const count = async (t: string) => (await pg.query<{ n: number }>(`select count(*)::int n from public.${t}`)).rows[0]!.n;
  beforeAll(async () => {
    pg = await PGlite.create(); await pg.exec("create schema if not exists app"); await pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8"));
    for (const f of readdirSync("supabase/migrations").sort()) await pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
    await pg.exec(readFileSync("supabase/seed.sql", "utf8")); await unlock(pg);
    for (const r of ["super_admin", "media_admin", "event_admin", "viewer", "radio_coordinator", "none"]) { who[r] = (await pg.query<{ id: string }>("insert into auth.users(email) values ($1) returning id", [`${r}@x.test`])).rows[0]!.id; if (r !== "none") await pg.query("update public.profiles set role_id = (select id from public.roles where slug = $1) where id = $2", [r, who[r]]); }
    const m = (await pg.query<{ id: string }>("insert into public.media(path, url, mime) values ('a.webp','/media/a.webp','image/webp') returning id")).rows[0]!.id;
    for (let i = 0; i < 5; i++) d.push((await as("media_admin", (q) => q<{ id: string }>("insert into public.shirt_designs(title, front_id, status) values ($1,$2,$3) returning id", [`Design by Person ${i}`, m, i < 4 ? "published" : "draft"])))[0]!.id);
    for (let i = 0; i < 4; i++) h.push((await as("media_admin", (q) => q<{ id: string }>("insert into public.shirt_designs(kind, title, front_id, status) values ('hoodie',$1,$2,'published') returning id", [`Hoodie by Person ${i}`, m])))[0]!.id);
  });
  beforeEach(async () => { await boss("select app.open_shirt_poll(false)"); if ((await pg.query<{ n: number }>("select count(*)::int n from public.shirt_ballots b join public.shirt_polls p on p.id = b.poll_id and p.is_current and p.kind = 'tshirt'")).rows[0]!.n) { await boss("select app.new_shirt_round('Next')"); await pg.query("update public.shirt_polls set duel = false where is_current"); } await boss("select app.save_shirt_poll('Shirt', null, null, true)"); await boss("select app.open_shirt_poll(true)"); });
  const current = async (kind = "tshirt") => (await pg.query<{ id: string }>("select id from public.shirt_polls where is_current and kind = $1", [kind])).rows[0]!.id;

  it("counts one vote for each person, however they try again", async () => {
    const before = await count("shirt_ballots");
    expect(await vote("g1", "Asha@vitapstudent.ac.in", d.slice(0, 3))).toBe("counted");
    for (const [id, mail] of [["g1", "asha@vitapstudent.ac.in"], ["g1", "other@vitap.ac.in"], ["g2", "ASHA@vitapstudent.ac.in "]]) expect(await vote(id!, mail!, [d[3], d[1], d[2]])).toBe("already");
    expect(await count("shirt_ballots")).toBe(before + 1);
    const race = await Promise.all(Array.from({ length: 40 }, () => vote("g3", "ravi@vitap.ac.in", d.slice(0, 3))));
    expect(race.filter((r) => r === "counted")).toHaveLength(1); expect(await count("shirt_ballots")).toBe(before + 2);
  });
  it("shows a voter the vote that was saved, whatever they try afterwards", async () => {
    const mine = async (id: string, mail: string) => { const r = (await as("vote_desk", (q) => q("select array_to_string(app.my_shirt_vote($1, $2), ',') as r", [id, mail])))[0]!.r as string | null; return r ? r.split(",") : null; }, first = [d[2], d[0], d[1]];
    expect(await mine("m1", "m1@vitap.ac.in")).toBeNull(); await vote("m1", "m1@vitap.ac.in", first); expect(await vote("m1", "m1@vitap.ac.in", [d[3], d[1], d[2]])).toBe("already");
    expect(await mine("m1", "m1@vitap.ac.in")).toEqual(first); expect(await mine("m1", "renamed@vitap.ac.in")).toEqual(first); expect(await mine("m2", "m2@vitap.ac.in")).toBeNull();
    for (const r of ["anon", "none", "media_admin", "super_admin"]) await expect(as(r, (q) => q("select app.my_shirt_vote('m1', 'm1@vitap.ac.in')")), r).rejects.toThrow(/permission denied/);
  });
  it("needs exactly three different published shirts", async () => {
    for (const p of [[], d.slice(0, 2), d.slice(0, 4), [d[0], d[0], d[1]], [d[0], d[1], d[4]], [d[0], d[1], "00000000-0000-4000-8000-000000000000"]]) expect(await vote("p1", "p1@vitap.ac.in", p)).toBe("picks");
    expect(await vote("p1", "p1@vitap.ac.in", d.slice(0, 3))).toBe("counted"); // a refused try does not use the vote up
  });
  it("needs a campus account", async () => { for (const [id, e] of [["o", "a@gmail.com"], ["o", "a@vitap.ac.in.evil.test"], ["o", "a@b@vitap.ac.in"], ["o", "a@x.vitap.ac.in"], ["o", "a@vitapXac.in"], ["", "a@vitap.ac.in"], ["o", ""]]) expect(await vote(id!, e!, d.slice(0, 3)), e).toBe("account"); });
  it("keeps to its opening and closing times", async () => {
    await boss("select app.save_shirt_poll('Shirt', now() + interval '1 hour', null, true)"); expect(await vote("t", "t@vitap.ac.in", d.slice(0, 3))).toBe("closed");
    await boss("select app.save_shirt_poll('Shirt', now() - interval '2 hours', now() - interval '1 second', true)"); expect(await vote("t", "t@vitap.ac.in", d.slice(0, 3))).toBe("closed");
    await boss("select app.save_shirt_poll('Shirt', null, null, true)"); await boss("select app.open_shirt_poll(false)"); expect(await vote("t", "t@vitap.ac.in", d.slice(0, 3))).toBe("closed");
  });
  it("cannot be changed, removed or read by anyone, even the database owner", async () => {
    await vote("f", "f@vitap.ac.in", d.slice(0, 3));
    for (const t of ["shirt_ballots", "shirt_voters"]) {
      for (const s of [`delete from public.${t}`, `update public.${t} set poll_id = poll_id`, `truncate public.${t}`]) await expect(pg.exec(s), s).rejects.toThrow(/cannot be changed|cannot truncate/); await expect(pg.exec("truncate public.shirt_ballots, public.shirt_voters, public.shirt_fights")).rejects.toThrow(/cannot be changed/);
      for (const r of ["anon", "vote_desk", "none", "media_admin", "super_admin"]) { await expect(as(r, (q) => q(`select * from public.${t}`)), r).rejects.toThrow(/permission denied/); await expect(as(r, (q) => q(`insert into public.${t} default values`)), r).rejects.toThrow(/permission denied/); }
    }
    const cols = (await pg.query<{ c: string }>("select column_name c from information_schema.columns where table_name = 'shirt_ballots'")).rows.map((x) => x.c); expect(cols.filter((c) => /mail|google|voter|_at/.test(c))).toEqual([]);
  });
  it("lets only the vote desk cast, and lets the vote desk do nothing else", async () => {
    for (const r of ["anon", "none", "media_admin", "super_admin"]) await expect(as(r, (q) => q("select app.cast_shirt_vote('x','x@vitap.ac.in','{}')")), r).rejects.toThrow(/permission denied/);
    for (const s of ["select * from public.profiles", "select * from public.shirt_designs", "select app.open_shirt_poll(true, 'hoodie')", "select app.shirts_frozen('hoodie')", "select * from public.site_state"]) await expect(as("vote_desk", (q) => q(s)), s).rejects.toThrow(/permission denied/);
  });
  it("locks the shirts once voting starts", async () => {
    for (const s of ["update public.shirt_designs set status = 'archived' where id = $1", "update public.shirt_designs set back_fit = 'full' where id = $1", "delete from public.shirt_designs where id = $1"]) await expect(as("media_admin", (q) => q(s, [d[0]]))).rejects.toThrow(/locked/);
    await expect(as("media_admin", (q) => q("update public.shirt_designs set status = 'published' where id = $1", [d[4]]))).rejects.toThrow(/locked/);
    await as("media_admin", (q) => q("update public.shirt_designs set title = 'Draft can change' where id = $1", [d[4]]));
    await vote("l", "l@vitap.ac.in", d.slice(0, 3)); await boss("select app.open_shirt_poll(false)");
    await expect(as("media_admin", (q) => q("delete from public.shirt_designs where id = $1", [d[3]]))).rejects.toThrow(/locked/);
    await expect(boss("select app.save_shirt_poll('Shirt', null, null, false)")).rejects.toThrow(/locked/);
  });
  it("adds up, and stays secret until a Super Admin publishes it", async () => {
    await vote("a", "a@vitap.ac.in", [d[0], d[1], d[2]]); await vote("b", "b@vitap.ac.in", [d[0], d[2], d[1]]); await vote("c", "c@vitapstudent.ac.in", [d[1], d[0], d[3]]);
    const poll = await current(), points = (r: Record<string, unknown>[]) => r.map((x) => [d.indexOf(x.design_id as string), x.points]);
    expect(points(await boss("select * from app.shirt_tally($1)", [poll]))).toEqual([[0, 8], [1, 6], [2, 3], [3, 1]]);
    expect(await boss("select voters, ballots, staff from app.shirt_turnout($1)", [poll])).toEqual([{ voters: 3, ballots: 3, staff: 2 }]);
    const seen = () => as("vote_desk", (q) => q("select * from app.shirt_results()"));
    expect(await seen()).toEqual([]); await expect(boss("select app.show_shirt_results(true)")).rejects.toThrow(/Close voting/);
    for (const r of ["media_admin", "event_admin", "none"]) for (const s of [`select * from app.shirt_tally('${poll}')`, "select app.show_shirt_results(true)", "select app.open_shirt_poll(false)", "select app.new_shirt_round('x')"]) await expect(as(r, (q) => q(s)), `${r} ${s}`).rejects.toThrow(/Super Admin|not shared/);
    await boss("select app.open_shirt_poll(false)"); await boss("select app.show_shirt_results(true)"); expect(points(await seen())).toHaveLength(4);
    await expect(boss("select app.open_shirt_poll(true)")).rejects.toThrow(/results are public/);
  });
  it("shares the live counts only with the roles a Super Admin chose", async () => {
    await vote("s", "s@vitap.ac.in", d.slice(0, 3)); const poll = await current(), tally = (r: string) => as(r, (q) => q("select * from app.shirt_tally($1)", [poll]));
    await expect(as("event_admin", (q) => q("select app.share_shirt_counts('{event_admin}')"))).rejects.toThrow(/Super Admin/);
    await boss("select app.share_shirt_counts('{event_admin}')"); expect(await tally("event_admin")).toHaveLength(4);
    for (const r of ["media_admin", "radio_coordinator", "none"]) await expect(tally(r), r).rejects.toThrow(/not shared/); await expect(tally("anon")).rejects.toThrow(/permission denied/);
    await boss("select app.share_shirt_counts('{}')"); await expect(tally("event_admin")).rejects.toThrow(/not shared/); expect(await tally("super_admin")).toHaveLength(4);
    expect(await tally("viewer")).toEqual(await tally("super_admin")); expect(await as("viewer", (q) => q("select voters from app.shirt_turnout($1)", [poll]))).toEqual([{ voters: 1 }]); // a viewer always sees the counts
    for (const s of ["{none}", "{viewer}"]) await expect(boss("select app.share_shirt_counts($1::text::text[])", [s])).rejects.toThrow();
  });
  it("lets only a Super Admin see who voted and delete one person's vote, and logs it", async () => {
    await vote("x1", "x1@vitap.ac.in", [d[0], d[1], d[2]]); await vote("x2", "x2@vitapstudent.ac.in", [d[1], d[0], d[2]]); await vote("x3", "x3@vitapstudent.ac.in", [d[2], d[1], d[3]]);
    const poll = await current(), before = await count("shirt_ballots");
    const wipe = (r: string, mail: string) => as(r, (q) => q("select app.delete_shirt_vote($1, $2)", [poll, mail])), list = (r: string, s = "", page = 0) => as(r, (q) => q("select * from app.shirt_voter_list($1, $2, $3)", [poll, s, page])), tally = async () => Object.fromEntries((await boss("select * from app.shirt_tally($1)", [poll])).map((x) => [d.indexOf(x.design_id as string), x.points]));
    for (const r of ["event_admin", "media_admin", "viewer", "radio_coordinator", "none"]) { await expect(wipe(r, "x2@vitapstudent.ac.in"), r).rejects.toThrow(/Super Admin/); await expect(list(r), r).rejects.toThrow(/Super Admin/); }
    for (const r of ["anon", "vote_desk"]) { await expect(wipe(r, "x2@vitapstudent.ac.in"), r).rejects.toThrow(/permission denied/); await expect(list(r), r).rejects.toThrow(/permission denied/); }
    const seen = await list("super_admin"); expect(seen.map((v) => v.email).sort()).toEqual(["x1@vitap.ac.in", "x2@vitapstudent.ac.in", "x3@vitapstudent.ac.in"]); expect(Object.keys(seen[0]!)).toEqual(["email", "voted_at"]); // never a choice
    expect((await list("super_admin", " X2@ ")).map((v) => v.email)).toEqual(["x2@vitapstudent.ac.in"]); expect(await list("super_admin", "%")).toEqual([]); expect(await list("super_admin", "", 1)).toEqual([]);
    expect(await tally()).toEqual({ 0: 5, 1: 7, 2: 5, 3: 1 }); await expect(wipe("super_admin", "nobody@vitap.ac.in")).rejects.toThrow(/already gone/);
    await wipe("super_admin", "x2@vitapstudent.ac.in"); expect(await count("shirt_ballots")).toBe(before - 1); expect(await tally()).toEqual({ 0: 3, 1: 4, 2: 4, 3: 1 }); // exactly that person's three picks went
    await expect(wipe("super_admin", "x2@vitapstudent.ac.in")).rejects.toThrow(/already gone/); expect(await vote("x1", "x1@vitap.ac.in", d.slice(0, 3))).toBe("already");
    expect((await pg.query("select action, summary from public.activity_logs where entity = 'shirt_votes' order by created_at desc limit 1")).rows[0]).toMatchObject({ action: "delete", summary: expect.stringContaining("x2@vitapstudent.ac.in") });
    expect(await vote("x2", "x2@vitapstudent.ac.in", d.slice(0, 3))).toBe("counted"); expect(await vote("x2", "x2@vitapstudent.ac.in", d.slice(0, 3))).toBe("already");
    await boss("select app.open_shirt_poll(false)"); await boss("select app.show_shirt_results(true)"); await expect(wipe("super_admin", "x1@vitap.ac.in")).rejects.toThrow(/Hide the results/);
    for (const s of ["delete from public.shirt_ballots", "delete from public.shirt_voters"]) await expect(pg.exec(s)).rejects.toThrow(/cannot be changed/); // the door closes again
  });
  it("shows the shirts only through the voting desk, never to visitors, and never with a name or a draft", async () => {
    for (const r of ["anon", "none", "media_admin", "super_admin"]) for (const f of ["shirt_rack", "shirt_results"]) await expect(as(r, (q) => q(`select * from app.${f}()`)), `${r} ${f}`).rejects.toThrow(/permission denied/);
    for (const c of ["id", "title", "front_id"]) await expect(as("anon", (q) => q(`select ${c} from public.shirt_designs`)), c).rejects.toThrow(/permission denied/); expect(await as("none", (q) => q("select title from public.shirt_designs"))).toEqual([]);
    const rack = await as("vote_desk", (q) => q("select * from app.shirt_rack()")); expect(rack.map((r) => r.id)).toEqual(d.slice(0, 4)); expect(Object.keys(rack[0]!)).toEqual(["id", "n", "front", "back", "front_full", "back_full", "reg", "front_fit", "back_fit", "shape", "original"]);
  });
  it("keeps shirt pictures out of the public picture list, unless they are used elsewhere too", async () => {
    const pic = (await pg.query<{ id: string }>("select front_id as id from public.shirt_designs where id = $1", [d[0]])).rows[0]!.id, list = async (r: string) => (await as(r, (q) => q("select id from public.media where id = $1", [pic]))).length;
    expect([await list("anon"), await list("none"), await list("media_admin")]).toEqual([0, 0, 1]);
    const other = (await pg.query<{ id: string }>("insert into public.media(path, url, alt, mime, width, height, bytes, rights_confirmed) select 'other.webp', 'https://x.test/other.webp', 'Other', mime, width, height, bytes, true from public.media where id = $1 returning id", [pic])).rows[0]!.id;
    expect(await as("anon", (q) => q("select id from public.media where id = $1", [other]))).toEqual([]); // nothing published uses it yet
    const cat = (await pg.query<{ id: string }>("select id from public.festival_editions limit 1")).rows[0]!.id; await pg.query("update public.festival_editions set cover_id = $1 where id = $2", [pic, cat]); expect(await list("anon")).toBe(1); await pg.query("update public.festival_editions set cover_id = null where id = $1", [cat]);
  });

  /* two votes, side by side */
  const hoodies = async (open: boolean) => { await boss("select app.open_shirt_poll(false, 'hoodie')"); if ((await pg.query<{ n: number }>("select count(*)::int n from public.shirt_ballots where poll_id = $1", [await current("hoodie")])).rows[0]!.n) await boss("select app.new_shirt_round('Next hoodie', 'hoodie')"); await boss("select app.save_shirt_poll('Hoodie', null, null, true, 'hoodie')"); if (open) await boss("select app.open_shirt_poll(true, 'hoodie')"); };
  it("keeps the T-shirt vote and the hoodie vote apart: one vote each, and only for that vote's designs", async () => {
    await hoodies(true); const mine = async (kind: string) => (await as("vote_desk", (q) => q("select array_to_string(app.my_shirt_vote('k1', 'k1@vitap.ac.in', $1), ',') as r", [kind])))[0]!.r;
    for (const [kind, p] of [["tshirt", h.slice(0, 3)], ["hoodie", d.slice(0, 3)], ["tshirt", [d[0], d[1], h[0]]], ["hoodie", [h[0], h[1], d[0]]]] as const) expect(await vote("k1", "k1@vitap.ac.in", p, kind), kind).toBe("picks");
    expect(await vote("k1", "k1@vitap.ac.in", d.slice(0, 3))).toBe("counted"); expect([await mine("tshirt"), await mine("hoodie")]).toEqual([d.slice(0, 3).join(), null]);
    expect(await vote("k1", "k1@vitap.ac.in", [h[3], h[1], h[0]], "hoodie")).toBe("counted"); expect(await vote("k1", "k1@vitap.ac.in", h.slice(0, 3), "hoodie")).toBe("already"); expect(await vote("k1", "k1@vitap.ac.in", d.slice(1, 4))).toBe("already");
    expect([await mine("tshirt"), await mine("hoodie")]).toEqual([d.slice(0, 3).join(), [h[3], h[1], h[0]].join()]); expect(await vote("k1", "k1@vitap.ac.in", h.slice(0, 3), "cap")).toBe("closed");
    const tally = async (kind: string) => (await boss("select * from app.shirt_tally($1)", [await current(kind)])).map((r) => [r.design_id, r.points]);
    expect(await tally("tshirt")).toEqual([[d[0], 3], [d[1], 2], [d[2], 1], [d[3], 0]]); expect(await tally("hoodie")).toEqual([[h[3], 3], [h[1], 2], [h[0], 1], [h[2], 0]]); // nothing crosses over
    const rack = async (kind: string) => (await as("vote_desk", (q) => q("select * from app.shirt_rack($1)", [kind]))).map((r) => r.id); expect([await rack("tshirt"), await rack("hoodie")]).toEqual([d.slice(0, 4), h]);
  });
  it("opens, closes, shares and publishes each vote on its own", async () => {
    await boss("select app.open_shirt_poll(false, 'hoodie')"); await boss("select app.new_shirt_round('Three', 'hoodie')"); await pg.query("update public.shirt_polls set duel = false where is_current");
    await hoodies(false); expect(await vote("o1", "o1@vitap.ac.in", h.slice(0, 3), "hoodie")).toBe("closed"); expect(await vote("o1", "o1@vitap.ac.in", d.slice(0, 3))).toBe("counted");
    await as("media_admin", (q) => q("update public.shirt_designs set title = 'Hoodie can change' where id = $1", [h[0]])); await expect(as("media_admin", (q) => q("update public.shirt_designs set title = 'x' where id = $1", [d[0]]))).rejects.toThrow(/locked/); // only the vote that has started is locked
    await expect(as("media_admin", (q) => q("update public.shirt_designs set kind = 'tshirt' where id = $1", [h[0]]))).rejects.toThrow(/locked/); await expect(as("media_admin", (q) => q("update public.shirt_designs set kind = 'hoodie' where id = $1", [d[0]]))).rejects.toThrow(/locked/);
    await hoodies(true); await boss("select app.open_shirt_poll(false)"); expect(await vote("o2", "o2@vitap.ac.in", d.slice(0, 3))).toBe("closed"); expect(await vote("o2", "o2@vitap.ac.in", h.slice(0, 3), "hoodie")).toBe("counted");
    const seen = async (kind: string) => (await as("vote_desk", (q) => q("select * from app.shirt_results($1)", [kind]))).length; await boss("select app.show_shirt_results(true)"); expect([await seen("tshirt"), await seen("hoodie")]).toEqual([4, 0]); await expect(boss("select app.show_shirt_results(true, 'hoodie')")).rejects.toThrow(/Close voting/);
    await boss("select app.share_shirt_counts('{event_admin}', 'hoodie')"); const tally = async (kind: string) => { const poll = await current(kind); return as("event_admin", (q) => q("select * from app.shirt_tally($1)", [poll])); };
    expect(await tally("hoodie")).toHaveLength(4); await expect(tally("tshirt")).rejects.toThrow(/not shared/); await boss("select app.share_shirt_counts('{}', 'hoodie')"); await boss("select app.show_shirt_results(false)");
    for (const s of ["open_shirt_poll(false, 'hoodie')", "show_shirt_results(false, 'hoodie')", "new_shirt_round('x', 'hoodie')", "share_shirt_counts('{}', 'hoodie')", "save_shirt_poll('x', null, null, true, 'hoodie')"]) await expect(as("event_admin", (q) => q(`select app.${s}`)), s).rejects.toThrow(/Super Admin/);
    await hoodies(false); expect((await pg.query("select kind, count(*)::int n from public.shirt_polls where is_current group by 1 order by 1")).rows).toEqual([{ kind: "hoodie", n: 1 }, { kind: "tshirt", n: 1 }]);
  });
  it("counts one design against another by the fights, and by nothing the page claims", async () => {
    const start = async () => { await boss("select app.open_shirt_poll(false, 'hoodie')"); await boss("select app.new_shirt_round('Fights', 'hoodie')"); await boss("select app.open_shirt_poll(true, 'hoodie')"); };
    const fight = async (who: string, order: (string | undefined)[], outs: (string | undefined)[], email = `${who}@vitap.ac.in`) => (await as("vote_desk", (q) => q<{ r: string }>("select app.cast_shirt_fights($1,$2,$3::text::uuid[],$4::text::uuid[],'hoodie') as r", [who, email, `{${order.join(",")}}`, `{${outs.join(",")}}`])))[0]!.r;
    await start(); const [a, b, c, e] = h, points = async () => Object.fromEntries((await pg.query<{ design_id: string; points: number; firsts: number }>("select design_id, points, firsts from app.count_shirts($1)", [await current("hoodie")])).rows.map((r) => [h.indexOf(r.design_id), [r.points, r.firsts]]));
    for (const [order, outs] of [[h, [b, c]], [h, [b, b, e]], [h, [c, b, e]], [h, [b, c, a, e]], [[a, b, c], [b, c]], [[a, b, c, c], [b, c, c]], [[a, b, c, d[0]], [b, c, d[0]]], [h, []], [[], []], [h, [b, c, "null"]]] as const) expect(await fight("cheat", [...order], [...outs]), String(outs)).toBe("picks");
    expect(await vote("cheat", "cheat@vitap.ac.in", h.slice(0, 3), "hoodie")).toBe("picks"); expect(await fight("cheat", h, [b, c, e], "x@gmail.com")).toBe("account");
    expect(await fight("one", h, [a, b, c])).toBe("counted"); // the last to come in wins one fight and still gets all three points
    expect(await points()).toEqual({ 0: [0, 0], 1: [1, 0], 2: [1, 0], 3: [3, 1] });
    expect(await fight("two", [e, c, b, a], [c, b, a])).toBe("counted"); expect(await points()).toEqual({ 0: [0, 0], 1: [1, 0], 2: [1, 0], 3: [6, 2] });
    expect(await fight("one", h, [b, c, e])).toBe("already"); expect(await fight("someone", h, [b, c, e], "one@vitap.ac.in")).toBe("already");
    expect((await as("vote_desk", (q) => q("select array_to_string(app.my_shirt_vote('one','one@vitap.ac.in','hoodie'), ',') as r")))[0]!.r).toBe([e, b, c, a].join());
    for (const sql of ["update public.shirt_fights set points = 9", "delete from public.shirt_fights", "truncate public.shirt_fights"]) await expect(pg.query(sql), sql).rejects.toThrow(/cannot be changed/);
    for (const r of ["anon", "none", "media_admin", "super_admin", "vote_desk"]) await expect(as(r, (q) => q("select * from public.shirt_fights")), r).rejects.toThrow(/permission denied/);
    for (const r of ["anon", "none", "media_admin", "super_admin"]) await expect(as(r, (q) => q("select app.cast_shirt_fights('x','x@vitap.ac.in','{}','{}','hoodie')")), r).rejects.toThrow(/permission denied/);
    await boss("select app.delete_shirt_vote($1, 'one@vitap.ac.in')", [await current("hoodie")]); expect(await points()).toEqual({ 0: [0, 0], 1: [0, 0], 2: [0, 0], 3: [3, 1] }); expect(await fight("one", h, [b, c, e])).toBe("counted");
    await boss("select app.open_shirt_poll(false, 'hoodie')"); expect(await fight("late", h, [b, c, e])).toBe("closed");
  });
  it("still wants a fresh code before a vote is deleted or a round is started", async () => {
    for (const f of ["app.delete_shirt_vote(uuid,text)", "app.new_shirt_round(text,text)"]) expect((await pg.query<{ s: string }>("select pg_get_functiondef($1::regprocedure) s", [f])).rows[0]!.s, f).toContain("app.require_fresh()");
  });
  it("keeps a designer's number, registration number and outline straight", async () => {
    await hoodies(false); const pic = (await pg.query<{ id: string }>("select front_id as id from public.shirt_designs where id = $1", [d[0]])).rows[0]!.id, other = (await pg.query<{ id: string }>("select id from public.media where id <> $1 limit 1", [pic])).rows[0]!.id, shape = JSON.stringify({ f: { at: [0, 0, 1, 1], o: [1, 2], c: "#111111" }, b: { at: [0, 0, 1, 1], o: [1, 2], c: "#111111" } });
    const add = (kind: string, number: number, reg: string | null, sh: string | null = null) => pg.query<{ id: string }>("insert into public.shirt_designs(kind, number, title, front_id, reg_no, shape) overriding system value values ($1,$2,'Same entry',$3,$4,$5) returning id", [kind, number, pic, reg, sh]).then((r) => r.rows[0]!.id);
    const one = await add("tshirt", 924, " 24bce1234 ", shape), two = await add("hoodie", 924, "24BCE1234"); await expect(add("hoodie", 924, null)).rejects.toThrow(/duplicate key/); // the same entry, in both votes
    const read = async (id: string) => (await pg.query<{ reg_no: string | null; shape: unknown }>("select reg_no, shape from public.shirt_designs where id = $1", [id])).rows[0]!;
    expect(await read(one)).toMatchObject({ reg_no: "24BCE1234", shape: { f: { o: [1, 2] } } }); for (const bad of ["24BCE", "BCE1234", "24BCE1234<b>", "someone@vitap.ac.in"]) await expect(add("tshirt", 925, bad), bad).rejects.toThrow(/reg_no/);
    await as("media_admin", (q) => q("update public.shirt_designs set title = 'New name' where id = $1", [one])); expect((await read(one)).shape).not.toBeNull(); await as("media_admin", (q) => q("update public.shirt_designs set front_id = $2 where id = $1", [one, other])); expect((await read(one)).shape).toBeNull(); // the outline belonged to the old picture
    await as("media_admin", (q) => q("update public.shirt_designs set reg_no = '' where id = $1", [one])); expect((await read(one)).reg_no).toBeNull(); await expect(add("tshirt", 926, null, '{"f":{}}')).rejects.toThrow(/shape/);
    await pg.query("update public.shirt_designs set status = 'published' where id = $1", [two]); const rack = await as("vote_desk", (q) => q("select n, reg, front_fit from app.shirt_rack('hoodie') where n = 924")); expect(rack).toEqual([{ n: 924, reg: "24BCE1234", front_fit: "whole" }]); // no 3D view without an outline
    for (const id of [one, two]) await as("media_admin", (q) => q("delete from public.shirt_designs where id = $1", [id]));
  });
});

describe("the outline of a design that came in through the dashboard", () => {
  const [pair, shape] = Object.entries(shapes)[0]!, [front, back] = pair.split(" ") as [string, string];
  it("is found by both pictures, and never replaces one from the database", () => {
    expect(Object.keys(shapes)).toHaveLength(13);
    for (const s of Object.values(shapes)) for (const side of [s.f, s.b]) { expect(side.c).toMatch(/^#[0-9a-f]{6}$/); expect(side.o.length % 2).toBe(0); }
    expect(shapeFor({ front, back })).toEqual(shape); expect(shapeFor({ front, back, shape: null })).toEqual(shape);
    const own = { f: { c: "#000000", o: [1, 2] }, b: { c: "#000000", o: [1, 2] } } as unknown as Shape; expect(shapeFor({ front, back, shape: own })).toBe(own);
  });
  it("puts a hoodie on the model instead of showing a flat picture", () => {
    const d = { front, back, frontFit: "whole" as const, shape: null }; expect(withShape(d)).toEqual({ ...d, shape, frontFit: "print" });
    const plain = { ...d, back: null }; expect(withShape(plain)).toBe(plain);
  });
  it("is gone once either picture is changed", () => { expect(shapeFor({ front, back: null })).toBeNull(); expect(shapeFor({ front: back, back })).toBeNull(); expect(shapeFor({ front, back: "/media/other.webp" })).toBeNull(); });
});
