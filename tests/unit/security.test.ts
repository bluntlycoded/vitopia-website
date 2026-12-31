// What an attacker would try, against the real migrations. Each of these worked, or was not checked, before the hardening of December 2026.
import { OLD_PUBLIC } from "@/lib/admin/old-public";
import { readdirSync, readFileSync } from "node:fs";
import { X509Certificate } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { passFor, passLeft } from "@/lib/media/pass";
import { claims as serverClaims } from "@/lib/database/claims";
import { base32, checkCode, codeFor, hashRecovery, lock, newSecret, open, recoveryCodes, stepAt, unbase32 } from "@/lib/auth/totp";
import { databaseAddress, SUPABASE_CA, tlsFor } from "../../scripts/db-tls.mjs";
import { claims, passAll, stepOf } from "./claims";

describe("codes from an authenticator app", () => {
  it("match the published test values of RFC 6238", () => {
    const s = base32(Buffer.from("12345678901234567890"));
    for (const [t, code] of [[59, "287082"], [1111111109, "081804"], [1111111111, "050471"], [1234567890, "005924"], [2000000000, "279037"], [20000000000, "353130"]] as const) expect(codeFor(s, stepAt(t * 1000))).toBe(code);
    expect(unbase32(s).toString()).toBe("12345678901234567890");
  });
  it("work for the half minute on either side, and never later", () => {
    const s = newSecret(), now = 1_800_000_000_000, c = codeFor(s, stepAt(now));
    expect([-60, -30, 0, 30, 60].map((d) => checkCode(s, c, now + d * 1000) !== null)).toEqual([false, true, true, true, false]);
    for (const x of ["", "12345", "1234567", "abcdef", `${c} `, "１２３４５６"]) expect(checkCode(s, x, now)).toBeNull();
  });
  it("are kept encrypted, for one person only", () => {
    const m = "m".repeat(40), s = newSecret(), kept = lock(m, "user-1", s);
    expect(kept).not.toContain(s); expect(open(m, "user-1", kept)).toBe(s); expect(lock(m, "user-1", s)).not.toBe(kept);
    expect(() => open(m, "user-2", kept)).toThrow(); expect(() => open("n".repeat(40), "user-1", kept)).toThrow(); expect(() => open(m, "user-1", kept.slice(0, -2) + "AA")).toThrow();
    const codes = recoveryCodes(); expect(new Set(codes).size).toBe(10); for (const c of codes) expect(c).toMatch(/^[A-Z2-7]{5}-[A-Z2-7]{5}$/);
    expect(hashRecovery(m, "u", codes[0]!)).toBe(hashRecovery(m, "u", codes[0]!.toLowerCase().replace("-", " "))); expect(hashRecovery(m, "u", codes[0]!)).not.toBe(hashRecovery(m, "v", codes[0]!));
  });
});

describe("links to private pictures", () => {
  const S = "s".repeat(40), now = 1_800_000_123_000;
  it("open one picture, for at most three hours", () => {
    const p = passFor(S, "a.webp", now); expect(passLeft(S, "a.webp", p, now)).toBeGreaterThan(3600); expect(passLeft(S, "a.webp", p, now)).toBeLessThanOrEqual(2 * 3600);
    expect(passFor(S, "a.webp", now + 1000)).toBe(p); // the same for everyone in that hour, so the network can keep it
    expect(passLeft(S, "b.webp", p, now)).toBe(0); expect(passLeft("t".repeat(40), "a.webp", p, now)).toBe(0); expect(passLeft(S, "a.webp", p, now + 2 * 3_600_000)).toBe(0);
    const [t, sig] = p.split("."); for (const x of [null, "", ".", t!, `${t}.`, `${t}.${sig}.x`, `${(parseInt(t!, 36) + 3600).toString(36)}.${sig}`, `${t}.${sig!.slice(0, -1)}`]) expect(passLeft(S, "a.webp", x, now)).toBe(0);
  });
});

