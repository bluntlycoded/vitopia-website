// The AWS backend: the real SQL in an in-memory Postgres whose owner is not a superuser (on RDS nobody is), and the real sign-in code on top, connected as the website's own small login.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Query } from "@/lib/database/query";
import { textOf } from "@/lib/database/query";
import { claims, passAll } from "./claims";
const S = vi.hoisted(() => ({ pg: null as unknown, jar: new Map<string, string>(), mails: [] as { to: string; text: string }[], mailDown: false, s3: new Map<string, Uint8Array>(), refuse: "" }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => (S.jar.has(n) ? { value: S.jar.get(n) } : undefined), set: (n: string, v: string, o: { maxAge: number }) => { if (o.maxAge) S.jar.set(n, v); else S.jar.delete(n); } }) }));
vi.mock("@/lib/mail", () => ({ sendMail: async (to: string, _s: string, text: string) => { if (S.mailDown) throw new Error("no"); S.mails.push({ to, text }); } }));
vi.mock("@/lib/database/client", () => {
  const as = (role: string) => (...a: [string, (sql: unknown) => Promise<unknown>] | [(sql: unknown) => Promise<unknown>, string?]) => { const [user, fn] = typeof a[0] === "string" ? [a[0], a[1] as (sql: unknown) => Promise<unknown>] : [(a[1] as string | undefined) ?? null, a[0]]; return tx(role, user, (q) => fn((t: Query, p: unknown[] = []) => q(textOf(t), p))); };
  return { asUser: as("authenticated"), asAccountDesk: as("account_desk"), asGoogleDesk: as("google_desk") };
});
vi.mock("@aws-sdk/client-s3", () => {
  const no = (name: string, status: number) => Object.assign(new Error(name), { name, $metadata: { httpStatusCode: status } });
  const cmd = (op: string) => class { op = op; constructor(public i: { Key: string; Body: Uint8Array; Prefix: string; ContinuationToken?: string }) {} };
  class S3Client { async send({ op, i }: { op: string; i: { Key: string; Body: Uint8Array; ContinuationToken?: string } }) {
    if (S.refuse) throw no(S.refuse, S.refuse === "NoSuchBucket" ? 404 : 403);
    if (op === "put") return void S.s3.set(i.Key, i.Body); if (op === "delete") return void S.s3.delete(i.Key);
    if (op === "list") { const all = [...S.s3.keys()], n = Number(i.ContinuationToken ?? 0); return { Contents: all.slice(n, n + 1).map((Key) => ({ Key, LastModified: new Date(5) })), NextContinuationToken: n + 1 < all.length ? String(n + 1) : undefined }; }
    if (!S.s3.has(i.Key)) throw op === "head" ? no("NotFound", 404) : no("NoSuchKey", 404); return { Body: { transformToByteArray: async () => S.s3.get(i.Key)! } };
  } }
  return { S3Client, GetObjectCommand: cmd("get"), PutObjectCommand: cmd("put"), DeleteObjectCommand: cmd("delete"), HeadObjectCommand: cmd("head"), ListObjectsV2Command: cmd("list") };
});
import * as aws from "@/lib/auth/aws";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { copyToVault, listUploads, readUpload, removeUpload } from "@/lib/admin/storage";
import { s3Write } from "@/lib/admin/s3";
import { clientIp } from "@/lib/auth/rate-limit";
import { askedHost } from "@/lib/origin";
import { tlsFor } from "../../scripts/db-tls.mjs";

