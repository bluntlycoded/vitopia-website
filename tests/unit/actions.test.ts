// Every action of the dashboard and the sports portal, called directly, as someone who skipped the pages would: nobody signed in, someone without a role, and a database that is down.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Query } from "@/lib/database/query";
import { textOf } from "@/lib/database/query";
const S = vi.hoisted(() => ({ user: null as unknown, down: false, asked: [] as string[], recorded: 0, limits: [] as string[] }));
const gone = () => Object.assign(new Error("connect ECONNREFUSED 10.0.0.1:5432 user=secret_name"), { code: "ECONNREFUSED" });
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-vitopia-path": "/portal" }), cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {}, getAll: () => [] }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, revalidateTag: () => {}, updateTag: () => {}, unstable_cache: (f: unknown) => f, cacheTag: () => {}, cacheLife: () => {} }));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw Object.assign(new Error("NEXT_REDIRECT"), { to }); }, notFound: () => { throw new Error("NOT_FOUND"); } }));
vi.mock("@/lib/portal", async (real) => ({ ...(await real<object>()), portalUrl: () => "https://fest.test/portal" }));
vi.mock("@/lib/security-log", () => ({ securityEvent: () => {} }));
vi.mock("@/lib/auth/session", async () => {
  const { can } = await import("@/lib/auth/permissions"); class ForbiddenError extends Error { constructor() { super("Your role does not allow this change."); this.name = "ForbiddenError"; } }
  const getUser = async () => { if (S.down) throw gone(); return S.user as { role: never } | null; };
  return { ForbiddenError, getUser, requireStaff: getUser, authorise: async (area: never) => { const u = await getUser(); if (!u || !can(u.role, area)) throw new ForbiddenError(); return u; } };
});
vi.mock("@/lib/database/client", () => {
  const as = (who: string) => async (...a: unknown[]) => { const fn = a.at(-1) as (sql: (q: Query, p?: unknown[]) => Promise<unknown[]>) => unknown; if (S.down) throw gone(); return fn(async (q) => { S.asked.push(`${who}: ${textOf(q)}`); return []; }); };
  return { asUser: as("user"), asPublic: as("public"), asGoogleDesk: as("desk"), asVoteDesk: as("vote") };
});
import * as admin from "@/app/admin/actions";
import * as portal from "@/app/(portal)/portal/actions";

const ID = "11111111-1111-4111-8111-111111111111";
/** Doors that are open to someone who is not signed in yet. They have limits and tests of their own (security.spec.ts, limits.test.ts). */
const DOORS = ["signIn", "signOut", "sendCode", "verifyCode", "leave", "staffSignIn", "staffSignOut"];
const all = Object.entries({ ...admin, ...portal }).filter(([n, f]) => typeof f === "function" && !DOORS.includes(n)) as [string, (...a: unknown[]) => Promise<unknown>][];
const form = () => { const f = new FormData(); for (const [k, v] of Object.entries({ email: "a@b.test", role: "super_admin", password: "Long-enough-9-password", code: "123456", setup: "AAAA-BBBB-CCCC-DDDD" })) f.set(k, v); return f; };
/** Arguments of every shape, so that no action gets away with stumbling over them first. */
const ARGS = [() => [ID, ID, ID], () => ["events", ID, "published"], () => ["events", null, { title: "x" }], () => [null, form()], () => [form()], () => ["maya", {}], () => ["shirt", true], () => [true], () => [ID, "super_admin", true], () => [ID, form()]];
const outcome = async (f: (...a: unknown[]) => Promise<unknown>, a: unknown[]) => { try { const r = await f(...a); return { ok: !!(r as { ok?: boolean } | null)?.ok, text: JSON.stringify(r) ?? "" }; } catch (e) { return { ok: false, text: "", thrown: (e as Error).message }; } };
beforeEach(() => { S.user = null; S.down = false; S.asked.length = 0; vi.spyOn(console, "error").mockImplementation(() => {}); });

describe("every action", () => {
  it("is on the list", () => { expect(all.length).toBeGreaterThan(55); });
  it("would be noticed if it did something: a Super Admin's reach the database", async () => {
    S.user = { id: ID, email: "a@b.test", role: "super_admin", todo: null }; let reached = 0; for (const [n, f] of all.filter(([n]) => n in admin)) { S.asked.length = 0; for (const a of ARGS) await outcome(f, a()); if (S.asked.some((q) => q.startsWith("user:"))) reached++; else console.info("not reached", n); } expect(reached).toBeGreaterThan(25);
  });
  it.each(all)("%s does nothing for someone who is not signed in", async (_name, f) => {
    for (const a of ARGS) { const r = await outcome(f, a()); expect(r.ok).toBe(false); } expect(S.asked.filter((q) => q.startsWith("user:"))).toEqual([]);
  });
  it.each(all.filter(([n]) => n in admin && n !== "withdrawRequest"))("%s changes nothing for someone without a role", async (_name, f) => { // withdrawing is refused by the database to all but the one who asked (approvals.test.ts)
    S.user = { id: ID, email: "a@b.test", role: null, todo: null }; for (const a of ARGS) expect((await outcome(f, a())).ok).toBe(false); expect(S.asked.filter((q) => /insert|update|delete|app\.(?!password_changed)/i.test(q) && q.startsWith("user:"))).toEqual([]);
  });
  it.each(all)("%s fails shut when the database is down, and gives nothing away", async (_name, f) => {
    S.down = true; for (const a of ARGS) { const r = await outcome(f, a()); expect(r.ok).toBe(false); expect(r.text).not.toMatch(/ECONNREFUSED|10\.0\.0\.1|secret_name/); }
  });
});
