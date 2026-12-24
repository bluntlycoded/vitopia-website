import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { state, watch } from "./helpers";
const V = "/merchvoting", O = "http://localhost:3100";
test.describe("T-shirt vote", () => {
  test("lives only at its own address, behind its own rules", async ({ page, request }) => {
    const out = watch(page); await page.goto(V); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Voting is closed"); expect(out).toEqual([]);
    const h = (await request.get(V)).headers(); expect(h["x-frame-options"]).toBe("DENY"); expect(h["content-security-policy"]).toContain("frame-ancestors 'none'"); expect(h["content-security-policy"]).not.toContain("youtube"); expect(h["x-robots-tag"]).toContain("noindex");
    for (const p of ["/shirt-vote", "/shirt-vote/me", "/shirt-vote/cast", `${V}/admin`]) expect((await request.get(p)).status(), p).toBe(404);
  });
  test("refuses votes without a campus sign-in or from other pages", async ({ request }) => {
    const data = { picks: ["00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000002", "00000000-0000-4000-8000-000000000003"], pass: "" };
    expect((await request.post(`${V}/cast`, { data })).status()).toBe(403); expect((await request.post(`${V}/cast`, { data, headers: { Origin: "https://evil.test" } })).status()).toBe(403); expect((await request.post(`${V}/cast`, { data, headers: { Origin: O } })).status()).toBe(401);
    expect((await request.post(`${V}/test-voter`, { data: { email: "a@gmail.com" }, headers: { Origin: O } })).status()).toBe(403);
    expect((await request.post(`${V}/test-voter`, { data: { email: "a@vitap.ac.in" }, headers: { Origin: O } })).status()).toBe(204); expect((await request.post(`${V}/cast`, { data, headers: { Origin: O } })).status()).toBe(409);
    const r = await request.post(`${V}/google/back`, { form: { id_token: "a.b.c" }, maxRedirects: 0 }); expect([r.status(), r.headers().location]).toEqual([303, `${O}${V}?no=google`]);
  });
  const id = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`, designs = (n: number) => Array.from({ length: n }, (_, i) => ({ id: id(i + 1), n: i + 1, front: "/brand/vitopia-logo.webp", back: null, frontFull: false, backFull: false }));
  const board = { title: "Test", open: true, soon: false, opens: null, closes: null, ranked: true, ready: true, siteKey: null, announced: false };
  test("asks for the sign-in first, and sends no shirts before it", async ({ page, request }) => {
    const b = await (await request.get(`${V}/board.json`)).json(); expect(Object.keys(b).sort()).toEqual(Object.keys(board).sort());
    const me = await (await request.get(`${V}/me`)).json(); expect(me).toMatchObject({ email: null, vote: null, shirts: [], results: null });
    await page.route("**/board.json", (r) => r.fulfill({ json: board })); await page.goto(V);
    await expect(page.getByRole("heading", { name: "Sign in to see the shirts" })).toBeVisible(); await expect(page.getByRole("link", { name: "Continue with Google" })).toHaveAttribute("href", `${V}/google`); await expect(page.locator(".vt-card, .vt-lock, canvas, input")).toHaveCount(0);
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]!.html.slice(0, 160)}`)).toEqual([]);
    await page.goto(`${V}?no=domain`); await expect(page.getByRole("alert").filter({ hasText: "not a campus Google account" })).toBeVisible();
  });
  test("tells someone who voted so at once, and shows the saved vote, not new picks", async ({ page }) => {
    let who: { email: string | null; vote: string[] | null } = { email: "a@vitap.ac.in", vote: null };
    await page.route("**/board.json", (r) => r.fulfill({ json: board })); await page.route("**/merchvoting/me", (r) => r.fulfill({ json: { ...who, shirts: who.email ? designs(9) : [], results: null } })); await page.route("**/merchvoting/leave", (r) => { who = { email: null, vote: null }; return r.fulfill({ status: 204 }); });
    const picks = page.getByRole("button", { name: /^Pick shirt/ }), spots = page.locator(".vt-spots"), h1 = page.getByRole("heading", { level: 1 }), lock = page.locator(".vt-lock");
    await page.goto(V); for (const n of [7, 8, 9]) await page.getByRole("button", { name: `Pick shirt ${n}`, exact: true }).click(); await expect(lock).toBeVisible();
    who = { email: "a@vitap.ac.in", vote: [id(1), id(2), id(3)] }; await page.goto(`${V}?in`);
    await expect(h1).toHaveText("You have already voted"); for (const n of [1, 2, 3]) await expect(spots.locator(`[data-place="${n}"]`)).toContainText(`No. ${n}`); await expect(page.getByRole("dialog")).toHaveCount(0); await expect(lock).toHaveCount(0); await expect(picks).toHaveCount(0);
    await page.reload(); await expect(h1).toHaveText("Your vote is in"); await expect(spots.locator('[data-place="1"]')).toContainText("No. 1");
    await page.getByRole("button", { name: "Sign out" }).click(); await expect(page.getByRole("heading", { name: "Sign in to see the shirts" })).toBeVisible(); await expect(page.locator(".vt-card, [data-shirt]")).toHaveCount(0); // nothing is left behind for the next person
  });
  test("shows many shirts in pages, in a new order each time", async ({ page }) => {
    await page.route("**/board.json", (r) => r.fulfill({ json: board })); await page.route("**/merchvoting/me", (r) => r.fulfill({ json: { email: "a@vitap.ac.in", vote: null, shirts: designs(70), results: null } }));
    const rack = page.locator(".vt-card"), next = page.getByRole("button", { name: "Next", exact: true }), order = async () => { await expect(rack.first()).toBeVisible(); return rack.evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.design!)); };
    await page.goto(V); const one = await order(); expect(one).toHaveLength(12); await page.reload(); const seen = await order(); expect(seen).not.toEqual(one);
    const pick = await page.locator(".vt-card b").first().innerText(); expect(pick).toBe(`No. ${Number(seen[0]!.slice(-12))}`); // a design keeps its own number wherever it lands
    await page.getByRole("button", { name: "Pick shirt" }).first().click(); await expect(page.getByRole("button", { name: "Back", exact: true })).toBeDisabled();
    for (let p = 2; p <= 6; p++) { await next.click(); await expect(page.getByText(`Page ${p} of 6`, { exact: true })).toBeVisible(); seen.push(...(await order())); await expect(page.locator('[data-place="1"]')).toContainText(pick); }
    expect(new Set(seen).size).toBe(70); await expect(next).toBeDisabled();
    for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Pick shirt" }).first().click();
    await page.getByRole("button", { name: "Lock in my top 3" }).click(); await expect(page.getByRole("dialog").getByRole("button", { name: "Cast my vote" })).toBeVisible();
  });
});
test.describe("T-shirt vote, Super Admin", () => {
  test.use({ storageState: state("super") });
  test("runs from the dashboard", async ({ page }) => {
    await page.goto("/vitapadmins"); await page.getByRole("navigation", { name: "Admin sections" }).getByRole("link", { name: "Voting and results" }).click(); await expect(page.getByRole("heading", { level: 1 })).toHaveText("T-shirt vote"); await expect(page.getByRole("heading", { name: /^Who voted/ })).toBeVisible(); await expect(page.getByText("Nobody has voted yet.")).toBeVisible();
    await page.getByRole("button", { name: "Open voting" }).first().click(); await page.getByRole("dialog").getByRole("button", { name: "Open voting" }).click(); await expect(page.getByText("Publish at least three shirts first.")).toBeVisible(); await page.waitForTimeout(500); // the message fades in
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]!.html.slice(0, 160)} ${v.nodes[0]!.any[0]?.message ?? ""}`)).toEqual([]);
  });
});
test.describe("T-shirt vote, Event Admin", () => {
  test.use({ storageState: state("events") });
  test("sees no results or switches unless they are shared", async ({ page }) => { await page.goto("/vitapadmins/shirt-vote"); await expect(page.getByText("not shared with your role")).toBeVisible(); await expect(page.getByRole("heading", { name: /^Who voted/ })).toHaveCount(0); await expect(page.getByRole("button", { name: /voting/ })).toHaveCount(0); await page.goto("/vitapadmins/shirts"); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Not part of your role"); });
});