describe("a hosted server", () => {
  const KEYS = ["VITOPIA_BACKEND", "SITE_URL", "VERCEL", "AWS_REGION", "AWS_EXECUTION_ENV", "TEST_SIGN_IN", "VOTE_SECRET", "SUPABASE_SECRET_KEY", "AUTH_SECRET", "LOCAL_AUTH_SECRET", "SECURITY_WEBHOOK_URL"], was = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  beforeEach(() => { for (const k of KEYS) delete process.env[k]; vi.resetModules(); });
  afterEach(() => { for (const k of KEYS) if (was[k] === undefined) delete process.env[k]; else process.env[k] = was[k]; });
  const load = () => import("@/lib/env");
  it("refuses the local sample accounts and the test sign-in, whatever its settings say", async () => {
    const { backend, env } = await load();
    Object.assign(process.env, { VITOPIA_BACKEND: "local", SITE_URL: "http://localhost:3100", TEST_SIGN_IN: "1" }); expect(backend()).toBe("local"); expect(env.testSignIn()).toBe(true);
    process.env.VERCEL = "1"; expect(() => backend()).toThrow(/only on your own computer/); expect(() => env.testSignIn()).toThrow();
    delete process.env.VERCEL; process.env.SITE_URL = "https://vitopia.example"; expect(() => backend()).toThrow(/only on your own computer/); expect(() => env.testSignIn()).toThrow();
    Object.assign(process.env, { VITOPIA_BACKEND: "supabase" }); expect(env.testSignIn()).toBe(false);
  });
  it("needs a voting secret of its own and never borrows the database key", async () => {
    const { env } = await load(); Object.assign(process.env, { VITOPIA_BACKEND: "supabase", SUPABASE_SECRET_KEY: "k".repeat(60) });
    expect(env.voteSecret()).toBeUndefined(); process.env.VOTE_SECRET = "short"; expect(env.voteSecret()).toBeUndefined(); process.env.VOTE_SECRET = "v".repeat(32); expect(env.voteSecret()).toBe("v".repeat(32));
    process.env.LOCAL_AUTH_SECRET = "l".repeat(40); expect(env.authSecret()).toBeUndefined(); process.env.AUTH_SECRET = "a".repeat(32); expect(env.authSecret()).toBe("a".repeat(32));
    process.env.SECURITY_WEBHOOK_URL = "http://plain.example"; expect(env.securityWebhook()).toBeUndefined();
  });
});