vi.setConfig({ testTimeout: 30_000 }); // checking a password is slow on purpose, and slower still on a busy machine
let pg: PGlite;
type Q = (sql: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
const tx = (role: string | null, user: string | null, fn: (q: Q) => Promise<unknown>) => pg.transaction(async (t) => {
  await t.exec("set local session authorization website");
  if (role) await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)", [claims({ role, userId: user }), role]);
  return fn(async (s, p) => (await t.query<Record<string, unknown>>(s, p)).rows);
}).finally(() => pg.exec("set session authorization postgres")); // "reset" does not bring the user back in PGlite
const row = async (sql: string, p: unknown[] = []) => (await pg.query<Record<string, never>>(sql, p)).rows[0]!;
const idOf = async (email: string) => (await row("select id from auth.users where email = $1", [email])).id as unknown as string;
const PW = "Quiet-river-92-stone", KEYS = { VITOPIA_BACKEND: "aws", SITE_URL: "https://fest.test", AUTH_SECRET: "a".repeat(40), MEDIA_BUCKET: "b" }, was = { ...process.env };
let boss = "";
beforeAll(async () => {
  Object.assign(process.env, KEYS); pg = await PGlite.create();
  await pg.exec("create role master createrole nosuperuser; alter database postgres owner to master; set session authorization master; create schema app");
  await pg.exec(readFileSync("supabase/aws/00_base.sql", "utf8"));
  for (const f of readdirSync("supabase/migrations").sort()) await pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  await pg.exec(readFileSync("supabase/seed.sql", "utf8"));
  for (const f of ["00_base.sql", "90_accounts.sql", "90_accounts.sql"]) await pg.exec(readFileSync(`supabase/aws/${f}`, "utf8")); // again: must do no harm
  await pg.query("insert into auth.users(email, encrypted_password) values ('boss@x.test', $1), ('events@x.test', $1)", [await hashPassword(PW)]);
  for (const [e, r] of [["boss@x.test", "super_admin"], ["events@x.test", "event_admin"]]) await pg.query("update public.profiles set role_id = (select id from public.roles where slug = $1) where email = $2", [r, e]);
  await pg.exec("set session authorization postgres"); boss = await idOf("boss@x.test"); await passAll(pg);
}, 120_000);
afterAll(() => { for (const k of Object.keys(KEYS)) if (was[k] === undefined) delete process.env[k]; else process.env[k] = was[k]; });
beforeEach(() => { S.jar.clear(); S.mails.length = 0; S.mailDown = false; S.refuse = ""; });

