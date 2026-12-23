import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { quietIntro, state, THEMES, watch } from "./helpers";
const PAGES = ["/", "/about", "/events", "/sports", "/culturals", "/non-prime", "/events/kabaddi-women-2026", "/artists", "/pro-shows", "/guest", "/schedule", "/gallery", "/editions", "/editions/2025", "/sponsors", "/merchandise", "/team", "/accommodation", "/transportation", "/campus-map", "/faqs", "/contact", "/registration", "/itinerary"];
const WIDTHS = [320, 375, 390, 430, 768, 1024, 1440, 1920];
test.use({ storageState: state("super") }); // staff previews show every theme without changing the live one

for (const theme of THEMES) for (const path of PAGES) test(`${theme} ${path} renders cleanly at every width`, async ({ page }) => {
  const problems = watch(page); await quietIntro(page);
  const res = await page.goto(`/preview/${theme}${path === "/" ? "" : path}`);
  expect(res!.status()).toBe(200);
  await expect(page.locator("[data-theme]")).toHaveAttribute("data-theme", theme);
  await expect(page.locator("h1")).toHaveCount(1);
  for (const width of WIDTHS) { await page.setViewportSize({ width, height: 900 }); const over = await page.evaluate(() => { const w = document.documentElement.clientWidth; return { doc: document.documentElement.scrollWidth - w, text: [...document.querySelectorAll("main h1, main h2, main h3, main p, main .btn, main input, main select")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > w + 14 || r.left < -14) && !e.closest("[aria-hidden], dialog"); }).map((e) => (e.textContent ?? "").slice(0, 40)) }; }); expect(over, `at ${width}px`).toEqual({ doc: 0, text: [] }); }
  const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.src && !i.naturalWidth).map((i) => i.src)); expect(broken).toEqual([]);
  expect(problems).toEqual([]);
});
for (const theme of THEMES) for (const path of ["/", "/sports", "/events/kabaddi-women-2026", "/schedule", "/registration", "/faqs"]) test(`${theme} ${path} passes accessibility checks`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.goto(`/preview/${theme}${path === "/" ? "" : path}`);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => n.target.join(" ") + " " + (n.any[0]?.message ?? "").slice(0, 130)).join(" | ")}`)).toEqual([]);
});
for (const theme of THEMES) test(`${theme} works by keyboard, with reduced motion and without WebGL`, async ({ browser }) => {
  const ctx = await browser.newContext({ storageState: state("super"), viewport: { width: 390, height: 800 } }), page = await ctx.newPage(), problems = watch(page);
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...a: unknown[]) { return /webgl/.test(t) ? null : (g as (...x: unknown[]) => unknown).call(this, t, ...a); } as typeof g; });
  await page.goto(`/preview/${theme}`); await expect(page.locator(".scene").first()).toHaveAttribute("data-scene", "fallback");
  await page.keyboard.press("Tab"); await expect(page.locator(".skip")).toBeFocused();
  await page.getByRole("button", { name: /menu/i }).first().focus(); await page.keyboard.press("Enter"); await expect(page.locator("dialog.menu")).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.locator("dialog.menu")).toBeHidden();
  expect(problems).toEqual([]); await page.emulateMedia({ reducedMotion: "reduce" }); await page.reload(); await expect(page.locator("h1")).toBeVisible(); await expect(page.locator(".cursor-canvas, .nr-lamp")).toHaveCount(0); await ctx.close();
});
for (const theme of THEMES) test(`${theme} cleans up after itself while moving around`, async ({ page }) => {
  const problems = watch(page); await page.setViewportSize({ width: 1440, height: 900 }); await quietIntro(page); await page.goto(`/preview/${theme}`); await expect(page.locator("html[data-triggers]")).toHaveCount(1);
  const count = () => page.evaluate(() => ({ canvases: document.querySelectorAll("canvas").length, triggers: document.documentElement.dataset.triggers }));
  await page.waitForTimeout(700); const before = await count();
  for (let i = 0; i < 6; i++) { await page.evaluate(() => scrollTo(0, 0)); await page.locator("header a[href$='/sports']:visible, .my-orbit a[href$='/sports']:visible").first().click(); await page.waitForURL("**/sports"); await page.goBack(); await page.waitForURL(`**/preview/${theme}`); }
  await page.waitForTimeout(1200); const lightened = (await page.locator("html").getAttribute("data-pace")) === "3" ? 1 : 0; // Maya drops its 3D canvas on a device that cannot keep up
  expect(await count()).toEqual({ ...before, canvases: before.canvases - lightened }); expect(problems).toEqual([]);
});

test("maya opens a sport with its own animation, then the event", async ({ page }) => {
  const problems = watch(page); await quietIntro(page); await page.goto("/preview/maya/sports"); await page.locator('a[data-loader="cricket"]').first().click();
  await expect(page.locator(".my-loader")).toBeVisible(); await expect(page.locator(".my-loader")).toContainText("Cricket"); await page.waitForURL(/events\/cricket/); await expect(page.locator(".my-loader")).toBeHidden({ timeout: 12_000 }); await expect(page.locator("h1")).toContainText("Cricket"); expect(problems).toEqual([]);
});
test("maya's home names the festival and keeps places for guests, merchandise and partners", async ({ page }) => {
  await quietIntro(page); await page.goto("/preview/maya"); await expect(page.locator("h1")).toContainText("VITopia"); await expect(page.locator(".mg")).toHaveCount(0); await expect(page.locator(".my-merch")).toContainText("coming soon"); await expect(page.locator(".my-partners")).toContainText("partners will be announced here"); await expect(page.locator(".hs .person")).toHaveCount(5); await expect(page.locator("#main")).not.toContainText("The voices of"); await expect(page.locator(".my-title .tl")).toHaveCount(9); await expect(page.locator(".my-chakra svg")).toHaveCount(1);
});
test("maya's opening keeps moving after visiting another page, even when lightened", async ({ page }) => {
  const moving = () => page.evaluate(() => document.querySelector(".hs")!.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length);
  await quietIntro(page); await page.goto("/preview/maya"); await expect.poll(moving).toBeGreaterThan(40);
  await page.locator(".my-foot a[href$='/sponsors']").first().click(); await page.waitForURL("**/sponsors"); await page.goBack(); await page.waitForURL("**/preview/maya"); await expect.poll(moving).toBeGreaterThan(40);
  await page.evaluate(() => { document.documentElement.dataset.calm = "on"; }); await expect.poll(moving).toBeGreaterThan(40);
});
test.describe("visitors", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test("the opening shows the university, then the people, then VITopia, and can be skipped", async ({ page }) => {
    await page.goto("/", { waitUntil: "commit" }); const intro = page.locator(".intro"); await expect(intro).toBeVisible();
    const starts = await intro.evaluate((el) => [".intro-uni", ".person", ".intro-logo"].map((s) => { const c = getComputedStyle(el.querySelector(s)!); return parseFloat(c.animationDelay); })); expect(starts[0]!).toBeLessThan(starts[1]!); expect(starts[1]!).toBeLessThan(starts[2]!);
    await page.getByRole("button", { name: "Skip intro" }).click(); await expect(intro).toBeHidden(); await page.reload(); await expect(intro).toBeHidden();
  });
  test("every internal link leads somewhere", async ({ page, request }) => {
    const seen = new Set<string>(), queue = ["/"], bad: string[] = [];
    while (queue.length) { const batch = queue.splice(0, 8); const pages = await Promise.all(batch.map(async (p) => ({ p, r: await request.get(p) }))); for (const { p, r } of pages) { if (r.status() !== 200) { bad.push(`${r.status()} ${p}`); continue; } for (const m of (await r.text()).matchAll(/<a[^>]+href="(\/[^"#]*)/g)) { const h = m[1]!.replaceAll("&amp;", "&"); if (!seen.has(h) && !h.startsWith("/go/")) { seen.add(h); queue.push(h); } } } }
    expect(bad).toEqual([]); expect(seen.size).toBeGreaterThan(70); await page.close();
  });
  test("search and filters live in the address", async ({ page }) => { await quietIntro(page); await page.goto("/events"); await page.getByLabel("Search").fill("kabaddi"); await expect(page).toHaveURL(/q=kabaddi/); await expect(page.getByText("2 events")).toBeVisible(); await page.reload(); await expect(page.getByLabel("Search")).toHaveValue("kabaddi"); await expect(page.getByText("2 events")).toBeVisible(); });
  test("saved events build an itinerary", async ({ page }) => { await quietIntro(page); await page.goto("/events/kabaddi-women-2026"); await page.getByRole("button", { name: /save to itinerary/i }).click(); await page.goto("/itinerary"); await expect(page.getByRole("link", { name: /Kabaddi \(Women\)/ })).toBeVisible(); });
  test("unknown pages say so", async ({ page }) => { const r = await page.goto("/no-such-page"); expect(r!.status()).toBe(404); await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page left early"); });
  test("previews and the dashboard ask for a sign-in", async ({ page }) => { for (const p of ["/preview/maya", "/admin", "/admin/themes", "/admin/users"]) { await page.goto(p); await expect(page).toHaveURL(/\/admin\/login/); } });
  test("a forged preview header changes nothing", async ({ request }) => { const a = await request.get("/", { headers: { "x-vitopia-preview": "maya" } }); expect(a.url()).not.toContain("login"); expect(await a.text()).not.toContain("Visitors do not see this"); });
  test("sends security headers and no secrets", async ({ request }) => { const r = await request.get("/"), h = r.headers(); expect(h["content-security-policy"]).toContain("frame-ancestors 'self'"); expect(h["x-content-type-options"]).toBe("nosniff"); expect(await r.text()).not.toMatch(/service_role|sb_secret|LOCAL_AUTH_SECRET|DATABASE_URL/); });
  test("copyright line is in the footer", async ({ page }) => { await page.goto("/about"); await expect(page.locator("footer")).toContainText("© 2027 VITopia, VIT-AP University. All rights reserved."); });
  test("share image and icons load", async ({ page, request }) => { await page.goto("/about"); const og = await page.locator("meta[property='og:image']").first().getAttribute("content"); const r = await request.get(new URL(og!).pathname); expect(r.status()).toBe(200); expect(r.headers()["content-type"]).toContain("image/png"); expect((await request.get("/brand/favicon.png")).status()).toBe(200); expect((await request.get("/sitemap.xml")).status()).toBe(200); });
});
test("light mode is put away: no switch, and an earlier choice of light still shows dark", async ({ page }) => {
  await quietIntro(page); await page.addInitScript(() => localStorage.setItem("vitopia-theme", "light")); await page.goto("/preview/maya/sports");
  await expect(page.locator("h1")).toBeVisible(); await expect(page.getByRole("switch", { name: "Light mode" })).toHaveCount(0); await expect(page.locator("html")).not.toHaveAttribute("data-mode", "light");
});
test("the guest teaser has a page of its own, opened from the menu", async ({ page }) => {
  await quietIntro(page); await page.goto("/preview/maya/sports"); await page.locator(".menu-btn").click(); await page.locator(".menu-main a[href$='/guest']").click(); await page.waitForURL("**/guest");
  await expect(page.locator("h1")).toHaveText("Who is the guest?"); await expect(page.locator(".mg[data-live]")).toHaveCount(1);
});
