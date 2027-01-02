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
  const half = (name: string) => page.locator(".halves").getByRole("link", { name: new RegExp("^" + name) }); await expect(half("Stage events")).toHaveAttribute("aria-current", "page"); await half("VITopia Carnival").click(); await expect(page).toHaveURL(/\/non-prime$/); await expect(half("VITopia Carnival")).toHaveAttribute("aria-current", "page"); await expect(page.locator("h1")).toHaveText("VITopia Carnival"); await expect(page.locator(".my-orbit [aria-current]")).toHaveText("Culturals"); await half("Stage events").click(); await expect(page).toHaveURL(/\/culturals$/);
  expect(problems).toEqual([]);
});
test("the phone bar keeps its five places and lights the open one, and a photograph opens on the page itself", async ({ page }) => {
  const problems = watch(page); await quietIntro(page); await page.setViewportSize({ width: 375, height: 812 }); const bar = page.getByRole("navigation", { name: "Quick links" }), lit = bar.locator("[aria-current=page]");
  for (const [path, own] of [["/sports", "Sports"], ["/non-prime", "Culturals"], ["/schedule", "Schedule"], ["/merchandise", ""]]) { await page.goto(`/preview/maya${path}`); await expect(bar.getByRole("link")).toHaveText(["Sports", "Culturals", "Home", "Schedule", "Register"]); if (own) await expect(lit).toHaveText(own); else await expect(lit).toHaveCount(0); }
  await page.goto("/preview/maya/pro-shows"); const photo = page.locator("main a[data-shot]").first(), box = page.getByRole("dialog", { name: "Photograph" }), says = box.locator("figcaption"); await photo.click(); await expect(says).toContainText("1 of"); await page.keyboard.press("ArrowRight"); await expect(says).toContainText("2 of"); await box.getByRole("button", { name: "Previous photograph" }).click(); await expect(says).toContainText("1 of");
  await page.keyboard.press("Escape"); await expect(box).toHaveCount(0); await expect(photo).toBeFocused(); await expect(page).toHaveURL(/\/pro-shows$/); expect(problems).toEqual([]);
});
test("the gallery's photographs are only to be looked at: no link, no menu to save them, and a blur when the page is left", async ({ page }) => {
  await page.goto("/preview/maya/gallery"); const keep = page.locator(".keep"), photo = keep.locator("figure").first(); await expect(photo.locator("img")).toBeVisible(); await expect(keep.locator("figure a")).toHaveCount(0);
  expect(await photo.evaluate((f) => f.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })))).toBe(false); await expect(photo.locator("img")).toHaveCSS("pointer-events", "none");
  await page.evaluate(() => dispatchEvent(new Event("blur"))); await expect(keep).toHaveAttribute("data-veiled", ""); await page.evaluate(() => dispatchEvent(new Event("focus"))); await expect(keep).not.toHaveAttribute("data-veiled");
});
test("maya's home names the festival and keeps places for guests and merchandise", async ({ page }) => {
  await quietIntro(page); await page.goto("/preview/maya"); await expect(page.locator("h1")).toContainText("VITopia"); await expect(page.locator(".mg")).toHaveCount(0); await expect(page.locator(".my-merch")).toContainText("coming soon"); await expect(page.locator(".my-partners")).toHaveCount(0); await expect(page.locator(".hs .person")).toHaveCount(5); await expect(page.locator("#main")).not.toContainText("The voices of"); await expect(page.locator(".my-title .tl")).toHaveCount(9); await expect(page.locator(".my-chakra svg")).toHaveCount(1);
});
test("maya's opening keeps moving after visiting another page, even when lightened", async ({ page }) => {
  const moving = () => page.evaluate(() => document.querySelector(".hs")!.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length);
  await quietIntro(page); await page.goto("/preview/maya"); await expect.poll(moving).toBeGreaterThan(40);
  await page.locator(".my-foot a[href$='/merchandise']").first().click(); await page.waitForURL("**/merchandise"); await page.goBack(); await page.waitForURL("**/preview/maya"); await expect.poll(moving).toBeGreaterThan(40);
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
    await page.goto("/no-such-page"); await page.waitForLoadState("load"); await page.waitForTimeout(800); await expect(page).toHaveTitle(/^Page not found/); await page.goto("/"); await expect(page).toHaveTitle(/^VITopia 20\d\d \| VIT-AP University, Amaravati$/);
    // this year's pages may be found; last year's events and a visitor's own list may not
    const robots = async (path: string) => (await (await page.request.get(path)).text()).match(/<meta name="robots" content="([^"]*)"/)?.[1] ?? ""; expect(await robots("/sports")).toBe("noimageindex"); expect(await robots("/events/kabaddi-women-2026")).toContain("noindex"); expect(await robots("/itinerary")).toContain("noindex");
    const map = await (await page.request.get("/sitemap.xml")).text(); expect(map).toContain("/schedule<"); expect(map).toContain("/privacy<"); expect(map).not.toMatch(/\/itinerary<|\/events\/[\w-]+-2026</);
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
  test("the privacy page is linked from the footer", async ({ page }) => { await page.goto("/about"); await page.locator("footer").getByRole("link", { name: "Privacy" }).click(); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy"); await expect(page.getByRole("heading", { name: "Looking around the website" })).toBeVisible(); });
  test("copyright line is in the footer", async ({ page }) => { await page.goto("/about"); await expect(page.locator("footer")).toContainText("© 2027 VITopia, VIT-AP University. All rights reserved."); });
  test("share image and icons load", async ({ page, request }) => { await page.goto("/about"); const og = await page.locator("meta[property='og:image']").first().getAttribute("content"); const r = await request.get(new URL(og!).pathname); expect(r.status()).toBe(200); expect(r.headers()["content-type"]).toContain("image/png"); const icons = await page.locator("link[rel=icon], link[rel=apple-touch-icon]").evaluateAll((l) => l.map((x) => x.getAttribute("href")!)); expect(icons).toHaveLength(3); for (const i of icons) expect((await request.get(i)).status(), i).toBe(200); expect((await request.get("/sitemap.xml")).status()).toBe(200); });
});
test("the site stays dark: there is no switch, and a light choice kept from before is not followed", async ({ page }) => {
  await quietIntro(page); await page.addInitScript(() => localStorage.setItem("vitopia-theme", "light"));
  for (const p of ["/preview/maya/sports", "/preview/maya/events/no-such-event"]) {
    await page.goto(p); await expect(page.locator(".my-top")).toBeVisible(); await expect(page.locator("html")).not.toHaveAttribute("data-mode", "light"); await expect(page.locator("html")).not.toHaveClass(/\blight\b/); await expect(page.getByRole("switch", { name: "Light mode" })).toHaveCount(0);
  }
});
test("the schedule has its days one below the other on one line, without boxes, and says once that no venue is known", async ({ page }) => {
  await quietIntro(page);
  for (const width of [320, 390, 820, 1366, 1920]) {
    await page.setViewportSize({ width, height: 800 }); await page.goto("/preview/maya/schedule"); await expect(page.locator(".sb-day").first()).toBeVisible();
    const r = await page.evaluate(() => { const days = [...document.querySelectorAll(".sb-day")], b = days.map((e) => e.getBoundingClientRect()); return { days: days.length, boxes: days.filter((e) => { const c = getComputedStyle(e); return c.borderTopWidth !== "0px" || c.backgroundColor !== "rgba(0, 0, 0, 0)"; }).length, line: new Set(b.map((x) => Math.round(x.left))).size, apart: b.every((x, i) => !i || x.top >= b[i - 1]!.bottom), inside: [...document.querySelectorAll(".sb-day *:not(svg, svg *)")].every((e) => { const x = e.getBoundingClientRect(), d = e.closest(".sb-day")!.getBoundingClientRect(); return x.right <= d.right + 1 && x.left >= d.left - 1 && x.bottom <= d.bottom + 1; }), wide: document.documentElement.scrollWidth <= innerWidth, told: (document.querySelector("main")!.textContent!.match(/Venues? to be announced/g) ?? []).length, places: document.querySelectorAll(".sb-place h3").length }; });
    expect(r.days, `at ${width}`).toBeGreaterThan(1); expect({ ...r, days: 0 }, `at ${width}`).toEqual({ days: 0, boxes: 0, line: 1, apart: true, inside: true, wide: true, told: r.places ? r.told : 1, places: r.places });
  }
});
test("everything in the top bar fits at every width, with the logo in the middle", async ({ page }) => {
  await quietIntro(page);
  for (const width of [280, 320, 340, 341, 390, 430, 700, 760, 761, 820, 1024, 1366, 1380, 1381, 1440, 1520, 1521, 1920]) {
    await page.setViewportSize({ width, height: 800 }); await page.goto("/preview/maya/sports");
    expect(await page.locator(".my-top").evaluate((bar) => { const r = [...bar.querySelectorAll(".my-links a, .my-uni, .my-radio, .my-reg, .menu-btn, :scope > .my-brand")].map((e) => e.getBoundingClientRect()).filter((b) => b.width).sort((a, b) => a.left - b.left); return r.every((b, i) => b.left >= 0 && b.right <= innerWidth && (!i || b.left >= r[i - 1]!.right - 1)); }), `at ${width}`).toBe(true);
    expect((await page.locator(".my-brand img").first().boundingBox())!.width, `logo at ${width}`).toBeGreaterThan(70);
    expect(await page.locator(".my-top > .my-brand").evaluate((e) => { const r = e.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - document.documentElement.clientWidth / 2); }), `logo in the middle at ${width}`).toBeLessThan(1.5);
  }
});
test("the top bar has its seven links in order, the guest page is gone, and the footer has the YouTube link", async ({ page }) => {
  await quietIntro(page); await page.setViewportSize({ width: 1440, height: 900 }); await page.goto("/preview/maya/sports"); await expect(page.locator(".my-links a")).toHaveText(["About", "Team", "Sponsors", "Merch", "Accommodation", "Transportation", "Contact"]); await expect(page.locator(".my-links")).toHaveCount(2); for (const side of await page.locator(".my-links").all()) await expect(side).toBeVisible();
  await expect(page.locator("a[href$='/guest']")).toHaveCount(0); await page.locator(".my-links").getByRole("link", { name: "Sponsors" }).click(); await expect(page.locator("#main")).toContainText("Will be announced soon"); await page.goto("/guest"); await expect(page).toHaveURL(/\/pro-shows$/); await page.goto("/preview/maya/sports"); await expect(page.locator("footer").getByRole("link", { name: "YouTube" })).toHaveCount(1);
});
test("every page starts its title at one height, and the footer keeps the page's edges", async ({ page }) => {
  await quietIntro(page); await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [[1366, 768], [820, 1180], [2560, 1440]] as const) {
    await page.setViewportSize({ width, height }); const tops = new Set<number>(), openings = new Set<number>(); // the pages that open with a scene of their own (Opening.tsx) carry a title picture, a little higher, all at one height too
    for (const p of ["/sports", "/registration", "/pro-shows", "/culturals", "/artists", "/editions/2025", "/team"]) {
      await page.goto(`/preview/maya${p}`); const at = await page.evaluate(() => { const inner = (s: string) => { const e = document.querySelector(s)!, c = getComputedStyle(e); return Math.round(e.getBoundingClientRect().left + parseFloat(c.paddingLeft)); }; return { top: Math.round(document.querySelector("main h1")!.getBoundingClientRect().top), page: inner("main .page"), foot: inner(".my-foot-in") }; });
      (["/sports", "/pro-shows", "/culturals"].includes(p) ? openings : tops).add(at.top); expect(at.foot, `${p} at ${width}`).toBe(at.page);
    }
    expect([...tops], `titles at ${width}`).toHaveLength(1); expect([...openings], `openings at ${width}`).toHaveLength(1);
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
test("the team page has two buttons: patrons and convenors, and student coordinators", async ({ page }) => {
  await page.goto("/team"); await expect(page.locator("main .crew h2").first()).toBeVisible(); await page.locator(".team-pick").getByRole("link", { name: "Student coordinators" }).click(); await expect(page.locator("main .crew h2")).toHaveText(["Student coordinators"]);
  await expect(page.getByText("Names will be listed here once they are confirmed.")).toHaveCount(1); // the sample data has no students
});
test("the About page's first screen: the film asks YouTube for nothing until it is pressed", async ({ page }) => {
  const asked: string[] = []; await page.route(/youtube|ytimg|googlevideo/, (r) => { asked.push(r.request().url()); return r.fulfill({ contentType: "text/html", body: "<title>film</title>" }); });
  await page.goto("/about"); await expect(page.getByRole("heading", { level: 1, name: "About VITopia" })).toBeVisible(); await expect(page.getByRole("list", { name: "VITopia in numbers" }).getByRole("listitem")).toHaveCount(4);
  await expect(page.locator("main").getByRole("link", { name: "Register now" })).toHaveAttribute("href", /\/registration$/); expect(asked).toEqual([]);
  await page.getByRole("button", { name: /^Play the VITopia 2026 Official Aftermovie/ }).click(); await expect(page.locator(".abv-film iframe")).toHaveAttribute("src", /youtube-nocookie\.com\/embed\//); await expect.poll(() => asked.length).toBeGreaterThan(0);
});
test("the rule book of last year is not opened: its links lead to a page that says the new one is coming", async ({ page }) => {
  for (const from of ["/events/kabaddi-women-2026", "/registration"]) {
    await page.goto(from); await expect(page.locator("main a[href$='.pdf']")).toHaveCount(0); await page.locator("main").getByRole("link", { name: /Sports Rule Book/ }).first().click();
    await page.waitForURL("**/rule-book"); await expect(page.getByRole("heading", { name: "The rule book will be uploaded soon" })).toBeVisible();
  }
  await page.goto("/culturals"); await page.locator("main a[href*='/events/']").first().click(); await page.waitForURL("**/events/*"); await expect(page.locator("main h1")).toBeVisible(); await expect(page.locator("main").getByText(/rule book/i)).toHaveCount(0); // it is the sports' own
});
test("an event's page has its past photos, and so has the pro shows' page", async ({ page }) => {
  await page.goto("/preview/maya/pro-shows"); await expect(page.getByRole("heading", { name: "Pro shows in pictures" })).toBeVisible();
  await page.goto("/preview/maya/events/discus-throw-men-2026"); await expect(page.locator(".my-detail h1")).toBeVisible(); await expect(page.locator(".pp")).toHaveCount(0); // no past photographs: no empty section
  await page.goto("/preview/maya/events/kabaddi-women-2026"); await expect(page.locator(".pp h2")).toContainText("Kabaddi in past years"); await expect(page.locator(".pp li img").first()).toHaveAttribute("src", /art\/site26\/kabaddi|media/); await expect(page.locator(".pp li img.still").first()).toHaveAttribute("src", /ytimg/);
});

test("a picture has no menu to save it, while words and links keep theirs", async ({ page }) => {
  const menu = (selector: string) => page.locator(selector).first().evaluate((el) => !el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })));
  await page.goto("/gallery"); await expect.poll(() => menu("main img")).toBe(true); expect(await menu("h1")).toBe(false);
});