describe("the website's own login", () => {
  it("is nobody special, and may do nothing by itself", async () => {
    expect(await row("select rolsuper or rolcreaterole or rolcreatedb or rolbypassrls or rolinherit as r from pg_roles where rolname = 'website'")).toEqual({ r: false });
    for (const q of ["select * from public.profiles", "select * from auth.users", "select app.account_password('boss@x.test')"]) await expect(tx(null, null, (sql) => sql(q))).rejects.toThrow(/permission denied/);
  });
  it.each(["anon", "authenticated", "vote_desk", "google_desk", "account_desk"])("cannot read accounts, sessions or codes as %s", async (r) => { for (const t of ["users", "sessions", "codes"]) await expect(tx(r, r === "authenticated" ? boss : null, (sql) => sql(`select * from auth.${t}`))).rejects.toThrow(/permission denied/); });
  it.each(["anon", "authenticated", "vote_desk", "google_desk"])("cannot sign anyone in as %s", async (r) => { for (const f of ["account_password('boss@x.test')", `account_open('${boss}','x')`, "account_session('x')", "account_use_code('a@b.test','x')"]) await expect(tx(r, null, (sql) => sql(`select app.${f}`))).rejects.toThrow(/permission denied/); });
  it("shows visitors the public pages' content", async () => { expect((await tx("anon", null, (sql) => sql("select 1 from public.themes"))) as unknown[]).not.toHaveLength(0); });
});
describe("passwords", () => {
  it("are checked against new and older hashes, and nothing else", async () => {
    const { scryptSync } = await import("node:crypto"), salt = Buffer.alloc(16, 7), old = `${salt.toString("hex")}:${scryptSync(PW, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex")}`;
    expect(await verifyPassword(PW, await hashPassword(PW))).toBe(true); expect(await verifyPassword(PW, old)).toBe(true); expect(await verifyPassword("x", old)).toBe(false);
    for (const bad of ["", "$2a$10$abcdefghijklmnopqrstuv", "p5::", "p99:zz:zz"]) expect(await verifyPassword(PW, bad)).toBe(false);
  });
  it("open a session that signing out ends; the database keeps only its hash", async () => {
    expect(await aws.awsSignIn("boss@x.test", "wrong")).toBe(false); expect(await aws.awsSignIn("nobody@x.test", PW)).toBe(false); expect(await aws.awsSession()).toBeNull();
    expect(await aws.awsSignIn(" Boss@X.test ", PW)).toBe(true); const t = S.jar.get("__Host-vitopia-session")!, s = await aws.awsSession();
    expect(s!.id).toBe(boss); expect(Math.abs(Date.now() - s!.since)).toBeLessThan(60_000); expect((await pg.query("select 1 from auth.sessions where token_hash = $1", [t])).rows).toHaveLength(0);
    await aws.awsSignOut(); expect(S.jar.size).toBe(0); S.jar.set("__Host-vitopia-session", t); expect(await aws.awsSession()).toBeNull();
  });
  it("stop working in time", async () => { await aws.awsSignIn("boss@x.test", PW); await pg.query("update auth.sessions set expires_at = now() - interval '1 second'"); expect(await aws.awsSession()).toBeNull(); });
  it("changed here sign out every other browser, and change nobody else's", async () => {
    const id = await idOf("events@x.test"); await aws.awsSignIn("events@x.test", PW); const other = S.jar.get("__Host-vitopia-session")!; S.jar.clear(); await aws.awsSignIn("events@x.test", PW);
    await aws.awsSetPassword(id, "Another-long-77-pass"); expect((await aws.awsSession())!.id).toBe(id); S.jar.set("__Host-vitopia-session", other); expect(await aws.awsSession()).toBeNull();
    expect(await aws.awsPasswordIs("events@x.test", PW)).toBe(false); expect(await aws.awsPasswordIs("events@x.test", "Another-long-77-pass")).toBe(true); expect(await aws.awsPasswordIs("boss@x.test", PW)).toBe(true);
    await expect(tx("account_desk", null, (sql) => sql("select app.account_set_password('x', null)"))).rejects.toThrow(/Not signed in/);
  });
});
describe("sign-in codes for players", () => {
  const code = () => /code is (\d{6})/.exec(S.mails.at(-1)!.text)![1]!, wrong = (c: string) => (c === "000000" ? "000001" : "000000");
  it("work once, only for that address, and make the account", async () => {
    expect(await aws.awsSendCode("player@x.test")).toBe(true); const c = code(); expect(S.mails[0]!.to).toBe("player@x.test");
    expect(await aws.awsVerifyCode("else@x.test", c)).toBe(false); expect(await aws.awsVerifyCode("player@x.test", c)).toBe(true); expect((await aws.awsSession())!.id).toBe(await idOf("player@x.test")); expect(await aws.awsVerifyCode("player@x.test", c)).toBe(false);
    expect(await row("select role_id from public.profiles where email = 'player@x.test'")).toEqual({ role_id: null });
  });
  it("stop after five wrong tries, and after ten minutes", async () => {
    await aws.awsSendCode("five@x.test"); const c = code(); for (let i = 0; i < 5; i++) expect(await aws.awsVerifyCode("five@x.test", wrong(c))).toBe(false); expect(await aws.awsVerifyCode("five@x.test", c)).toBe(false);
    await aws.awsSendCode("late@x.test"); await pg.query("update auth.codes set expires_at = now() - interval '1 second'"); expect(await aws.awsVerifyCode("late@x.test", code())).toBe(false);
  });
  it("never let someone with a role around their password, and do not say who that is", async () => {
    expect(await aws.awsSendCode("boss@x.test")).toBe(true); expect(S.mails).toHaveLength(0); await aws.awsSendCode("soon@x.test"); const c = code(); await aws.awsAddPlayer("soon@x.test");
    await pg.query("update public.profiles set role_id = (select id from public.roles where slug = 'viewer') where email = 'soon@x.test'"); expect(await aws.awsVerifyCode("soon@x.test", c)).toBe(false);
  });
  it("say so when the email could not be sent", async () => { const e = vi.spyOn(console, "error").mockImplementation(() => {}); S.mailDown = true; expect(await aws.awsSendCode("p2@x.test")).toBe(false); e.mockRestore(); });
});
describe("accounts", () => {
  it("are made, given a password and deleted by a Super Admin only", async () => {
    const events = await idOf("events@x.test"), player = await idOf("player@x.test");
    for (const f of [() => aws.awsInvite(events, "new@x.test", "N"), () => aws.awsFirstPassword(events, player, "player@x.test"), () => aws.awsDelete(events, player, "player@x.test")]) await expect(f()).rejects.toThrow(/Only a Super Admin/);
    const pw = await aws.awsInvite(boss, "New@x.test", "New Person"); expect(await aws.awsPasswordIs("new@x.test", pw)).toBe(true); expect(await row("select display_name as n, role_id as r from public.profiles where email = 'new@x.test'")).toEqual({ n: "New Person", r: null });
    await expect(aws.awsInvite(boss, "new@x.test", "Again")).rejects.toMatchObject({ code: "22023" });
    expect(await aws.awsPasswordIs("player@x.test", await aws.awsFirstPassword(boss, player, "player@x.test"))).toBe(true);
    await expect(aws.awsFirstPassword(boss, events, "events@x.test")).rejects.toMatchObject({ code: "22023" }); // has a role: they change their own
  });
  it("are deleted only after their access is off, and only the one that was meant", async () => {
    const id = await idOf("new@x.test"); await expect(aws.awsDelete(boss, id, "new@x.test")).rejects.toMatchObject({ code: "22023" });
    await tx("authenticated", boss, (sql) => sql("select app.set_user_access($1, null, false)", [id])); await expect(aws.awsDelete(boss, id, "other@x.test")).rejects.toMatchObject({ code: "22023" }); await expect(aws.awsDelete(boss, boss, "boss@x.test")).rejects.toMatchObject({ code: "22023" });
    await aws.awsDelete(boss, id, "new@x.test"); expect((await pg.query("select 1 from public.profiles where id = $1", [id])).rows).toHaveLength(0);
  });
  it("need a recent second step", async () => { await pg.query("update app.mfa_passes set verified_at = now() - interval '16 minutes'"); await expect(aws.awsInvite(boss, "z@x.test", "Z")).rejects.toMatchObject({ code: "28000" }); await passAll(pg); });
});
describe("pictures", () => {
  it("are kept in the private bucket, listed and removed", async () => {
    await s3Write("a-1.webp", Buffer.from("one")); await s3Write("b-2.webp", Buffer.from("two")); expect([...S.s3.keys()]).toEqual(["pictures/a-1.webp", "pictures/b-2.webp"]);
    expect((await readUpload("vault", "a-1.webp"))!.toString()).toBe("one"); expect(await readUpload("vault", "none.webp")).toBeNull(); expect(await listUploads("vault")).toEqual([{ name: "a-1.webp", at: 5 }, { name: "b-2.webp", at: 5 }]); expect(await listUploads("media")).toEqual([]);
    expect(await copyToVault("a-1.webp")).toBe(true); await removeUpload("media", "a-1.webp"); expect(S.s3.size).toBe(2); await removeUpload("vault", "a-1.webp"); expect(await readUpload("vault", "a-1.webp")).toBeNull();
  });
  it.each(["AccessDenied", "NoSuchBucket"])("do not count as missing when the store says %s", async (e) => { S.refuse = e; await expect(readUpload("vault", "b-2.webp")).rejects.toThrow(e); await expect(removeUpload("vault", "b-2.webp")).rejects.toThrow(e); });
});
describe("a visitor's address", () => {
  it("comes from CloudFront, never from what the visitor or a proxy wrote", () => {
    const of = (h: Record<string, string>) => clientIp(new Headers({ "x-forwarded-for": "6.6.6.6, 64.252.1.1", ...h }));
    expect(of({ "cloudfront-viewer-address": "203.0.113.7:53211" })).toBe("203.0.113.7"); expect(of({ "cloudfront-viewer-address": "2001:db8::7:53211" })).toBe("2001:db8::7"); expect(of({})).toBe("unknown");
    process.env.SERVER = "own"; expect(of({ "cloudfront-viewer-address": "1.1.1.1:1" })).toBe("64.252.1.1"); delete process.env.SERVER; // no CloudFront in front: its header is the visitor's own invention
    process.env.VITOPIA_BACKEND = "supabase"; expect(of({ "cloudfront-viewer-address": "1.1.1.1:1" })).toBe("64.252.1.1"); process.env.VITOPIA_BACKEND = "aws";
  });
});
describe("the site's own address", () => {
  it("is read from Amplify's header on AWS, and nowhere else", () => {
    const h = new Headers({ host: "abc.internal.test", "x-forwarded-host": "fest.test" }); expect(askedHost(h)).toBe("fest.test"); expect(askedHost(new Headers({ host: "fest.test" }))).toBe("fest.test");
    process.env.SERVER = "own"; expect(askedHost(h)).toBe("abc.internal.test"); delete process.env.SERVER;
    process.env.VITOPIA_BACKEND = "supabase"; expect(askedHost(h)).toBe("abc.internal.test"); process.env.VITOPIA_BACKEND = "aws";
  });
});
describe("the connection", () => {
  it("trusts Amazon's own certificates only for Amazon's database addresses in Mumbai", async () => {
    const { X509Certificate } = await import("node:crypto"), t = tlsFor("postgres://u:p@db.abc.ap-south-1.rds.amazonaws.com/x") as { ca: string; rejectUnauthorized: boolean }, certs = t.ca.match(/-----BEGIN[\s\S]+?-----END CERTIFICATE-----/g)!;
    expect(t.rejectUnauthorized).toBe(true); expect(certs.map((c) => new X509Certificate(c).subject.includes("Amazon RDS ap-south-1 Root CA"))).toEqual([true, true, true]);
    for (const h of ["db.ap-south-1.rds.amazonaws.com.evil.test", "evil.test"]) expect(tlsFor(`postgres://u:p@${h}/x`)).not.toHaveProperty("ca");
  });
});
