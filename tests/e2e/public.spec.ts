import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator } from "@playwright/test";
import { quietIntro, state, THEMES, watch, draws3d } from "./helpers";
const PAGES = ["/", "/about", "/events", "/sports", "/culturals", "/non-prime", "/events/kabaddi-women-2026", "/artists", "/pro-shows", "/schedule", "/gallery", "/editions", "/editions/2025", "/sponsors", "/merchandise", "/team", "/accommodation", "/transportation", "/campus-map", "/faqs", "/contact", "/registration", "/itinerary"];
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
  // Maya's sky is there without 3D too: a picture of it, moving
  if (theme === "maya") { const still = page.locator(".my-still"); await expect(still).toBeVisible(); expect(await still.evaluate(async (e) => { const src = /url\("(.+?)"\)/.exec(getComputedStyle(e).backgroundImage)![1]!; return { ok: (await fetch(src)).ok, moving: e.getAnimations().some((a) => a.playState === "running") }; })).toEqual({ ok: true, moving: true }); }
  await page.keyboard.press("Tab"); await expect(page.locator(".skip")).toBeFocused();
  await page.getByRole("button", { name: /menu/i }).first().focus(); await page.keyboard.press("Enter"); await expect(page.locator("dialog.menu")).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.locator("dialog.menu")).toBeHidden();
  expect(problems).toEqual([]); await page.emulateMedia({ reducedMotion: "reduce" }); await page.reload(); await expect(page.locator("h1")).toBeVisible(); await expect(page.locator(".cursor-canvas, .nr-lamp")).toHaveCount(0); await ctx.close();
});
for (const theme of THEMES) test(`${theme} cleans up after itself while moving around`, async ({ page }) => {
  const problems = watch(page); await page.setViewportSize({ width: 1440, height: 900 }); await quietIntro(page); await page.goto(`/preview/${theme}`); await expect(page.locator("html[data-triggers]")).toHaveCount(1, { timeout: 25_000 });
  const count = () => page.evaluate(() => ({ canvases: document.querySelectorAll("canvas").length, triggers: document.documentElement.dataset.triggers }));
  // on a busy computer the 3D canvas arrives later than the rest, the floating dots (.motes) included: counted too early, it looked like one left behind
  await expect(page.locator(".scene[data-scene='fallback'], .scene canvas:not(.motes), html[data-pace='3']").first()).toBeAttached({ timeout: 25_000 });
  await page.waitForTimeout(700); const before = await count();
  for (let i = 0; i < 6; i++) { await page.evaluate(() => scrollTo(0, 0)); await page.locator("header a[href$='/sports']:visible, .my-orbit a[href$='/sports']:visible").first().click(); await page.waitForURL("**/sports"); await page.goBack(); await page.waitForURL(`**/preview/${theme}`); }
  await page.waitForTimeout(1200); const lightened = (await page.locator("html").getAttribute("data-pace")) === "3" ? 1 : 0; // Maya drops its 3D canvas on a device that cannot keep up
  expect(await count()).toEqual({ ...before, canvases: before.canvases - lightened }); expect(problems).toEqual([]);
});

