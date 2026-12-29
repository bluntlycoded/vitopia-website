// The limits when the shared count works, when many servers use it at once, and when the database is away.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { textOf, type Query } from "@/lib/database/query";
import { beforeAll, beforeEach, expect, it, vi } from "vitest";
const S = vi.hoisted(() => ({ pg: null as unknown as PGlite, down: false, asked: 0 }));
vi.mock("@/lib/env", () => ({ env: { authSecret: () => "a".repeat(40) } }));
vi.mock("@/lib/database/client", () => ({ asGoogleDesk: async (fn: (sql: (q: Query, p?: unknown[]) => Promise<unknown[]>) => Promise<unknown>) => { S.asked++; if (S.down) throw new Error("connect ETIMEDOUT"); return S.pg.transaction((t) => fn(async (q, p = []) => (await t.query(textOf(q), p)).rows)); } }));
/** Another server: the same code with a memory of its own. */
const server = async () => { vi.resetModules(); return import("@/lib/auth/rate-limit"); };
beforeAll(async () => { S.pg = await PGlite.create(); await S.pg.exec("create schema if not exists app"); await S.pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8")); for (const f of readdirSync("supabase/migrations").sort()) await S.pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8")); vi.spyOn(console, "error").mockImplementation(() => {}); });
beforeEach(async () => { S.down = false; S.asked = 0; await S.pg.query("delete from app.rate_hits"); });
it("counts tries on ten servers as one, also when they come together", async () => {
  const all = await Promise.all(Array.from({ length: 10 }, server)), got = await Promise.all(all.flatMap((s) => Array.from({ length: 5 }, () => s.guard(["login:x", 8, 600])))); expect(got.filter((g) => g === "ok")).toHaveLength(8); expect(got.filter((g) => g === "over")).toHaveLength(42);
});
it("refuses signing in, codes and votes while the shared count is away, and ordinary pages go on", async () => {
  S.down = true; const s = await server(); expect(await s.guard(["login:y", 8, 600])).toBe("down"); expect(await s.limit("upload:y", 3, 600)).toBe(true); expect(await s.limitBulk("view:y", 100, 60)).toBe(true);
  for (let i = 0; i < 3; i++) await s.limit("upload:y", 3, 600); expect(await s.limit("upload:y", 3, 600)).toBe(false); // this server's own count still stands
  S.down = false; expect(await s.guard(["login:y", 8, 600])).toBe("ok");
});
it("asks one question for several counts, in order, and does not count for the second when the first is full", async () => {
  const s = await server(); for (let i = 0; i < 2; i++) expect(await s.guard(["login-ip:a", 2, 600], ["login-name:n", 9, 600])).toBe("ok"); expect(S.asked).toBe(2);
  const other = await server(); expect(await other.guard(["login-ip:a", 2, 600], ["login-name:n", 9, 600])).toBe("over"); // the first server used both up
  expect((await S.pg.query<{ k: string; n: number }>("select split_part(key, ':', 1) as k, n from app.rate_hits order by 1")).rows).toEqual([{ k: "login-ip", n: 3 }, { k: "login-name", n: 2 }]);
});
it("does not ask the database again once this server knows the answer, so a flood costs nothing there", async () => { const s = await server(); for (let i = 0; i < 500; i++) await s.guard(["step:z", 8, 600]); expect(S.asked).toBe(8); });
it("keeps no address or email in the table", async () => { const s = await server(); await s.guard(["login-name:someone@vitap.ac.in", 8, 600]); expect(JSON.stringify((await S.pg.query("select key from app.rate_hits")).rows)).not.toContain("someone"); });
