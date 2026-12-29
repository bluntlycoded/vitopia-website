// Picture files that have to go, with the real database rules and a picture store that fails in every way we could think of.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { textOf, type Query } from "@/lib/database/query";
import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { claims, passAll } from "./claims";
const S = vi.hoisted(() => ({ boxes: { media: new Map<string, Buffer>(), vault: new Map<string, Buffer>() } as Record<string, Map<string, Buffer>>, steps: [] as string[], fault: "" as "" | "refuse" | "pretend" | "network" | "half" | "full" | "cached" | "blind" | "result" | "unsure" | "busy" | "broken" | "vague", pg: null as unknown as PGlite, events: [] as string[] }));
vi.mock("@/lib/env", () => ({ backend: () => "supabase", env: { supabaseUrl: () => "https://store.example" } }));
vi.mock("@/lib/security-log", () => ({ securityEvent: (e: string) => S.events.push(e) }));
const none = { name: "StorageApiError", message: "Object not found", status: 400 };
vi.mock("@/lib/auth/supabase", () => ({ supabaseAdmin: () => ({ storage: { from: (b: string) => ({
  exists: async (k: string) => { if (S.fault === "blind") throw new Error("the store is away"); if (S.fault === "unsure") return { data: false, error: { name: "StorageApiError", message: "Too many connections", status: 503 } }; return S.boxes[b]!.has(k) ? { data: true, error: null } : { data: false, error: none }; },
  download: async (k: string) => { const f = S.boxes[b]!.get(k); return f ? { data: new Blob([new Uint8Array(f)]), error: null } : { data: null, error: none }; },
  upload: async (k: string, f: Buffer) => { S.steps.push(`copy ${k}`); if (S.fault === "full") return { error: { message: "full" } }; S.boxes[b]!.set(k, S.fault === "half" ? Buffer.from("half") : Buffer.from(f)); return { error: null }; },
  remove: async (ks: string[]) => {
    S.steps.push(`remove ${ks}`); if (S.fault === "network") throw new TypeError("fetch failed"); if (S.fault === "refuse") return { data: null, error: { message: "not allowed" } };
    if (S.fault !== "pretend") for (const k of ks) S.boxes[b]!.delete(k); return { data: [], error: null };
  },
  list: async (_p: string, o: { limit: number; offset: number }) => ({ data: [...S.boxes[b]!.keys()].sort().slice(o.offset, o.offset + o.limit).map((name) => ({ name, created_at: "2026-01-01T00:00:00Z" })), error: null }),
}) } }) }));
vi.mock("@/lib/database/client", () => {
  const as = (role: string, userId: string | null) => <T,>(fn: (sql: (q: Query, p?: unknown[]) => Promise<unknown[]>) => Promise<T>) => S.pg.transaction(async (t) => { await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)", [claims({ role, userId }), role]); return fn(async (q, p = []) => { if (S.fault === "result" && textOf(q).includes("removal_result")) throw new Error("the server stopped here"); return (await t.query(textOf(q), p)).rows; }); });
  return { asGoogleDesk: (fn: never) => as("google_desk", null)(fn), asUser: (id: string, fn: never) => as("authenticated", id)(fn) };
});
import { checkFolders, dropUpload, finishRemovals, moveOldPictures } from "@/lib/admin/pictures";
let boss = ""; const root = async <T = Record<string, unknown>,>(q: string, p: unknown[] = []) => (await S.pg.query<T>(q, p)).rows;
const old = async (n: string, body = `picture ${n}`) => { S.boxes.media!.set(n, Buffer.from(body)); return (await root<{ id: string }>("insert into public.media(path, url, alt, mime, width, height, bytes, rights_confirmed, bucket) values ($1, 'https://store.example/' || $1, $1, 'image/webp', 1, 1, 1, true, 'media') returning id", [n]))[0]!.id; };
const row = async (n: string) => (await root<{ bucket: string; url: string }>("select bucket, url from public.media where path = $1", [n]))[0], waiting = async () => (await root<{ path: string; tries: number; last_error: string | null }>("select path, tries, last_error from app.media_removals where done_at is null order by path"));
/** Two minutes later: whoever held a line and vanished has lost it. */
const later = () => root("update app.media_removals set held_until = null");
beforeAll(async () => {
  S.pg = await PGlite.create(); await S.pg.exec("create schema if not exists app"); await S.pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8")); for (const f of readdirSync("supabase/migrations").sort()) await S.pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8")); await S.pg.exec(readFileSync("supabase/seed.sql", "utf8"));
  boss = (await root<{ id: string }>("insert into auth.users(email) values ('boss@x.test') returning id"))[0]!.id; await root("update public.profiles set role_id = (select id from public.roles where slug = 'super_admin') where id = $1", [boss]); await passAll(S.pg);
  vi.stubGlobal("fetch", async (u: string) => S.fault === "busy" ? new Response(null, { status: 429 }) : S.fault === "broken" ? new Response("oops", { status: 500 }) : S.fault === "vague" ? new Response(JSON.stringify({ statusCode: "400", error: "InvalidRequest", message: "headers must have required property" }), { status: 400 })
    : S.fault === "cached" || S.boxes.media!.has(/media\/([^?]+)/.exec(u)![1]!) ? new Response("x", { status: 200 }) : new Response(JSON.stringify({ statusCode: "404", error: "not_found", message: "Object not found" }), { status: 400 })); vi.spyOn(console, "error").mockImplementation(() => {});
});
beforeEach(async () => { S.fault = ""; await root("delete from public.media where url not like '/art/%'"); await root("delete from app.media_removals"); S.boxes.media!.clear(); S.boxes.vault!.clear(); S.steps.length = 0; S.events.length = 0; });

