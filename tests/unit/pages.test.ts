// Which addresses exist, what the page counter takes, who may listen to live changes, and where weaknesses can be reported.
import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { textOf, type Query } from "@/lib/database/query";
const S = vi.hoisted(() => ({ pg: null as unknown as PGlite, events: [] as string[] })), SECRET = "p".repeat(40), HOME = "https://fest.test";
vi.mock("@/lib/env", () => ({ env: { authSecret: () => SECRET, siteUrl: () => HOME } }));
vi.mock("@/lib/security-log", () => ({ securityEvent: (e: string) => { S.events.push(e); } }));
vi.mock("@/lib/database/client", () => { const as = (role: string) => <T,>(fn: (sql: (q: Query, p?: unknown[]) => Promise<unknown[]>) => Promise<T>) => S.pg.transaction(async (t) => { await t.query("select set_config('role', $1, true)", [role]); return fn(async (q, p = []) => (await t.query(textOf(q), p)).rows); }); return { asPublic: as("anon"), asGoogleDesk: as("google_desk") }; });
import { FILES, isServed, PAGES } from "@/lib/public-pages";
import { readViewPass, VIEWS_PER_PASS, viewPass } from "@/lib/view-pass";
import { policyTxt, securityTxt } from "@/lib/disclosure";
import { csp } from "@/lib/csp";
const folders = (d: string) => readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
const q = async <T = Record<string, unknown>,>(s: string, p: unknown[] = []) => (await S.pg.query<T>(s, p)).rows;
beforeAll(async () => {
  S.pg = await PGlite.create(); await S.pg.exec("create schema if not exists app"); await S.pg.exec(readFileSync("supabase/local/00_supabase_shim.sql", "utf8"));
  // the parts of Supabase Realtime that the rule stands on
  await S.pg.exec("create schema realtime; create table realtime.messages (topic text, extension text); alter table realtime.messages enable row level security; create function realtime.topic() returns text language sql stable as $$ select nullif(current_setting('realtime.topic', true), '') $$; grant usage on schema realtime to anon, authenticated; grant select, insert on realtime.messages to anon, authenticated;");
  for (const f of readdirSync("supabase/migrations").sort()) await S.pg.exec(readFileSync(`supabase/migrations/${f}`, "utf8")); await S.pg.exec(readFileSync("supabase/seed.sql", "utf8"));
});
afterEach(() => vi.unstubAllEnvs());