describe("the way to the database", () => {
  it("is encrypted, and only leads to a server that proves who it is", () => {
    for (const h of ["aws-0-ap-south-1.pooler.supabase.com:6543", "db.abc.supabase.co:5432"]) { const t = tlsFor(`postgresql://u:p@${h}/postgres`); expect(t).toMatchObject({ rejectUnauthorized: true, servername: h.split(":")[0], minVersion: "TLSv1.2", ca: SUPABASE_CA }); }
    for (const h of ["db.example.com", "evil-supabase.com", "supabase.com.evil.example", "10.0.0.5"]) { const t = tlsFor(`postgresql://u:p@${h}/postgres`); expect(t, h).toMatchObject({ rejectUnauthorized: true }); expect(t, h).not.toHaveProperty("ca"); } expect(tlsFor("postgresql://u:p@localhost:5432/x")).toBe(false);
    expect(databaseAddress('DATABASE_URL="postgresql://u:p@db.abc.supabase.co:5432/postgres?sslmode=disable&x=1"')).toBe("postgresql://u:p@db.abc.supabase.co:5432/postgres?x=1"); // nobody can switch it off in the address
  });
  it("trusts exactly the certificate Supabase publishes", () => { const c = new X509Certificate(SUPABASE_CA); expect(c.fingerprint256).toBe("80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA"); expect(Date.parse(c.validTo)).toBeGreaterThan(Date.now() + 90 * 86_400_000); });
  it("is shut for trial deployments of a branch", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://u:p@db.example.com/x"); vi.stubEnv("VERCEL_ENV", "preview"); const { env } = await import("@/lib/env"); expect(() => env.databaseUrl()).toThrow(/preview/); vi.stubEnv("VERCEL_ENV", "production"); expect(env.databaseUrl()).toContain("db.example.com"); vi.unstubAllEnvs();
    const { git } = JSON.parse(readFileSync("vercel.json", "utf8")) as { git: { deploymentEnabled: Record<string, boolean> } }; expect(git.deploymentEnabled).toEqual({ "**": false, main: true });
  });
});
type Rows = Record<string, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
describe("the database", () => {
  let pg: PGlite; const id: Record<string, string> = {}, ROLES = ["super_admin", "admin", "event_admin", "media_admin", "content_admin", "viewer", "coordinator", "radio_coordinator"];
  const root = async (sql: string, p: unknown[] = []) => (await pg.query(sql, p)).rows as Rows;
  const run = (role: string, claim: string, sql: string, p: unknown[] = []): Promise<Rows> => pg.transaction(async (t) => { await t.query("select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)", [claim, role]); return (await t.query(sql, p)).rows as Rows; });
  /** With the second step passed. */
  const as = async (who: string, sql: string, p: unknown[] = []) => run("authenticated", claims({ role: "authenticated", userId: id[who]! }), sql, p);
  /** The same person in a browser that has not passed it. */
  const half = (who: string, sql: string, p: unknown[] = []) => run("authenticated", serverClaims({ role: "authenticated", userId: id[who]! }), sql, p);
  /** Someone holding a real Supabase token who talks to the database's own public address instead of the website. */
  const around = (who: string, sql: string, p: unknown[] = []) => run("authenticated", JSON.stringify({ sub: id[who], role: "authenticated", aal: "aal1", user_metadata: { via: "vitopia", step: stepOf(id[who]!), role: "super_admin" }, app_metadata: { provider: "email" } }), sql, p);
  const desk = (sql: string, p: unknown[] = []) => run("google_desk", serverClaims({ role: "google_desk", userId: null }), sql, p);
  const anon = (sql: string, p: unknown[] = []) => run("anon", serverClaims({ role: "anon", userId: null }), sql, p);
  beforeAll(async () => {
    pg = await PGlite.create(); await pg.exec("create schema if not exists app"); await pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8"));
    for (const f of readdirSync("supabase/migrations").sort()) await pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
    await pg.exec(readFileSync("supabase/seed.sql", "utf8"));
    for (const r of [...ROLES, "player", "other_super"]) { id[r] = (await root("insert into auth.users(email) values ($1) returning id", [`${r}@x.test`]))[0]!.id; await root("update public.profiles set role_id = (select id from public.roles where slug = $1) where id = $2", [r === "other_super" ? "super_admin" : r, id[r]]); }
  });
  beforeEach(() => passAll(pg));

  it("gives a role only to someone who came through the website and passed the second step", async () => {
    const role = async (q: typeof as, w: string) => (await q(w, "select app.current_role_slug() as r"))[0]!.r;
    for (const r of ROLES) {
      const must = ROLES.slice(0, 6).includes(r);
      expect(await role(as, r), r).toBe(r); expect(await role(half, r), `${r}, password only`).toBe(must ? null : r); expect(await role(around, r), `${r}, around the website`).toBeNull();
    }
    expect((await half("super_admin", "select step, role from app.my_access()"))[0]).toEqual({ step: "enrol", role: "super_admin" }); expect((await as("super_admin", "select step from app.my_access()"))[0]!.step).toBeNull();
  });
  it("opens nothing to a stolen staff password used straight against Supabase", async () => {
    for (const who of ["super_admin", "event_admin"]) {
      expect(await around(who, "select id from public.artists")).toEqual([]); expect(await around(who, "update public.events set title = 'x' returning id")).toEqual([]);
      expect(await around(who, "select id from public.profiles where id <> $1", [id[who]])).toEqual([]); expect(await around(who, "select id from public.activity_logs")).toEqual([]);
      await expect(around(who, "select app.set_user_access($1, 'super_admin', true)", [id.player])).rejects.toThrow(/Super Admin/);
    }
    // someone else's cookie hash does not help either
    expect((await run("authenticated", serverClaims({ role: "authenticated", userId: id.admin!, step: stepOf(id.super_admin!) }), "select app.current_role_slug() as r"))[0]!.r).toBeNull();
  });
  it("never lets a locked role count as no role, which would skip the approvals", async () => {
    await pg.query("create policy test_only on public.faqs for all to authenticated using (true) with check (true)");
    try { for (const q of [as, half, around]) await expect(q("content_admin", "insert into public.faqs(question, answer) values ('q','a')")).rejects.toThrow(/Super Admin has to approve|violates row-level/); } finally { await pg.query("drop policy test_only on public.faqs"); }
  });
  it("ends the second step after 12 hours, on signing out, and the moment access changes", async () => {
    const r = async () => (await as("event_admin", "select app.current_role_slug() as r"))[0]!.r, hash = stepOf(id.event_admin!);
    await root("update app.mfa_passes set expires_at = now() - interval '1 second' where token_hash = $1", [hash]); expect(await r()).toBeNull();
    await root("delete from app.mfa_passes where token_hash = $1", [hash]); await passAll(pg); expect(await r()).toBe("event_admin"); await desk("select app.mfa_end($1)", [hash]); expect(await r()).toBeNull(); await passAll(pg);
    await root("insert into public.google_sessions(token_hash, user_id, expires_at) values (repeat('a',64), $1, now() + interval '1 hour')", [id.event_admin]);
    await as("super_admin", "select app.set_user_access($1, 'viewer', true)", [id.event_admin]); expect(await root("select 1 from app.mfa_passes where user_id = $1 union all select 1 from public.google_sessions where user_id = $1", [id.event_admin])).toEqual([]);
    await as("super_admin", "select app.set_user_access($1, 'event_admin', true)", [id.event_admin]);
  });
  it("wants a new code for what cannot be undone or hands out power", async () => {
    await root("update app.mfa_passes set verified_at = now() - interval '16 minutes'");
    const poll = (await root("select id from public.shirt_polls limit 1"))[0]!.id;
    for (const sql of [`set_user_access('${id.player}', 'admin', true)`, `delete_shirt_vote('${poll}', 'a@vitap.ac.in')`, "clear_log('changes')", "show_shirt_results(true, 'tshirt')", "new_shirt_round('x', 'tshirt')", `reset_second_step('${id.admin}')`, `gave_first_password('${id.admin}')`, `give_setup_code('${id.admin}')`]) await expect(as("super_admin", `select app.${sql}`), sql).rejects.toThrow(/Confirm that it is you/);
    expect((await root("select r.slug from public.profiles p left join public.roles r on r.id = p.role_id where p.id = $1", [id.player]))[0]!.slug).toBeNull();
    expect((await as("super_admin", "select count(*)::int as n from public.profiles"))[0]!.n).toBeGreaterThan(5); // ordinary work goes on
  });
  const T = (n: number) => String(n).padStart(64, "0"), TEN = `{${Array.from({ length: 10 }, (_, i) => `h${i}`).join()}}`;
  const code = async (who: string) => (await as("super_admin", "select app.give_setup_code($1) as c", [id[who]]))[0]!.c as string;
  const begin = async (who: string, c: string, secret = "s") => (await desk("select app.mfa_open($1,$2,$3) as ok", [id[who], c, secret]))[0]!.ok, enrol = async (who: string, c: string, step: number, token: string, codes = TEN) => (await desk("select app.mfa_enrol($1,$2,$3,$4,$5::text::text[]) as ok", [id[who], c, step, token, codes]))[0]!.ok;
  it("lets nobody register a phone with a password alone", async () => {
    const kept = async () => (await root("select secret from app.mfa_factors where user_id = $1", [id.content_admin]))[0]?.secret;
    expect(await begin("content_admin", "")).toBe(false); expect(await begin("content_admin", "0000-0000-0000-0000")).toBe(false); expect(await enrol("content_admin", "", 1, T(1))).toBe(false); expect(await kept()).toBeUndefined();
    await expect(desk("select app.mfa_begin($1,'x')", [id.content_admin])).rejects.toThrow(/setup code from a Super Admin/); // the way in before this
    const c = await code("content_admin"); expect(c).toMatch(/^([0-9A-F]{4}-){3}[0-9A-F]{4}$/); expect(await root("select 1 from app.mfa_invites where code_hash like '%' || $1 || '%'", [c])).toEqual([]);
    expect(await begin("media_admin", c)).toBe(false); // it belongs to one person
    expect(await begin("content_admin", c.toLowerCase().replaceAll("-", " "), "one")).toBe(true); expect(await begin("content_admin", c, "two")).toBe(true); expect(await kept()).toBe("two"); // each time a new secret, so one that was seen on a screen is worth nothing
    expect(await enrol("content_admin", "0000-0000-0000-0000", 5, T(1))).toBe(false); expect(await enrol("content_admin", c, 5, T(1), "{}")).toBe(false); expect(await enrol("content_admin", c, 5, T(1))).toBe(true);
    expect(await enrol("content_admin", c, 6, T(2))).toBe(false); expect(await begin("content_admin", c, "thief")).toBe(false); expect(await kept()).toBe("two"); expect(await code("content_admin")).toBeNull(); // used up, and an app that is set up cannot be replaced
  });
  it("ends a setup code after ten wrong ones, after three days, and when a new one is given", async () => {
    let c = await code("media_admin"); for (let i = 0; i < 10; i++) expect(await begin("media_admin", "1111-1111-1111-1111")).toBe(false); expect(await begin("media_admin", c)).toBe(false);
    c = await code("media_admin"); const next = await code("media_admin"); expect(await begin("media_admin", c)).toBe(false); await root("update app.mfa_invites set until = now() - interval '1 second' where user_id = $1", [id.media_admin]); expect(await begin("media_admin", next)).toBe(false);
  });
  it("lets only a Super Admin with a recent code give setup codes, and never to themselves", async () => {
    for (const who of ["admin", "event_admin", "viewer", "coordinator", "player"]) await expect(as(who, "select app.give_setup_code($1)", [id.admin]), who).rejects.toThrow(/Super Admin/); await expect(half("super_admin", "select app.give_setup_code($1)", [id.admin])).rejects.toThrow(/Super Admin/); await expect(around("super_admin", "select app.give_setup_code($1)", [id.admin])).rejects.toThrow(/Super Admin/);
    await expect(as("super_admin", "select app.give_setup_code($1)", [id.super_admin])).rejects.toThrow(/Another Super Admin/); await expect(as("admin", "select * from app.second_steps()")).rejects.toThrow(/Super Admin/);
    expect(await root("select action, summary from public.activity_logs where action = 'setup_code' order by at desc limit 1").catch(() => root("select action, summary from public.activity_logs where action = 'setup_code' limit 1"))).toMatchObject([{ action: "setup_code" }]);
    const st = Object.fromEntries((await as("super_admin", "select user_id, state from app.second_steps()")).map((r) => [r.user_id, r.state])); expect([st[id.content_admin!], st[id.media_admin!], st[id.viewer!]]).toEqual(["set", "none", "none"]);
  });
  it("takes each code from the app once, and each recovery code once, also when two come together", async () => {
    const u = id.admin!, c = await code("admin"); await begin("admin", c); expect(await enrol("admin", c, 10, T(11))).toBe(true); const pass = async (step: number, token: string) => (await desk("select app.mfa_pass($1,$2,$3,'{}') as ok", [u, step, token]))[0]!.ok;
    expect(await pass(10, T(12))).toBe(false); expect(await pass(9, T(12))).toBe(false); expect((await Promise.all([pass(11, T(12)), pass(11, T(13)), pass(11, T(14))])).filter(Boolean)).toHaveLength(1);
    const rec = async (x: string, t: string) => (await desk("select app.mfa_recover($1,$2,$3) as n", [u, x, t]))[0]!.n; expect((await Promise.all([rec("h3", T(15)), rec("h3", T(16))])).sort()).toEqual([9, null]); expect(await rec("h3", T(17))).toBeNull(); expect(await rec("nope", T(17))).toBeNull();
    await expect(as("super_admin", "select app.reset_second_step($1)", [id.super_admin])).rejects.toThrow(/Another Super Admin/); await expect(as("admin", "select app.reset_second_step($1)", [id.super_admin])).rejects.toThrow(/Super Admin/);
    await as("super_admin", "select app.reset_second_step($1)", [u]); expect(await root("select 1 from app.mfa_passes where user_id = $1", [u])).toEqual([]); expect((await half("admin", "select step from app.my_access()"))[0]!.step).toBe("enrol"); expect(await rec("h4", T(18))).toBeNull(); expect(await pass(99, T(18))).toBe(false); expect(await begin("admin", c)).toBe(false);
  });
  it("gives a setup code to whoever a running Google session belongs to, and to nobody else", async () => {
    const hash = (n: number) => String(n).padStart(64, "e"), ask = async (h: string) => (await desk("select app.google_setup_code($1) as c", [h]))[0]!.c as string | null, sit = (h: string, who: string, until = "1 hour") => root("insert into public.google_sessions(token_hash, user_id, expires_at) values ($1, $2, now() + $3::interval)", [h, id[who], until]);
    await root("delete from app.mfa_factors where user_id = $1", [id.viewer]);
    expect(await ask(hash(1))).toBeNull(); await sit(hash(1), "viewer", "-1 minute"); expect(await ask(hash(1))).toBeNull(); // none, or run out
    await sit(hash(2), "viewer"); const c = (await ask(hash(2)))!; expect(c).toMatch(/^([0-9A-F]{4}-){3}[0-9A-F]{4}$/); expect(await begin("admin", c)).toBe(false); expect(await begin("viewer", c)).toBe(true); expect(await enrol("viewer", c, 5, T(77))).toBe(true);
    expect(await ask(hash(2))).toBeNull(); // an app that is set up is never replaced this way
    await root("delete from public.google_sessions where token_hash like 'eee%'");
  });
  it("lets single people in without the app when a Super Admin says so, never a Super Admin, and only until it is taken back", async () => {
    const role = async (w: string) => (await half(w, "select app.current_role_slug() as r"))[0]!.r, set = (by: string, who: string, needed: boolean, q = as) => q(by, "select app.set_step_needed($1, $2)", [id[who], needed]), free = async () => (await as("super_admin", "select x from app.steps_not_needed() x")).map((r) => r.x);
    for (const who of ["admin", "viewer", "coordinator"]) await expect(set(who, "event_admin", false), who).rejects.toThrow(/Super Admin/); await expect(set("super_admin", "event_admin", false, half)).rejects.toThrow(/Super Admin/); await expect(set("super_admin", "event_admin", false, around)).rejects.toThrow(/Super Admin/);
    await root("update app.mfa_passes set verified_at = now() - interval '16 minutes'"); await expect(set("super_admin", "event_admin", false)).rejects.toThrow(/Confirm that it is you/); await passAll(pg);
    for (const who of ["super_admin", "other_super", "player", "coordinator"]) await expect(set("super_admin", who, false), who).rejects.toThrow(/always needs/); expect(await free()).toEqual([]); expect(await role("event_admin")).toBeNull();
    await set("super_admin", "event_admin", false); await set("super_admin", "event_admin", false); expect(await free()).toEqual([id.event_admin]); expect(await role("event_admin")).toBe("event_admin"); expect((await half("event_admin", "select step from app.my_access()"))[0]!.step).toBeNull();
    expect(await role("media_admin")).toBeNull(); expect((await around("event_admin", "select app.current_role_slug() as r"))[0]!.r).toBeNull(); // nobody else, and not around the website
    await expect(half("event_admin", "select x from app.steps_not_needed() x")).rejects.toThrow(/Super Admin/);
    expect((await root("select count(*)::int as n from public.activity_logs where action = 'app_not_needed'"))[0]!.n).toBe(1);
    await set("super_admin", "event_admin", true); expect(await role("event_admin")).toBeNull(); expect(await free()).toEqual([]);
    // made a Super Admin: the app is needed at once, and stays needed after going back
    await set("super_admin", "event_admin", false); await as("super_admin", "select app.set_user_access($1, 'super_admin', true)", [id.event_admin]); expect(await role("event_admin")).toBeNull(); await passAll(pg); await as("super_admin", "select app.set_user_access($1, 'event_admin', true)", [id.event_admin]); expect(await role("event_admin")).toBeNull(); expect(await free()).toEqual([]);
  });
  it("shows secrets and sign-in tools to nobody but the server's own role", async () => {
    for (const q of [(s: string) => anon(s), (s: string) => as("super_admin", s), (s: string) => around("super_admin", s)]) {
      for (const t of ["mfa_factors", "mfa_codes", "mfa_passes", "mfa_invites", "mfa_exempt", "media_removals", "audit_trail", "rate_hits"]) await expect(q(`select * from app.${t}`), t).rejects.toThrow(/permission denied/);
      for (const f of [`mfa_secret('${id.admin}')`, `mfa_begin('${id.admin}','x')`, `mfa_pass('${id.admin}',1,'x','{}')`, `mfa_recover('${id.admin}','x','x')`, "take('x',1,1)", "sign_in_email('x')", `make_setup_code('${id.admin}')`, "google_setup_code('x')", `step_needed('${id.admin}','admin')`, `setup_code_fits('${id.admin}','x')`, `mfa_open('${id.admin}','x','x')`, `mfa_enrol('${id.admin}','x',1,'x','{}')`, `must_choose_password('${id.admin}')`, `second_step_done('${id.admin}')`, `written_role('${id.admin}')`]) await expect(q(`select app.${f}`), f).rejects.toThrow(/permission denied/);
    }
    for (const t of ["mfa_factors", "mfa_codes", "mfa_passes", "audit_trail", "rate_hits", "profiles", "shirt_ballots"].map((t) => (t.startsWith("mfa") || ["audit_trail", "rate_hits"].includes(t) ? `app.${t}` : `public.${t}`))) await expect(desk(`select * from ${t}`), t).rejects.toThrow(/permission denied/);
  });
  it("gives no function to everyone by accident, and pins every privileged one", async () => {
    expect(await root("select p.proname from pg_proc p where p.pronamespace = 'app'::regnamespace and p.prosecdef and not exists (select from unnest(p.proconfig) c where c like 'search_path=%')")).toEqual([]);
    const open = (await root("select p.proname as n from pg_proc p where p.pronamespace = 'app'::regnamespace and has_function_privilege('anon', p.oid, 'execute') and p.prorettype <> 'trigger'::regtype order by 1")).map((r) => r.n);
    expect([...new Set(open)]).toEqual(["current_role_slug", "has_role", "is_staff", "is_super", "may_register", "record_page_view", "record_registration_click", "shown_media"]);
    expect(await root("select c.relname from pg_class c where c.relkind = 'r' and c.relnamespace in ('public'::regnamespace, 'app'::regnamespace) and not c.relrowsecurity and c.relname <> 'migrations'")).toEqual([]);
  });
  it("counts tries for all servers together", async () => {
    const take = async (k: string, n = 1) => (await desk("select app.take($1, 3, 600, $2) as ok", [k, n]))[0]!.ok;
    expect([await take("a"), await take("a"), await take("a"), await take("a"), await take("b")]).toEqual([true, true, true, false, true]); expect(await take("c", 25)).toBe(false);
    await root("update app.rate_hits set slot = slot - 1"); expect(await take("a")).toBe(true); // the next ten minutes
  });
  it("keeps a permanent record that clearing the log does not touch and tampering breaks", async () => {
    const check = async () => (await as("super_admin", "select * from app.audit_check()"))[0]!; const start = Number((await check()).entries);
    await desk("select app.record_sign_in('dashboard','password','admin@x.test','wrong')"); await as("super_admin", "select app.set_user_access($1, null, true)", [id.player]);
    await as("super_admin", "select app.log_activity('clear','x',null,'y')").catch(() => {});
    const c = await check(); expect(Number(c.entries)).toBeGreaterThanOrEqual(start + 2); expect(c.broken).toBeNull();
    await as("super_admin", "select app.clear_log('changes')"); await as("super_admin", "select app.clear_log('sign-ins')"); expect(Number((await check()).entries)).toBeGreaterThan(Number(c.entries)); expect((await check()).broken).toBeNull();
    for (const sql of ["update app.audit_trail set actor = 'someone else'", "delete from app.audit_trail", "truncate app.audit_trail"]) await expect(root(sql), sql).rejects.toThrow(/cannot be changed/);
    await expect(as("admin", "select * from app.audit_check()")).rejects.toThrow(/Super Admin/);
    // someone with the database owner's password can switch the guard off. The record then shows where
    const seq = Number((await check()).entries) - 2; await pg.exec("alter table app.audit_trail disable trigger final"); await root("update app.audit_trail set actor = 'x' where seq = $1", [seq]); expect(Number((await check()).broken)).toBe(seq);
    await root("delete from app.audit_trail where seq = $1", [seq]); expect(Number((await check()).broken)).toBe(seq + 1); await pg.exec("alter table app.audit_trail enable trigger final");
  });
  it("leaves voters and players out of the permanent record", async () => {
    await root("insert into public.activity_logs(actor_id, actor_email, action, entity, summary) values ($1, 'super_admin@x.test', 'delete', 'shirt_votes', 'the vote of student@vitapstudent.ac.in')", [id.super_admin]);
    const [t] = await root("select actor, detail from app.audit_trail order by seq desc limit 1"); expect(t).toEqual({ actor: "super_admin@x.test", detail: "" });
  });
  it("lists a picture for visitors only once something published uses it", async () => {
    const add = async (n: string) => (await root("insert into public.media(path, url, alt, mime, width, height, bytes, rights_confirmed) values ($1, '/media/' || $1, $1, 'image/webp', 1, 1, 1, true) returning id", [n]))[0]!.id as string, seen = async (m: string) => (await anon("select 1 from public.media where id = $1", [m])).length > 0;
    const loose = await add("loose.webp"), secret = await add("secret.webp"); expect(await seen(loose)).toBe(false);
    const a = (await root("insert into public.artists(name, slug, image_id, status, is_revealed, edition_id) select 'Secret guest', 'secret-guest', $1, 'published', false, id from public.festival_editions limit 1 returning id", [secret]))[0]!.id;
    expect(await seen(secret)).toBe(false); expect(await half("player", "select 1 from public.media where id = $1", [secret])).toEqual([]); expect(await as("media_admin", "select 1 from public.media where id = $1", [secret])).toHaveLength(1);
    await root("update public.artists set is_revealed = true where id = $1", [a]); expect(await seen(secret)).toBe(true); await root("update public.artists set status = 'draft' where id = $1", [a]); expect(await seen(secret)).toBe(false);
    await root("update public.site_settings set value = value || '{\"campusMapImage\":\"/media/loose.webp\"}' where key = 'general'"); if ((await root("select 1 from public.site_settings where key = 'general'")).length) expect(await seen(loose)).toBe(true);
  });
  it("finds the older public pictures also when something is published without a picture", async () => {
    const add = async (n: string, url: string) => (await root("insert into public.media(path, url, alt, mime, width, height, bytes, rights_confirmed) values ($1, $2, $1, 'image/webp', 1, 1, 1, true) returning id", [n, url]))[0]!.id as string;
    const old = await add("old.webp", "https://store.example/old.webp"), used = await add("used.webp", "https://store.example/used.webp"), code = await add("code.webp", "/art/code.webp");
    await root("insert into public.artists(name, slug, image_id, status, is_revealed, edition_id) select v.n, v.n, v.i, 'published', true, e.id from (values ('with-picture', $1::uuid), ('without-picture', null)) v(n, i), (select id from public.festival_editions limit 1) e", [used]);
    expect((await root("select count(*)::int as n from app.shown_media() s(id) where s.id is null"))[0]!.n).toBe(1); // the empty line that once hid every older picture
    const found = (await as("super_admin", `select id from public.media where ${OLD_PUBLIC}`)).map((r) => r.id); expect(found).toContain(old); expect(found).toContain(used); expect(found).not.toContain(code); // those on show move too: visitors get them through /media/<name>
  });
  it("does not tell visitors who may see the live counts", async () => { await expect(anon("select results_for from public.shirt_polls")).rejects.toThrow(/permission denied/); expect((await anon("select title from public.shirt_polls")).length).toBeGreaterThan(0); });
  it("does not fill up with made-up page addresses", async () => {
    await root("insert into public.page_views(day, path, theme_slug, views) select (now() at time zone 'Asia/Kolkata')::date, '/x' || g, 'maya', 1 from generate_series(1, 2000) g");
    await anon("select app.record_page_view('/brand-new', 'maya')"); await anon("select app.record_page_view('/x7', 'maya')");
    expect((await root("select path, views from public.page_views where path in ('/brand-new','/x7')"))).toEqual([{ path: "/x7", views: 2 }]);
  });
  it("lets a first password open one thing only, for three days", async () => {
    await as("super_admin", "select app.gave_first_password($1)", [id.viewer]); const [v] = await half("viewer", "select first_password_until as t from app.my_access()"); const days = (+new Date(v!.t) - Date.now()) / 86_400_000; expect(days).toBeGreaterThan(2.9); expect(days).toBeLessThan(3.1);
    await as("viewer", "select app.password_changed()"); expect((await half("viewer", "select first_password_until as t from app.my_access()"))[0]!.t).toBeNull();
  });
});