it("copies, compares, points the website at the copy, and only then removes the public one", async () => {
  await old("a.webp"); const m = await moveOldPictures(boss); expect(m).toMatchObject({ moved: 1, missing: 0, failed: 0, left: 0 }); expect(m.removed.done).toEqual([{ bucket: "media", path: "a.webp" }]);
  expect(S.steps).toEqual(["copy a.webp", "remove a.webp"]); expect(S.boxes.vault!.get("a.webp")!.toString()).toBe("picture a.webp"); expect(S.boxes.media!.size).toBe(0); expect(await row("a.webp")).toEqual({ bucket: "vault", url: "/media/a.webp" }); expect(await waiting()).toEqual([]);
});
it("moves pictures that are on show too, but leaves one that a setting names by its old address", async () => {
  const id = await old("shown.webp"); await old("named.webp"); await root("insert into public.gallery(media_id, title, status, edition_id) select $1, 'x', 'published', id from public.festival_editions limit 1", [id]).catch(() => {}); await root("update public.site_settings set value = value || '{\"x\":\"https://store.example/named.webp\"}' where key = (select key from public.site_settings limit 1)");
  expect((await moveOldPictures(boss)).moved).toBe(1); expect((await row("shown.webp"))!.bucket).toBe("vault"); expect((await row("named.webp"))!.bucket).toBe("media"); await root("update public.site_settings set value = value - 'x'");
});
it.each([["refuse", "not allowed"], ["pretend", "still has the file"], ["network", "fetch failed"], ["cached", "still answers"], ["blind", ""], ["busy", "unexpected answer (429)"], ["broken", "unexpected answer (500)"], ["vague", "unexpected answer (400)"]] as const)("never calls it done while the public copy is there or nobody knows: %s", async (fault, why) => {
  await old("a.webp"); if (fault === "blind") { S.boxes.vault!.set("a.webp", Buffer.from("x")); await root("update public.media set bucket = 'vault' where path = 'a.webp'"); } S.fault = fault;
  const m = await moveOldPictures(boss); expect(m.removed.done).toEqual([]); expect(m.removed.failed).toHaveLength(1); expect(m.removed.failed[0]!.why).toContain(why); expect(S.events).toEqual(["picture_still_public"]);
  const [w] = await waiting(); expect(w).toMatchObject({ path: "a.webp" }); expect(w!.last_error).toContain(why); expect((await row("a.webp"))!.bucket).toBe("vault"); expect(S.boxes.vault!.has("a.webp")).toBe(true); // the website goes on showing it
  S.fault = ""; const r = await finishRemovals(); expect(r.done).toHaveLength(1); expect(S.boxes.media!.size).toBe(0); expect(await waiting()).toEqual([]); // and the next try finishes it
});
it.each(["full", "half", "blind", "unsure"] as const)("touches nothing public when the private copy is not certain: %s", async (fault) => {
  await old("a.webp"); S.fault = fault; const m = await moveOldPictures(boss); expect(m).toMatchObject({ moved: 0, failed: 1 }); expect(m.why).not.toBe(""); expect((await row("a.webp"))!.bucket).toBe("media"); expect(S.boxes.media!.get("a.webp")!.toString()).toBe("picture a.webp"); expect(S.steps).not.toContain("remove a.webp"); expect(await waiting()).toEqual([]);
  S.fault = ""; expect((await moveOldPictures(boss)).moved).toBe(1); expect(S.boxes.vault!.get("a.webp")!.toString()).toBe("picture a.webp"); expect(S.boxes.media!.size).toBe(0);
});
it("goes on where a stopped server left off", async () => {
  await old("a.webp"); await old("b.webp"); S.fault = "result"; const m = await moveOldPictures(boss); expect(m.removed.done).toEqual([]); expect(m.removed.failed).toHaveLength(2); S.fault = "";
  expect(await waiting()).toHaveLength(2); expect((await finishRemovals()).done).toHaveLength(0); // held for two minutes, in case the other server is only slow
  await later(); expect((await finishRemovals()).done).toHaveLength(2); expect(await waiting()).toEqual([]); expect(S.boxes.vault!.size).toBe(2); // removing what is gone already is no mistake
});
it("keeps apart two people who press the button together", async () => {
  for (let i = 0; i < 40; i++) await old(`p${i}.webp`); const [x, y] = await Promise.all([moveOldPictures(boss), moveOldPictures(boss)]); await finishRemovals();
  expect(x.failed + y.failed).toBe(0); expect(S.boxes.media!.size).toBe(0); expect(S.boxes.vault!.size).toBe(40); expect(await waiting()).toEqual([]); const gone = S.steps.filter((s) => s.startsWith("remove")); expect(new Set(gone).size).toBe(40); expect(gone).toHaveLength(40); // no file was handed to both
});
it("puts a deleted picture's file on the list in the same step, and never a file that is in use", async () => {
  await old("a.webp"); await old("b.webp"); await root("delete from public.media where path = 'a.webp'"); expect((await waiting()).map((w) => w.path)).toEqual(["a.webp"]);
  await expect(S.pg.transaction(async (t) => { await t.query("delete from public.media where path = 'b.webp'"); throw new Error("changed my mind"); })).rejects.toThrow(); expect((await waiting()).map((w) => w.path)).toEqual(["a.webp"]);
  expect((await root("select app.queue_removal('media','b.webp') as ok"))[0]!.ok).toBe(false); await root("insert into app.media_removals(bucket, path) values ('media','b.webp')"); await finishRemovals(); expect([...S.boxes.media!.keys()]).toEqual(["b.webp"]);
  expect(await root("select count(*)::int as n from public.media where url like '/art/%'")).not.toEqual([]); await expect(root("select app.queue_removal('media','../x')")).rejects.toThrow(); // the pictures that come with the website have no file here
});
it("cleans up after an upload that could not be written down, now or later", async () => {
  S.boxes.vault!.set("up.webp", Buffer.from("x")); S.fault = "refuse"; await dropUpload("vault", "up.webp"); expect((await waiting()).map((w) => w.path)).toEqual(["up.webp"]); S.fault = ""; await finishRemovals(); expect(S.boxes.vault!.size).toBe(0); expect(S.events).toEqual([]);
});
it("finds public files that nothing uses, keeps a private copy, and only reports the rest", async () => {
  await old("fine.webp"); S.boxes.media!.set("stray.webp", Buffer.from("stray")); S.boxes.media!.set("Notes.TXT", Buffer.from("?")); S.boxes.vault!.set("loose.webp", Buffer.from("l")); await old("lost.webp"); S.boxes.media!.delete("lost.webp");
  const c = await checkFolders(boss); expect(c).toMatchObject({ strays: 1, missing: ["lost.webp"], loose: 1, odd: 1 }); expect([...S.boxes.media!.keys()].sort()).toEqual(["Notes.TXT", "fine.webp"]); expect(S.boxes.vault!.get("stray.webp")!.toString()).toBe("stray"); expect(S.boxes.vault!.has("loose.webp")).toBe(true);
});
it("gives the list to nobody but the server, and the count only to staff", async () => {
  const ask = (role: string, id: string | null, q: string) => S.pg.transaction(async (t) => { await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)", [claims({ role, userId: id }), role]); return (await t.query(q)).rows; });
  for (const q of ["select * from app.media_removals", "select * from app.next_removals(5)", "select app.queue_removal('vault','a.webp')", "select app.removal_result('vault','a.webp',null)"]) for (const [r, id] of [["anon", null], ["authenticated", boss]] as const) await expect(ask(r, id, q), `${r}: ${q}`).rejects.toThrow(/permission denied/);
  expect((await ask("authenticated", boss, "select * from app.removals_waiting()"))[0]).toMatchObject({ waiting: 0 }); const p = (await root<{ id: string }>("insert into auth.users(email) values ('player@x.test') returning id"))[0]!.id; await expect(ask("authenticated", p, "select * from app.removals_waiting()")).rejects.toThrow(/Not allowed/);
});