describe("addresses", () => {
  it("are exactly the pages and files that exist", () => {
    const own = folders("src/app/(public)").filter((d) => d !== "page-not-found").map((d) => `/${d}`); expect([...PAGES].sort()).toEqual(["/", ...own].sort()); expect([...FILES].sort()).toEqual(folders("public").sort());
    const walk = (d: string, at: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`, e.name.startsWith("(") ? at : `${at}/${e.name}`) : /^(page|route)\.tsx?$/.test(e.name) ? [at || "/"] : []));
    const hidden = /^\/(admin|portal|shirt-vote|api\/digilocker)(\/|$)|^\/page-not-found$|^\/\[\.\.\.missing\]$/;
    for (const p of walk("src/app", "")) { const path = p.replace("[[...slug]]", "x").replace("[...path]", "a.webp").replace(/\[\w+\]/g, "abc"); if (hidden.test(path)) expect(isServed(path), path).toBe(false); else expect(isServed(path) || path.startsWith("/media/"), path).toBe(true); }
  });
  it("leave out everything else", () => { for (const p of ["/admin", "/admin/login", "/portal", "/shirt-vote", "/zzz", "/radio", "/api", "/api/viewx", "/api/digilocker/start", "/vx-homes", "/.env", "/wp-login.php", "/events/a/b", "/.well-known/other"]) expect(isServed(p), p).toBe(false); });
});
describe("the page counter", () => {
  const send = async (b: unknown, headers: Record<string, string> = {}) => { const { POST } = await import("@/app/api/view/route"); return (await POST(new Request(`${HOME}/api/view`, { method: "POST", headers: { "Content-Type": "application/json", Origin: HOME, "Sec-Fetch-Site": "same-origin", "x-forwarded-for": "203.0.113.9", ...headers }, body: JSON.stringify(b) }))).status; };
  const counted = async () => Object.fromEntries((await q<{ path: string; n: number }>("select path, sum(views)::int as n from public.page_views group by 1")).map((r) => [r.path, r.n])); let theme = "", slug = "";
  beforeEach(async () => { vi.resetModules(); vi.stubEnv("SITE_URL", HOME); S.events.length = 0; await q("delete from public.page_views"); await q("delete from app.rate_hits"); theme = (await q<{ slug: string }>("select t.slug from public.site_state s join public.themes t on t.id = s.active_theme_id"))[0]!.slug; slug = (await q<{ slug: string }>("select slug from public.events where status = 'published' limit 1"))[0]!.slug; });
  it("counts real pages", async () => { const pass = viewPass()!; for (const path of ["/", "/sports", "/sports", `/events/${slug}`]) expect(await send({ path, theme, pass })).toBe(204); expect(await counted()).toEqual({ "/": 1, "/sports": 2, [`/events/${slug}`]: 1 }); });
  it("counts nothing for made-up pages, unpublished or unknown entries, and themes that are not on", async () => {
    await q("update public.events set status = 'draft' where slug = $1", [slug]); const pass = viewPass()!;
    for (const path of ["/pentest-nonexistent", "/admin", "/vitapadmins", "/events/made-up", `/events/${slug}`, "/editions/1999", "/events/' or 1=1 --", "/%2e%2e", "/sports/x", "/Sports"]) expect(await send({ path, theme, pass }), path).toBe(204);
    expect(await send({ path: "/", theme: theme === "maya" ? "navarasa" : "maya", pass })).toBe(204); expect(await send({ path: "/", theme: "none", pass })).toBe(400); expect(await send({ path: "/", theme, pass, views: 999 })).toBe(400); expect(await send({ path: ["/"], theme, pass })).toBe(400); expect(await counted()).toEqual({});
    await q("update public.events set status = 'published' where slug = $1", [slug]);
  });
  it("listens only to its own pages: not to neighbours, other sites or tools that name no origin", async () => {
    const b = { path: "/", theme, pass: viewPass()! };
    for (const h of [{ Origin: "https://evil.example", "Sec-Fetch-Site": "cross-site" }, { Origin: "https://other.fest.test", "Sec-Fetch-Site": "same-site" }, { Origin: HOME, "Sec-Fetch-Site": "same-site" }, { Origin: "http://fest.test" }, { Origin: `${HOME}.evil.example` }, { Origin: "null" }, { Origin: "" }, { "Content-Type": "text/plain" }]) expect(await send(b, h as unknown as Record<string, string>), JSON.stringify(h)).toBe(403);
    expect(await counted()).toEqual({});
  });
  it("wants a pass of ours that is not over, and each pass counts a limited number of views", async () => {
    const good = viewPass()!, [id, end, sig] = good.split("."); expect(readViewPass(good)).toBe(id); expect(readViewPass(good, Date.now() + 13 * 3600_000)).toBeNull();
    for (const pass of ["", "a.b.c", `${id}.${end}`, `${id}x.${end}.${sig}`, `${id}.${(parseInt(end!, 36) + 9).toString(36)}.${sig}`, `${good}.x`]) { expect(readViewPass(pass), pass).toBeNull(); expect(await send({ path: "/", theme, pass })).toBe(204); }
    expect(await counted()).toEqual({}); for (let i = 0; i < VIEWS_PER_PASS + 40; i++) await send({ path: "/", theme, pass: good }); expect(await counted()).toEqual({ "/": VIEWS_PER_PASS });
  });
  it("counts a whole campus behind one address, but not a flood, and says so once", async () => {
    for (let i = 0; i < 1000; i++) await send({ path: "/", theme, pass: viewPass()! }); // a thousand people in one minute
    expect(await counted()).toEqual({ "/": 900 }); expect(S.events).toEqual(["rate_limited"]);
    await send({ path: "/", theme, pass: viewPass()! }, { "x-forwarded-for": "198.51.100.7" }); expect(await counted()).toEqual({ "/": 901 }); // other addresses go on
  }, 60_000);
});
describe("live changes", () => {
  const see = (role: string, topic: string) => S.pg.transaction(async (t) => { await t.query("insert into realtime.messages(topic, extension) values ($1, 'broadcast'), ($1, 'presence')", [topic]); await t.query("select set_config('role', $1, true), set_config('realtime.topic', $2, true)", [role, topic]); const n = (await t.query("select 1 from realtime.messages")).rows.length; await t.rollback(); return n; });
  it("can be listened to on one channel only, and nobody can send", async () => {
    expect(await see("anon", "site_state")).toBe(1); for (const t of ["pentest", "site_state2", "", "SITE_STATE"]) expect(await see("anon", t), t).toBe(0);
    for (const topic of ["site_state", "other"]) for (const role of ["anon", "authenticated"]) await expect(S.pg.transaction(async (t) => { await t.query("select set_config('role', $1, true), set_config('realtime.topic', $2, true)", [role, topic]); await t.query("insert into realtime.messages(topic, extension) values ($1, 'broadcast')", [topic]); })).rejects.toThrow(/row-level security/);
  });
  it("are asked for on a private channel", () => expect(readFileSync("src/components/shared/ThemeWatcher.tsx", "utf8")).toMatch(/channel\("site_state", \{ config: \{ private: true \} \}\)/));
});
describe("where to report a weakness", () => {
  it("is shown only with a contact the owner has set, and never past its date", async () => {
    vi.stubEnv("SITE_URL", HOME); vi.stubEnv("SECURITY_CONTACT", ""); expect(securityTxt().status).toBe(404); expect(policyTxt().status).toBe(404); for (const bad of ["someone@fest.test", "http://fest.test/x", "mailto:x", "mailto:a@b.test\nContact: mailto:c@d.test"]) { vi.stubEnv("SECURITY_CONTACT", bad); expect(securityTxt().status, bad).toBe(404); }
    vi.stubEnv("SECURITY_CONTACT", "mailto:security@fest.test"); const r = securityTxt(Date.parse("2027-01-10")), t = await r.text(); expect(r.status).toBe(200); expect(r.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(t).toMatch(/^Contact: mailto:security@fest\.test\nExpires: \d{4}-\d\d-\d\dT[\d:.]+Z\nPreferred-Languages: en\nCanonical: https:\/\/fest\.test\/\.well-known\/security\.txt\nPolicy: https:\/\/fest\.test\/\.well-known\/security-policy\.txt\n$/); expect(Date.parse(/Expires: (.*)/.exec(t)![1]!) - Date.parse("2026-12-29")).toBeLessThan(366 * 86400_000); expect(securityTxt(Date.parse("2028-01-01")).status).toBe(404);
  });
});
describe("the content policy", () => {
  const rule = (z: "public" | "desk" | "vote") => Object.fromEntries(csp(z, { nonce: "N", dev: false, supabase: "db.test" }).split("; ").map((r) => { const [k, ...v] = r.split(" "); return [k, v]; })) as Record<string, string[]>;
  it("names YouTube's two script folders and nothing wider", () => { expect(rule("public")["script-src"]).toEqual(["'self'", "'nonce-N'", "https://www.youtube.com/iframe_api", "https://www.youtube.com/s/player/"]); for (const z of ["desk", "vote"] as const) expect(rule(z)["script-src"]!.join()).not.toContain("youtube"); });
  it("lets no script or style sheet in without its code", () => { for (const z of ["public", "desk", "vote"] as const) { const r = rule(z); expect(r["style-src-elem"], z).toEqual(["'self'", "'nonce-N'"]); expect(r["script-src"]!.join(), z).not.toMatch(/unsafe|\*/); expect(r["script-src-attr"], z).toEqual(["'none'"]); expect(r["object-src"], z).toEqual(["'none'"]); } });
});