test("maya opens a sport with its own animation, then the event", async ({ page }) => {
  const problems = watch(page); await quietIntro(page); // pressed before the page's script has arrived, a card is an ordinary link: then the test goes back and presses again
  await expect(async () => { await page.goto("/preview/maya/sports"); await page.locator('a[data-loader="cricket"]').first().click(); await expect(page.locator(".my-loader")).toContainText("Cricket", { timeout: 3000 }); }).toPass(); await page.waitForURL(/events\/cricket/); await expect(page.locator(".my-loader")).toBeHidden({ timeout: 12_000 }); await expect(page.locator("h1")).toContainText("Cricket"); expect(problems).toEqual([]);
});
test("maya shows sports and culturals as cards, by category", async ({ page }) => {
  const problems = watch(page); await quietIntro(page); await page.goto("/preview/maya/sports"); const part = (slug: string) => page.locator(`.mcs section#${slug}`), badminton = part("racquet-and-board").locator(".mc").filter({ has: page.getByRole("heading", { name: "Badminton" }) });
  await expect(page.locator(".mcs section > header h3")).toHaveText(["Team sports", "Racquet and board", "Track and field", "Strength"]); await expect(badminton).toHaveCount(1); await expect(badminton.getByRole("link")).toHaveCount(4); await expect(badminton.getByRole("button")).toHaveCount(5);
  const count = async () => parseInt(await page.locator(".filter-count").innerText()); expect(await page.locator(".mc-body li a").count()).toBe(await count()); // every event is still reachable
  await badminton.scrollIntoViewIfNeeded(); if (await draws3d(page)) await expect(badminton.locator("canvas[data-drawn]")).toHaveCount(1); await badminton.getByRole("button", { name: "Save Badminton Doubles (Women)" }).click(); await expect(badminton.getByRole("button", { name: "Remove Badminton Doubles (Women)" })).toBeVisible();
  // the button or link covers the picture, so press the spot itself. The whole card opens: several events ask which one, a single one goes straight to its page
  const press = async (card: Locator) => { const art = card.locator(".mc-art"); await art.scrollIntoViewIfNeeded(); await page.waitForTimeout(400); const r = (await art.boundingBox())!; await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2); };
  await press(badminton); const pop = page.getByRole("dialog", { name: "Badminton" }); await expect(pop.getByRole("link")).toHaveCount(4); await page.keyboard.press("Escape"); await expect(pop).toHaveCount(0); await expect(badminton.getByRole("button", { name: "Badminton", exact: true })).toBeFocused();
  await press(badminton); await page.waitForTimeout(400); expect((await new AxeBuilder({ page }).include(".mc-pop").analyze()).violations.map((v) => v.id)).toEqual([]); await pop.getByRole("link", { name: "Badminton, Doubles, Women" }).click(); await expect(page).toHaveURL(/\/events\/badminton-doubles-women/); await expect(pop).toHaveCount(0);
  await page.goto("/preview/maya/sports"); await press(part("team-sports").locator(".mc").first()); await expect(page).toHaveURL(/\/events\/cricket/);
  await page.goto("/preview/maya/sports?division=women&q=badminton"); await expect(page.locator(".mc")).toHaveCount(1); await expect(page.locator(".mc-body li a")).toHaveCount(2); await expect(page.locator(".mc-jump")).toHaveCount(0);
  await page.goto("/preview/maya/culturals"); await expect(page.locator(".mcs section > header h3")).toHaveCount(5); expect(await page.locator(".mc-body li a").count()).toBe(await count());
  // the culturals have two halves, one press apart, under one heading
  const half = (name: string) => page.locator(".halves").getByRole("link", { name: new RegExp("^" + name) }); await expect(half("Prime")).toHaveAttribute("aria-current", "page"); await half("Non-prime").click(); await expect(page).toHaveURL(/\/non-prime$/); await expect(half("Non-prime")).toHaveAttribute("aria-current", "page"); await expect(page.locator("h1")).toHaveText("Culturals"); await expect(page.locator(".my-orbit [aria-current]")).toHaveText("Culturals"); await half("Prime").click(); await expect(page).toHaveURL(/\/culturals$/);
  expect(problems).toEqual([]);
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
  test("on a slow connection a choice stays in its box and adds to the search", async ({ page }) => {
    await quietIntro(page); await page.route(/_rsc=/, async (r) => { await new Promise((f) => setTimeout(f, 1500)); await r.continue().catch(() => undefined); }); await page.goto("/events");
    const division = page.getByLabel("Division"); await expect(async () => { await page.getByLabel("Search").fill("chess"); await expect(page.locator("[data-pending]")).toHaveCount(1, { timeout: 1000 }); }).toPass();
    await division.selectOption("women"); expect(await division.inputValue()).toBe("women"); await expect(page).toHaveURL(/\?q=chess&division=women$/, { timeout: 15_000 }); await expect(page.locator(".filter-count")).toContainText("1 event");
    await page.getByRole("button", { name: "Clear filters" }).click(); await expect(page).toHaveURL(/\/events$/, { timeout: 15_000 }); expect(await division.inputValue()).toBe("");
  });
  test("a filter the page does not know is left out", async ({ page }) => { await quietIntro(page); await page.goto("/sports"); const all = await page.locator(".filter-count").innerText(); await page.goto("/sports?category=gone&division=x"); await expect(page.locator(".filter-count")).toContainText(all.trim()); });
  // the arrow stands in the space on the right (shared.css)
  test("no filter box cuts off its own words", async ({ page }) => {
    await quietIntro(page); await page.setViewportSize({ width: 390, height: 800 }); await page.goto("/events"); await page.getByRole("button", { name: "Filters", exact: true }).click(); await expect(page.locator(".filters select").first()).toBeVisible();
    for (const width of [320, 360, 390, 768, 1024, 1180, 1366, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.locator(".filters select").evaluateAll((all) => all.filter((s) => { const c = getComputedStyle(s), pen = document.createElement("canvas").getContext("2d")!; pen.font = c.font; return pen.measureText((s as HTMLSelectElement).selectedOptions[0]!.text).width > s.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) + 1; }).length), `at ${width}`).toBe(0);
    }
  });
  test("a page that asks people to write to someone says where", async ({ page }) => { await quietIntro(page); for (const p of ["/accommodation", "/transportation"]) { await page.goto(p); await expect(page.locator("main a[href^='mailto:']").first()).toBeVisible(); } });
  test("tab titles and search engine details are right", async ({ page }) => {
    await quietIntro(page); await page.goto("/sports?q=chess"); await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", /\/sports$/);
    await page.goto("/no-such-page"); await page.waitForLoadState("load"); await page.waitForTimeout(800); await expect(page).toHaveTitle(/^Page not found/); await page.goto("/"); await expect(page).toHaveTitle("VITopia, VIT-AP University");
  });
  test("saved events build an itinerary", async ({ page }) => { await quietIntro(page); await page.goto("/events/kabaddi-women-2026"); await page.getByRole("button", { name: /save to itinerary/i }).click(); await page.goto("/itinerary"); await expect(page.getByRole("link", { name: /Kabaddi \(Women\)/ })).toBeVisible(); });
  test("unknown pages say so", async ({ page }) => { const r = await page.goto("/no-such-page"); expect(r!.status()).toBe(404); await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page left early"); });
  test("previews and the dashboard ask for a sign-in", async ({ page }) => { for (const p of ["/vitapadmins", "/vitapadmins/themes", "/vitapadmins/users"]) { await page.goto(p); await expect(page).toHaveURL(/\/vitapadmins\/login/); } await quietIntro(page); await page.goto("/preview/maya"); await expect(page).toHaveURL("/"); });
  test("nothing public gives away the dashboard's address", async ({ request }) => {
    for (const p of ["/admin", "/admin/login", "/admin/users"]) expect((await request.get(p)).status(), p).toBe(404);
    const seen = new Set<string>(), hidden = /vitapadmins/i;
    for (const p of ["/", "/about", "/events", "/merchandise", "/robots.txt", "/sitemap.xml", "/no-such-page", "/admin", "/merchvoting", "/sportsportal", "/sportsportal/staff/login", "/auth/google", "/auth/google/done", "/merchvoting/google", "/merchvoting/google/back", "/sportsportal/google", "/auth/confirm", "/preview/maya"]) {
      const r = await request.get(p, { maxRedirects: 0 }), text = await r.text(); expect(text, p).not.toMatch(hidden); expect(JSON.stringify(r.headers()), p).not.toMatch(hidden);
      for (const [, js] of text.matchAll(/(\/_next\/static\/[^"'\\ ]+\.js)/g)) seen.add(js!);
    }
    expect(seen.size).toBeGreaterThan(5); for (const js of seen) expect(await (await request.get(js)).text(), js).not.toMatch(hidden);
  });
  test("a forged preview header changes nothing", async ({ request }) => { const a = await request.get("/", { headers: { "x-vitopia-preview": "maya" } }); expect(a.url()).not.toContain("login"); expect(await a.text()).not.toContain("Visitors do not see this"); });
  test("sends security headers and no secrets", async ({ request }) => { const r = await request.get("/"), h = r.headers(); expect(h["content-security-policy"]).toContain("frame-ancestors 'self'"); expect(h["x-content-type-options"]).toBe("nosniff"); expect(await r.text()).not.toMatch(/service_role|sb_secret|LOCAL_AUTH_SECRET|DATABASE_URL/); });
  test("the privacy page is linked from the footer", async ({ page }) => { await page.goto("/about"); await page.locator("footer").getByRole("link", { name: "Privacy" }).click(); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy"); await expect(page.getByRole("heading", { name: "Voting for the T-shirt" })).toBeVisible(); });
  test("copyright line is in the footer", async ({ page }) => { await page.goto("/about"); await expect(page.locator("footer")).toContainText("© 2027 VITopia, VIT-AP University. All rights reserved."); });
  test("share image and icons load", async ({ page, request }) => { await page.goto("/about"); const og = await page.locator("meta[property='og:image']").first().getAttribute("content"); const r = await request.get(new URL(og!).pathname); expect(r.status()).toBe(200); expect(r.headers()["content-type"]).toContain("image/png"); expect((await request.get("/brand/favicon.png")).status()).toBe(200); expect((await request.get("/sitemap.xml")).status()).toBe(200); });
});
test("the light and dark switch is remembered from page to page", async ({ page }) => {
  await quietIntro(page); await page.goto("/preview/maya/sports"); const html = page.locator("html"), sw = page.getByRole("switch", { name: "Light mode" });
  await expect(sw).toHaveAttribute("aria-checked", "false"); await sw.click(); await expect(html).toHaveAttribute("data-mode", "light"); await expect(sw).toHaveAttribute("aria-checked", "true");
  await page.goto("/preview/maya/faqs"); await expect(html).toHaveAttribute("data-mode", "light");
  await page.goto("/preview/maya/events/no-such-event"); await expect(page.locator("h1")).toContainText("left early"); await expect(html).toHaveAttribute("data-mode", "light");
  await page.goto("/preview/maya/sports"); await sw.click(); await expect(html).toHaveAttribute("data-mode", "dark"); await page.goto("/preview/maya/faqs"); await expect(page.locator("h1")).toBeVisible(); await expect(html).not.toHaveAttribute("data-mode", "light");
});
test("the light and dark switch fits the bar at every width", async ({ page }) => {
  await quietIntro(page);
  for (const width of [280, 320, 390, 820, 1366, 1382, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 }); await page.goto("/preview/maya/sports");
    expect(await page.locator(".my-top").evaluate((bar) => { const r = [...bar.children].map((e) => e.getBoundingClientRect()).filter((b) => b.width).sort((a, b) => a.left - b.left); return r.every((b, i) => b.left >= 0 && b.right <= innerWidth && (!i || b.left >= r[i - 1]!.right - 1)); }), `at ${width}`).toBe(true);
    expect((await page.locator(".my-brand img").first().boundingBox())!.width, `logo at ${width}`).toBeGreaterThan(70);
  }
});
test("the top bar has its six links in order, the guest page is gone, and the footer has the YouTube link", async ({ page }) => {
  await quietIntro(page); await page.setViewportSize({ width: 1440, height: 900 }); await page.goto("/preview/maya/sports"); await expect(page.locator(".my-links a")).toHaveText(["About", "Sponsors", "Team", "Accommodation", "Transportation", "Contact"]); await expect(page.locator(".my-links")).toBeVisible();
  await expect(page.locator("a[href$='/guest']")).toHaveCount(0); await page.goto("/guest"); await expect(page).toHaveURL(/\/pro-shows$/); await page.goto("/preview/maya/sports"); await expect(page.locator("footer").getByRole("link", { name: "YouTube" })).toHaveCount(1);
});
test("every page starts its title at one height, and the footer keeps the page's edges", async ({ page }) => {
  await quietIntro(page); await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [[1366, 768], [820, 1180], [2560, 1440]] as const) {
    await page.setViewportSize({ width, height }); const tops = new Set<number>();
    for (const p of ["/sports", "/registration", "/pro-shows", "/artists", "/editions/2025", "/team"]) {
      await page.goto(`/preview/maya${p}`); const at = await page.evaluate(() => { const inner = (s: string) => { const e = document.querySelector(s)!, c = getComputedStyle(e); return Math.round(e.getBoundingClientRect().left + parseFloat(c.paddingLeft)); }; return { top: Math.round(document.querySelector("main h1")!.getBoundingClientRect().top), page: inner("main .page"), foot: inner(".my-foot-in") }; });
      tops.add(at.top); expect(at.foot, `${p} at ${width}`).toBe(at.page);
    }
    expect([...tops], `titles at ${width}`).toHaveLength(1);
  }
});
test("a number stays on the same line as its unit", async ({ page }) => {
  await quietIntro(page); for (const width of [280, 390, 1366, 2560]) { await page.setViewportSize({ width, height: 800 }); await page.goto("/preview/maya/events/power-lifting-over-85-kg-men-2026"); expect(await page.locator("main h1 .nobr").evaluate((e) => [e.textContent, e.getClientRects().length]), `at ${width}`).toEqual(["85 kg", 1]); }
});
test("the menu keeps every name on one line, and closes when the page changes", async ({ page }) => {
  await quietIntro(page);
  for (const [width, height] of [[280, 653], [844, 390], [768, 1024], [1366, 768]] as const) {
    await page.setViewportSize({ width, height }); await page.goto("/preview/maya/sports"); await page.locator(".menu-btn").click(); await expect(page.locator("dialog.menu")).toBeVisible();
    expect(await page.locator("dialog.menu a").evaluateAll((all) => all.filter((a) => { const r = document.createRange(); r.selectNodeContents(a); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1; }).map((a) => a.textContent)), `at ${width}`).toEqual([]);
  }
  await page.locator("dialog.menu a[href$='/team']").click(); await page.waitForURL("**/team"); await expect(page.locator("dialog.menu")).toBeHidden();
  await page.locator(".menu-btn").click(); await expect(page.locator("dialog.menu")).toBeVisible(); await page.goBack(); await page.waitForURL("**/sports"); await expect(page.locator("dialog.menu")).toBeHidden();
});
test.describe("phones", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });
  test("no box is small enough to make an iPhone zoom the page", async ({ page }) => {
    await quietIntro(page); for (const p of ["/sports", "/events", "/culturals"]) { await page.goto(p); const first = page.locator(".filters select").first(); await expect(first).toBeHidden(); await page.getByRole("button", { name: "Filters", exact: true }).click(); await expect(first).toBeVisible(); for (const size of await page.locator("main input, main select").evaluateAll((all) => all.map((e) => parseFloat(getComputedStyle(e).fontSize)))) expect(size).toBeGreaterThanOrEqual(16); for (const look of await page.locator("main select").evaluateAll((all) => all.map((e) => getComputedStyle(e).appearance))) expect(look).toBe("none"); }
  });
  test("the light and dark switch slides across, and does not jump", async ({ page }) => {
    await quietIntro(page); await page.goto("/preview/maya/faqs"); const sw = page.getByRole("switch", { name: "Light mode" }); await expect(sw).toBeVisible(); await page.waitForLoadState("networkidle"); // it answers presses by now
    // where the knob is halfway through its slide: counted from the animation itself, so a slow computer gives the same answer
    const halfway = () => sw.evaluate(async (b: HTMLElement) => {
      const was = document.documentElement.dataset.mode; b.click(); while (document.documentElement.dataset.mode === was) await new Promise((r) => setTimeout(r, 5));
      const slide = b.getAnimations({ subtree: true }).find((a) => (a as CSSTransition).transitionProperty === "transform" && (a.effect as KeyframeEffect).pseudoElement === "::before"); if (!slide) return null;
      slide.pause(); slide.currentTime = 110; const x = new DOMMatrix(getComputedStyle(b, "::before").transform).e; slide.finish(); return x;
    });
    for (const mode of ["light", "dark"]) { const x = await halfway(); await expect(page.locator("html")).toHaveAttribute("data-mode", mode); expect(x).toBeGreaterThan(2); expect(x).toBeLessThan(24); }
  });
  test("losing the connection keeps the page, and the one asked for opens when it is back", async ({ page, context }) => {
    await quietIntro(page); await page.goto("/about"); await page.waitForLoadState("networkidle"); await context.setOffline(true);
    await page.locator("footer").getByRole("link", { name: "Accommodation" }).click(); await expect(page.locator(".offline")).toContainText("You are offline"); await expect(page).toHaveURL(/\/about$/); await expect(page.locator("h1")).toBeVisible();
    await context.setOffline(false); await expect(page).toHaveURL(/\/accommodation$/); await expect(page.locator("html")).not.toHaveAttribute("data-going", /.*/);
  });
});

test("a day's heading on the schedule never slides over its own event count", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 }); await page.goto("/preview/maya/schedule");
  for (const y of [0, 500, 1100, 1700]) { await page.evaluate((top) => scrollTo(0, top), y); await page.waitForTimeout(150); expect(await page.locator(".sb-day > header > div").evaluateAll((all) => all.every((d) => { const h = d.querySelector("h2")!.getBoundingClientRect(), p = d.querySelector("p")?.getBoundingClientRect(); return !p || p.top >= h.bottom - 1; })), `scrolled ${y}`).toBe(true); }
});
test("the team page has its three sections, in order", async ({ page }) => {
  await page.goto("/team"); await expect(page.locator("main .sheet h2")).toHaveText(["Team", "Faculty Coordinators", "Student Coordinators"]);
  await expect(page.locator("main .sheet").nth(1).locator(".people li").first()).toContainText("onvenor"); await expect(page.getByText("Names will be listed here once they are confirmed.")).toHaveCount(2); // the sample data has the convenors only
});
test("the wall of films and photos: a film is chosen, a photo opens large and turns, and the photos change by themselves until paused", async ({ page }) => {
  await quietIntro(page); await page.setViewportSize({ width: 1366, height: 900 }); await page.goto("/preview/maya"); const home = page.frameLocator("iframe.vx-frame"), wall = home.locator(".wall");
  await wall.scrollIntoViewIfNeeded({ timeout: 25_000 }); await expect(wall.locator(".wpic")).toHaveCount(4); await wall.getByRole("button", { name: "Vasudaikam, the state rally", exact: true }).click(); await expect(wall.locator(".wfilm")).toHaveAttribute("aria-label", "Play Vasudaikam, the state rally");
  for (const film of ["Welcome to VITopia", "Aftermovie"]) { await wall.getByRole("button", { name: film, exact: true }).click(); expect(await wall.locator(".wfilm").evaluate((b) => { const f = b.getBoundingClientRect(), i = b.querySelector("img")!; return getComputedStyle(i).position === "static" && i.offsetWidth <= f.width + 1; }), `${film} stays in its frame`).toBe(true); }
  await wall.locator(".wpic").first().click({ force: true }); const box = home.locator("#vmodal"); await expect(box.locator(".shotbox p")).toContainText("1 of "); await page.keyboard.press("ArrowRight"); await expect(box.locator(".shotbox p")).toContainText("2 of "); await page.keyboard.press("Escape"); await expect(box).toBeHidden();
  await wall.getByRole("button", { name: "Pause photos" }).click(); await expect(wall.getByRole("button", { name: "Pause photos" })).toHaveAttribute("aria-pressed", "true");
});
test("an event's page has its past photos, and the schedule's events link to their pages", async ({ page }) => {
  await page.goto("/preview/maya/pro-shows"); await expect(page.getByRole("heading", { name: "Pro shows in pictures" })).toBeVisible();
  await page.goto("/preview/maya/schedule"); const link = page.locator(".sb-place a[href*='/events/']").first(); await expect(link).toBeVisible(); await page.goto((await link.getAttribute("href"))!); await expect(page.locator(".pp h2")).toContainText("in past years");
});
test("Home: the sponsors travel and can be paused, and Sports and Culturals stand inside the screen on a phone", async ({ browser }) => {
  test.setTimeout(120_000);
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await quietIntro(p); await p.goto("/preview/maya"); const home = p.frameLocator("iframe.vx-frame"), run = home.locator(".vx-belt-run ul"), at = () => run.evaluate((e) => Math.round(new DOMMatrix(getComputedStyle(e).transform).m41));
  await expect(run).toBeAttached({ timeout: 25_000 }); await run.scrollIntoViewIfNeeded(); const a = await at(); await p.waitForTimeout(1200); expect(await at()).toBeLessThan(a); await home.locator(".vx-belt-stop input").evaluate((e: HTMLInputElement) => e.click()); await p.waitForTimeout(200); const b = await at(); await p.waitForTimeout(600); expect(await at()).toBe(b);
  for (const [kind, link] of [["on-track", "/sports"], ["on-stage", "/culturals"]] as const) {
    const items = home.locator(`.scn.${kind} li`); expect(await items.count()).toBeGreaterThan(0); await expect(items.first().locator("a")).toHaveAttribute("href", new RegExp(link));
    for (const [l, r] of await items.evaluateAll((all) => all.map((e) => { const q = e.getBoundingClientRect(); return [q.left, q.right]; }))) { expect(l!).toBeGreaterThanOrEqual(0); expect(r!).toBeLessThanOrEqual(390); }
  }
});
