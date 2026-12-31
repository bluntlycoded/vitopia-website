import { AxeBuilder } from "@axe-core/playwright";
// These tests change the shared test site, so they run one after another.
import { randomBytes } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import sharp from "sharp";
import { approveAll, bossPage, quietIntro, state, THEMES, watch, ownPassword, secondStep, draws3d, enterCode } from "./helpers";
test.describe.configure({ mode: "serial" });
const theme = (p: Page) => p.locator("[data-theme]");
const toast = (p: Page, t: string | RegExp) => expect(p.locator(".toasts")).toContainText(t, { timeout: 20_000 });
async function activate(p: Page, name: string) { await p.goto("/vitapadmins/themes"); const card = p.locator(".themes > li").filter({ hasText: name }); await card.getByRole("button", { name: "Activate", exact: true }).click(); await card.getByRole("dialog").getByRole("button", { name: `Activate ${name}` }).click(); await toast(p, "Every visitor now gets this theme"); }
/** The switch on the dashboard's Sponsors page: it says what is true now, and the button does the other thing. */
async function sponsors(p: Page, on: boolean) { await p.goto("/vitapadmins/sponsors"); const state = p.locator(".card").filter({ hasText: "Sponsors are" }); await expect(state).toBeVisible(); const press = state.getByRole("button", { name: on ? "Show sponsors" : "Hide sponsors" }); if (await press.count()) { await press.click(); await toast(p, on ? "Sponsors are on the website" : "Sponsors are hidden from the website"); } await expect(state).toContainText(on ? "on the website" : "hidden from the website"); }

test("switching the theme reaches open tabs, new visitors and survives reloads", async ({ browser }) => {
  test.setTimeout(300_000);
  const admin = await bossPage(browser);
  // when a later test here fails, all of them start again from this one, on a site that still wears the theme that test had put on
  if (!/data-theme="rangverse"/.test(await (await admin.request.get("/")).text())) await activate(admin, "Rangverse");
  const a = await (await browser.newContext()).newPage(), b = await (await browser.newContext({ viewport: { width: 390, height: 800 } })).newPage(), problems = watch(a);
  for (const p of [a, b]) { await quietIntro(p); await p.goto("/"); await expect(theme(p)).toHaveAttribute("data-theme", "rangverse"); }
  await activate(admin, "Maya");
  for (const p of [a, b]) await expect(theme(p)).toHaveAttribute("data-theme", "maya", { timeout: 80_000 }); // nobody reloaded
  const fresh = await (await browser.newContext()).request.get("/"); expect(await fresh.text()).toContain('data-theme="maya"'); // already right in the HTML, so no flash
  await a.reload(); await expect(theme(a)).toHaveAttribute("data-theme", "maya");
  await admin.getByRole("button", { name: "Go back to Rangverse" }).first().click(); await admin.getByRole("dialog").getByRole("button", { name: "Go back to Rangverse" }).click(); await toast(admin, "The previous theme is back");
  await expect(theme(a)).toHaveAttribute("data-theme", "rangverse", { timeout: 80_000 });
  await expect(a.locator("canvas")).toHaveCount(await draws3d(a) ? 3 : 1); expect(problems).toEqual([]);
});
test("Maya's home page: its sponsors hang side by side for people who ask for less motion, and its light and dark switch reaches the page around its frame", async ({ browser }) => {
  test.setTimeout(240_000);
  const admin = await bossPage(browser), p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" })).newPage(); await quietIntro(p);
  await activate(admin, "Maya"); await p.addInitScript(() => localStorage.setItem("vitopia-theme", "light"));
  // sponsors: their page only says "soon" while they are hidden, and the home page has them once the dashboard shows them
  const text = async (path: string) => (await p.request.get(path)).text();
  await sponsors(admin, false); await expect.poll(() => text("/sponsors")).toContain("Will be announced soon"); expect(await text("/vx-home")).not.toContain('class="vx-belt"'); expect(await text("/about")).toContain('href="/sponsors"');
  await sponsors(admin, true); await expect.poll(() => text("/sponsors")).not.toContain("Will be announced soon"); expect(await text("/vx-home")).toContain('class="vx-belt"');
  await p.goto("/"); const home = p.frameLocator("iframe.vx-frame"), cards = home.locator(".vx-orbit li a");
  await expect(cards.first()).toBeAttached({ timeout: 25_000 }); expect(await home.locator("main > *").evaluateAll((all) => all.findIndex((e) => e.matches(".vx-belt")) - all.findIndex((e) => e.id === "about"))).toBe(2); // below About VITopia, after the photographs
  await expect(home.locator("#about + .vx-wheel li img")).toHaveCount(12); // twelve ride at once; for people who ask for less motion they stand still
  const boxes = () => cards.evaluateAll((all) => all.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); })), first = await boxes(); await p.waitForTimeout(400); expect(await boxes()).toEqual(first); // standing still, inside the screen, none over another
  first.forEach(([l, t, r, b], i) => { expect(l!).toBeGreaterThanOrEqual(0); expect(r!).toBeLessThanOrEqual(390); first.slice(i + 1).forEach(([L, T, R, B]) => expect(l! >= R! || r! <= L! || t! >= B! || b! <= T!).toBe(true)); });
  await expect(p.locator(".mode-switch")).toHaveCount(0); await expect(home.locator("html")).toHaveAttribute("data-mode", "dark"); await expect(home.locator(".nav .theme")).toBeHidden(); // light mode is put away: a light choice kept from before is not followed
  // a frame whose colour scheme differs from its page gets a solid sheet behind it, which would hide the sky
  expect(await p.locator("iframe.vx-frame").evaluate((e) => getComputedStyle(e).colorScheme)).toBe(await home.locator("html").evaluate((e) => getComputedStyle(e).colorScheme));
  // the painting has its height before the script arrives, and the menu is closed again after coming back
  expect(await (await p.request.get("/vx-home")).text()).toContain('dataset.view||="home"');
  // the radio opens where the social menu is, and on phones where the bottom bar is: they make room for it, then come back
  const radio = (on: boolean) => home.locator(on ? ".nav [data-radio]" : "#radio [data-close]").evaluate((e) => (e as HTMLElement).click()), was = p.viewportSize()!;
  await p.setViewportSize({ width: 1366, height: 640 }); await radio(true); await expect(home.locator("#radio")).toBeVisible(); await expect(p.locator(".my-orbit-r")).toBeHidden(); await expect(home.locator("#radio .rctl [data-play]")).toBeInViewport({ ratio: 1 });
  // the top bar stays, and the radio ends below it
  for (const [width, height] of [[1366, 640], [1440, 900], [1440, 800], [820, 1180], [844, 390], [390, 844], [390, 700], [320, 568]] as const) { await p.setViewportSize({ width, height }); await expect(p.locator(".menu-btn")).toBeVisible(); await expect.poll(async () => { const bar = (await p.locator(".my-top").boundingBox())!, panel = (await home.locator("#radio").boundingBox())!; return panel.y >= bar.y + bar.height && panel.y + panel.height <= height; }, { message: `radio at ${width}x${height}` }).toBe(true); }
  await p.setViewportSize({ width: 390, height: 844 }); await expect(p.locator(".my-dock")).toBeHidden(); await radio(false); await expect(p.locator(".my-dock")).toBeVisible();
  await p.setViewportSize({ width: 1366, height: 640 }); await expect(p.locator(".my-orbit-r")).toBeVisible();
  await p.setViewportSize(was);
  // one top bar on every page: the same one stands over the home page, its own is out of sight, and both open the same menu
  const bar = () => p.locator(".my-top").boundingBox(); await expect(p.locator(".my-top")).toBeVisible(); await expect(home.locator(".burger")).toBeHidden(); await expect.poll(bar).toEqual({ x: 0, y: 0, width: 390, height: 66 }); const at = await bar();
  await p.locator(".menu-btn").click(); await p.locator("dialog.menu").getByRole("button", { name: "Take part", exact: true }).click(); await p.locator("dialog.menu").getByRole("link", { name: "Registration" }).click(); await expect(p).toHaveURL(/registration/); await expect(p.locator("h1")).toBeVisible(); await expect.poll(bar).toEqual(at);
  // the menu goes the way it came, and is gone after that
  await p.locator(".menu-btn").click(); await p.locator(".menu-close").click(); await expect(p.locator("dialog.menu")).toBeHidden(); await p.locator(".menu-btn").click(); await expect(p.locator("dialog.menu")).toBeVisible(); await p.keyboard.press("Escape"); await expect(p.locator("dialog.menu")).toBeHidden(); await expect(p.locator("dialog.menu")).not.toHaveAttribute("data-closing", "");
  // the song: louder, softer, silent, and as loud as before on the next page load
  await p.setViewportSize({ width: 1366, height: 800 }); const loud = p.getByRole("slider", { name: "Song volume" }), disc = () => p.locator(".vx-open").click(), shut = async () => { await p.getByRole("button", { name: "Close the song" }).click(); await expect(loud).toHaveCount(0); };
  await disc(); await expect(loud).toHaveValue("80"); await loud.press("ArrowLeft"); await expect(loud).toHaveValue("75"); await loud.fill("30"); await shut(); await p.reload(); await disc(); await expect(loud).toHaveValue("30"); await p.getByRole("button", { name: "Mute the song" }).click(); await expect(loud).toHaveValue("0"); await p.getByRole("button", { name: "Unmute the song" }).click(); await expect(loud).toHaveValue("30"); await shut(); await p.setViewportSize(was);
  // and the radio opens from another page
  await p.locator(".menu-btn").click(); await p.locator("dialog.menu").getByRole("button", { name: "VITopia", exact: true }).click(); await p.locator("dialog.menu").getByRole("button", { name: "VITopia Radio" }).click(); await expect(p).toHaveURL(/\/$/); await expect(p.locator("dialog.menu")).toBeHidden(); await expect(home.locator("#radio")).toBeVisible();
  for (const [width, height] of [[1366, 640], [667, 375], [360, 640], [390, 844]] as const) { await p.setViewportSize({ width, height }); await home.locator("#radio [data-close]").click({ trial: true, timeout: 15_000 }); }
  await radio(false); await p.setViewportSize(was);
  await p.goto("/no-such-page"); await expect(p.locator("h1")).toBeVisible();
  await activate(admin, "Rangverse"); await expect(theme(p)).toHaveAttribute("data-theme", "rangverse", { timeout: 80_000 });
});
test("Maya's campus map: the line about a place stands under the 3D map, and walking the campus fills the screen until the back button", async ({ browser }) => {
  test.setTimeout(240_000);
  const admin = await bossPage(browser), p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" })).newPage(); await quietIntro(p); await activate(admin, "Maya");
  // the line about a place stands under the 3D map, not on it, and follows the button pressed in the map
  await p.goto("/campus-map"); const line = p.locator(".vx-place"), map = p.frameLocator(".vx-campus iframe"), pick = (k: string) => p.evaluate((vxPlace) => postMessage({ vxPlace }, location.origin), k);
  await expect(line).toContainText("200 acres"); await expect(map.locator(".ctext h2")).toBeVisible({ timeout: 15_000 }); await expect(map.locator(".cfact")).toBeHidden();
  await pick("hostels"); await expect(line).toContainText("MH-1 to MH-7"); await pick("toString"); await expect(line).toContainText("MH-1 to MH-7");
  // walking the campus fills the screen; the phone's back button ends it on the same page
  // (without a graphics chip the map waits to be asked for; and Walk may be pressed while it is still loading)
  const ask = map.getByRole("button", { name: "Open the 3D campus" }); await expect.poll(async () => await ask.isVisible() || await map.locator(".cwalk").isVisible()).toBe(true); if (await ask.isVisible()) await ask.click();
  await map.locator(".cwalk").click(); await expect(map.locator(".onfoot.in")).toBeVisible({ timeout: 120_000 }); await expect(p.locator("html")).toHaveClass(/vx-walking/);
  await expect.poll(async () => (await p.locator(".vx-campus iframe").boundingBox())!.height).toBe(844); await expect(map.locator(".wcount")).toContainText("of 11 places");
  // time goes by in there: without it the crowd stands still and the guided tour waits for ever
  const clock = () => map.locator(".onfoot").evaluate((e) => (e as unknown as { walk: { state: { clock: number } } }).walk.state.clock), began = await clock(); await expect.poll(clock, { timeout: 30_000 }).toBeGreaterThan(began + .5);
  await p.goBack(); await expect(map.locator(".onfoot")).toHaveCount(0); await expect(p.locator("html")).not.toHaveClass(/vx-walking/); await expect(p).toHaveURL(/campus-map$/);
  await activate(admin, "Rangverse");
});
test("the wall of films and photos: a film is chosen, a photo opens large and turns, and the photos change by themselves until paused", async ({ browser }) => {
  test.setTimeout(240_000);
  const admin = await bossPage(browser), page = await (await browser.newContext({ viewport: { width: 1366, height: 900 } })).newPage(); await quietIntro(page); await activate(admin, "Maya"); await page.goto("/sports"); await page.goto("/"); /* from another page Home opens without its opening */ const home = page.frameLocator("iframe.vx-frame"), wall = home.locator(".wall");
  await wall.scrollIntoViewIfNeeded({ timeout: 25_000 }); await expect(wall.locator(".wpic")).toHaveCount(4); await wall.getByRole("button", { name: "Vasudaikam, the state rally", exact: true }).click(); await expect(wall.locator(".wfilm")).toHaveAttribute("aria-label", "Play Vasudaikam, the state rally");
  for (const film of ["Welcome to VITopia", "Aftermovie"]) { await wall.getByRole("button", { name: film, exact: true }).click(); expect(await wall.locator(".wfilm").evaluate((b) => { const f = b.getBoundingClientRect(), i = b.querySelector("img")!; return getComputedStyle(i).position === "static" && i.offsetWidth <= f.width + 1; }), `${film} stays in its frame`).toBe(true); }
  await wall.getByRole("button", { name: "Pause photos" }).click(); await expect(wall.getByRole("button", { name: "Pause photos" })).toHaveAttribute("aria-pressed", "true");
  // a slow machine is already some photos further by now, so whichever one is there opens
  await wall.locator(".wpic").first().click({ force: true }); const box = home.locator("#vmodal"), said = box.locator(".shotbox p"), lines = { useInnerText: true }; await expect(said).toHaveText(/\b\d+ of \d+$/, lines); const [at, all] = /(\d+) of (\d+)$/.exec((await said.innerText()).trim())!.slice(1).map(Number) as [number, number];
  await page.keyboard.press("ArrowRight"); await expect(said).toHaveText(new RegExp(`\\b${(at % all) + 1} of ${all}$`), lines); await page.keyboard.press("Escape"); await expect(box).toBeHidden();
  await activate(admin, "Rangverse");
});
test("Home: the sponsors travel and can be paused, and Sports and Culturals stand inside the screen on a phone", async ({ browser }) => {
  test.setTimeout(240_000);
  const admin = await bossPage(browser); await activate(admin, "Maya"); await sponsors(admin, true); const p = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await quietIntro(p); await p.goto("/sports"); await p.goto("/"); const home = p.frameLocator("iframe.vx-frame"), run = home.locator(".vx-orbit li a").first(), at = () => run.evaluate((e) => { const q = e.getBoundingClientRect(); return [q.left, q.top].map(Math.round).join(); });
  await expect(run).toBeAttached({ timeout: 25_000 }); await home.locator("#vxbelt").scrollIntoViewIfNeeded(); const a = await at(); await p.waitForTimeout(1200); expect(await at()).not.toBe(a); await home.locator(".vx-belt .vx-belt-stop input").evaluate((e: HTMLInputElement) => e.click()); 
  // counted in pictures drawn, not in time: a slow machine can draw nothing for half a second, which looks like standing still
  const still = () => run.evaluate(async (e) => { const where = () => { const q = e.getBoundingClientRect(); return `${Math.round(q.left)},${Math.round(q.top)}`; }, from = where(); for (let i = 0; i < 30; i++) { await new Promise((next) => requestAnimationFrame(next)); if (where() !== from) return false; } return true; });
  await expect.poll(still, { timeout: 60_000 }).toBe(true); expect(await still()).toBe(true);
  for (const [kind, link] of [["on-track", "/sports"], ["on-stage", "/culturals"]] as const) {
    const items = home.locator(`.scn.${kind} li`); expect(await items.count()).toBeGreaterThan(0); await expect(items.first().locator("a")).toHaveAttribute("href", new RegExp(link));
    for (const [l, r] of await items.evaluateAll((all) => all.map((e) => { const q = e.getBoundingClientRect(); return [q.left, q.right]; }))) { expect(l!).toBeGreaterThanOrEqual(0); expect(r!).toBeLessThanOrEqual(390); }
  }
  await activate(admin, "Rangverse");
});
test("the song is a circle while the page moves, and a pill only where it covers nothing", async ({ browser }) => {
  const admin = await bossPage(browser), page = await (await browser.newContext({ viewport: { width: 390, height: 800 } })).newPage(); await quietIntro(page); await activate(admin, "Maya");
  const song = page.locator(".vx-song"); await expect(async () => { await page.goto("/sports"); await expect(song).toBeVisible({ timeout: 1500 }); }).toPass({ timeout: 25_000 });
  const seen = new Set<string>();
  for (const y of [330, 500, 700, 1000, 1300, 1700, 2100, 2500, 3000, 3500, 4000, 1e6, 0]) {
    const moved = await page.evaluate((to) => { const was = scrollY; scrollTo({ top: to, behavior: "instant" }); return scrollY !== was; }, y); if (moved) await expect.poll(async () => (await song.boundingBox())!.width).toBeLessThan(60); // already at the end of a short page nothing moves, and the pill, clear of the last line there, stays
    await page.waitForTimeout(process.env.CI ? 2500 : 900); const box = (await song.boundingBox())!, wide = box.width > 60; seen.add(wide ? "pill" : "circle"); if (!wide) { expect(Math.round(box.width)).toBe(Math.round(box.height)); continue; }
    expect(await page.evaluate((b) => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), hit: string[] = []; while (w.nextNode()) { if (!w.currentNode.nodeValue!.trim() || w.currentNode.parentElement!.closest(".sr-only, .vx-song, .my-dock") || getComputedStyle(w.currentNode.parentElement!).visibility === "hidden" /* the sports photographs behind the visitor */) continue; const r = document.createRange(); r.selectNodeContents(w.currentNode); if ([...r.getClientRects()].some((c) => c.left < b.x + b.width && c.right > b.x && c.top < b.y + b.height && c.bottom > b.y)) hit.push(w.currentNode.nodeValue!); } return hit; }, box), `at ${y}`).toEqual([]);
  }
  expect(seen).toContain("circle");
  // the lists fill a phone from edge to edge, so the pill has its room on the home page's first screen
  await page.goto("/"); await expect.poll(async () => (await song.boundingBox())?.width ?? 0, { timeout: 25_000 }).toBeGreaterThan(60); await activate(admin, "Rangverse");
});
test("the song pill looks the same on phones and wide screens, and its record opens the song's own page on both", async ({ browser }) => {
  const admin = await bossPage(browser); await activate(admin, "Maya");
  try {
    for (const [width, height, phone] of [[390, 844, true], [844, 390, true], [1366, 800, false]] as const) {
      const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone }), page = await ctx.newPage(); await quietIntro(page); await page.goto("/transportation");
      const song = page.locator(".vx-song"), record = page.locator(".vx-open"), disc = page.getByRole("dialog", { name: "VITopia song" }), size = async () => { const b = (await song.boundingBox())!; return `${Math.round(b.width)}x${Math.round(b.height)}`; };
      const at = async (x: number, timeout?: number) => { const position = { x, y: 23 }; if (phone) await record.tap({ position, timeout }); else await record.click({ position, timeout }); };
      await page.waitForTimeout(1200);
      // a phone's folded pill, or its edge when tucked away: the first tap only opens it. A busy machine tucks it away late, so every try looks again where it is
      await expect(async () => { if (await size() !== "140x48") await at((await song.boundingBox())!.x < 0 ? 41 : 22, 2000); await expect.poll(size, { timeout: 2000 }).toBe("140x48"); }, `${width}`).toPass({ timeout: 20_000 }); await expect(disc).toHaveCount(0);
      await at(22); await expect(disc).toBeVisible(); await page.getByRole("button", { name: "Close the song" }).click(); await expect(disc).toHaveCount(0);
      if (phone) { await at(75); await expect.poll(size).toBe("48x48"); await expect(disc).toHaveCount(0); }   // its name puts the pill away
      await ctx.close();
    }
    // a tablet's folded pill comes back whole for the keyboard
    const page = await (await browser.newContext({ viewport: { width: 1000, height: 800 } })).newPage(); await quietIntro(page); await page.goto("/sports"); await page.waitForTimeout(800);
    await page.mouse.wheel(0, 900); await expect.poll(async () => Math.round((await page.locator(".vx-song").boundingBox())!.width)).toBe(48);
    await page.keyboard.press("Tab"); await page.locator(".vx-open").focus(); await expect.poll(async () => Math.round((await page.locator(".vx-song").boundingBox())!.width)).toBe(140); await page.keyboard.press("Tab"); const last = page.locator(".vx-song > button").last(); await expect(last).toBeFocused(); await expect(last).toBeVisible(); await page.context().close();
  } finally { await activate(admin, "Rangverse"); }
});
const mayaOn = async (browser: Browser) => { const admin = await bossPage(browser); if (!/data-theme="maya"/.test(await (await admin.request.get("/")).text())) await activate(admin, "Maya"); await admin.context().close(); };
/** The home page opened for the first time, on its way through the drone's flight. */
async function firstVisit(browser: Browser, size: { width: number; height: number }, before?: () => void) {
  if (process.env.CI) console.log(`left open by earlier tests: ${browser.contexts().flatMap((c) => c.pages()).length} pages`);
  if (!process.env.KEEP_PAGES) await Promise.all(browser.contexts().map((c) => c.close())); // pages that earlier tests left open go on drawing their 3D, and leave a machine of two processors nothing for this one
  const page = await (await browser.newContext({ viewport: size })).newPage(), errors = watch(page), asked: string[] = []; if (before) await page.addInitScript(before);
  await page.addInitScript(() => { const w = window as unknown as { __beats?: Record<string, number> }; new MutationObserver(() => { const e = document.querySelector<HTMLElement>("#intro"), b = (w.__beats ??= {}); if (!e) return; if (e.dataset.beat) b[e.dataset.beat] ??= Math.round(performance.now()); if (e.classList.contains("flying")) b.flying ??= Math.round(performance.now()); }).observe(document, { subtree: true, childList: true, attributes: true }); });
  let threads = 0; page.on("worker", () => { threads++; }); page.on("request", (q) => { asked.push(q.url()); }); await page.goto("/");
  const home = page.frameLocator("iframe.vx-frame"), film = home.locator('#intro[data-beat="film"]');
  /** How many different pictures a part of the screen shows, looked at six times: more than one means that it moves. */
  const moves = async (clip: { x: number; y: number; width: number; height: number }) => { const seen = new Set<string>(); for (let i = 0; i < 6; i++) { seen.add((await page.screenshot({ clip })).toString("base64")); await page.waitForTimeout(350); } return seen.size; };
  return { page, home, film, errors, asked, moves, threads: () => threads };
}
for (const [how, size, before] of [["on a computer", { width: 1366, height: 768 }, undefined], ["on a phone", { width: 390, height: 844 }, undefined], ["on a tablet", { width: 820, height: 1180 }, undefined], ["in a browser that draws on the page itself", { width: 1366, height: 768 }, () => { delete (HTMLCanvasElement.prototype as { transferControlToOffscreen?: unknown }).transferControlToOffscreen; }]] as const)
  test(`the opening plays and the painting behind the home page keeps moving ${how}`, async ({ browser }) => {
    await mayaOn(browser); const v = await firstVisit(browser, size, before);
    await expect(v.film).toBeAttached({ timeout: 60_000 }); const beats = await v.home.locator("html").evaluate(() => (window as unknown as { __beats: Record<string, number> }).__beats); if (process.env.CI) console.log(`opening ${how}: ${JSON.stringify(beats)}`);
    expect(beats.flying, `the drone flew: ${JSON.stringify(beats)}`).toBeGreaterThan(0); expect(v.threads()).toBe(before ? 0 : 1);
    await v.home.locator(".skipb").evaluate((b: HTMLElement) => b.click()); await expect(v.home.locator("#intro")).toHaveCount(0, { timeout: 20_000 }); await expect(v.home.locator("html")).toHaveClass(/\blive\b/);
    const box = (await v.home.locator("#gl").boundingBox())!, part = { x: Math.round(size.width * .2), y: Math.round(box.y + box.height * .25), width: Math.round(size.width * .6), height: Math.round(box.height * .4) };
    expect(await v.moves(part)).toBeGreaterThan(1);
    // to another page and back: the same painting, moving again
    await v.home.locator('a[href="/schedule"], a[href="/sports"]').first().evaluate((a: HTMLElement) => a.click()); await expect(v.page).not.toHaveURL(/3100\/$/); await v.page.goBack(); await expect(v.page).toHaveURL(/3100\/$/); await v.page.waitForTimeout(2500);
    expect(await v.moves(part)).toBeGreaterThan(1); expect(v.errors.filter((e) => !/youtube|ERR_|Failed to load resource/i.test(e))).toEqual([]); await v.page.context().close();
  });
test("the opening is two seconds of the drone and then the film, once, and the site opens by itself when it ends", async ({ browser }) => {
  await mayaOn(browser); const v = await firstVisit(browser, { width: 390, height: 844 }), clip = v.home.locator(".ofilm"), at = () => clip.evaluate((f: HTMLVideoElement) => f.currentTime);
  await expect(v.film).toBeAttached({ timeout: 60_000 }); await expect.poll(at, { timeout: 20_000 }).toBeGreaterThan(0.5); await expect(v.home.locator(".enter")).toHaveCount(0); expect(await clip.evaluate((f: HTMLVideoElement) => f.loop)).toBe(false);
  const b = await v.home.locator("html").evaluate(() => (window as unknown as { __beats: Record<string, number> }).__beats); expect(b.film! - b.flying!).toBeGreaterThan(1500); if (!process.env.CI) expect(b.film! - b.flying!).toBeLessThan(3500);
  // an upright screen is filled from edge to edge by the blurred copy, and the copy has a picture on it
  const glow = v.home.locator(".oglow"), g = (await glow.boundingBox())!; expect(g.x).toBeLessThanOrEqual(0); expect(g.y).toBeLessThanOrEqual(0); expect(g.x + g.width).toBeGreaterThanOrEqual(390); expect(g.y + g.height).toBeGreaterThanOrEqual(844);
  await expect.poll(() => glow.evaluate((c: HTMLCanvasElement) => Math.max(...c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data.filter((_, i) => i % 4 !== 3))), { timeout: 10_000 }).toBeGreaterThan(20);
  // the Sound button turns it on and off
  const sound = v.home.locator(".osound"), was = await sound.getAttribute("aria-pressed"); await sound.click(); await expect(sound).toHaveAttribute("aria-pressed", was === "true" ? "false" : "true"); if (was === "true") await sound.click(); expect(await clip.evaluate((f: HTMLVideoElement) => f.muted)).toBe(false);
  await clip.evaluate((f: HTMLVideoElement) => { f.currentTime = f.duration - 1; }); await expect(v.home.locator("#intro")).toHaveCount(0, { timeout: 20_000 }); await expect(v.home.locator("#hero")).toBeVisible();
  await expect(v.page.locator(".vx-song").getByRole("button", { name: "Pause the VITopia song" })).toBeVisible({ timeout: 10_000 }); await v.page.context().close();
});
for (const [net, plays] of [["3g", true], ["2g", false]] as const) test(`the opening's film on a line the browser takes for ${net}: ${plays ? "it plays" : "straight in"}`, async ({ browser }) => {
  await mayaOn(browser); const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(), asked: string[] = []; page.on("request", (q) => { if (/opening(_m)?\.mp4/.test(q.url())) asked.push(q.url()); });
  await page.addInitScript((type) => Object.defineProperty(navigator, "connection", { value: { effectiveType: type, saveData: false, addEventListener() {}, removeEventListener() {} } }), net); await page.goto("/"); const home = page.frameLocator("iframe.vx-frame"); await expect(home.locator("#intro")).toBeAttached({ timeout: 40_000 });
  if (plays) await expect.poll(() => home.locator(".ofilm").evaluate((f: HTMLVideoElement) => f.currentTime), { timeout: 40_000 }).toBeGreaterThan(0.3); else { await expect(home.locator("#intro")).toHaveCount(0, { timeout: 40_000 }); expect(asked).toEqual([]); } await page.context().close();
});
for (const how of ["missing", "silent"]) test(`a ${how} film does not keep anybody in the opening`, async ({ browser }) => {
  await mayaOn(browser); const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await page.route(/opening(_m)?\.mp4/, (r) => (how === "missing" ? r.fulfill({ status: 404 }) : undefined)); await page.goto("/");
  const home = page.frameLocator("iframe.vx-frame"); await expect(home.locator("#intro")).toBeAttached({ timeout: 40_000 }); await expect(home.locator("#intro")).toHaveCount(0, { timeout: 60_000 }); await page.unrouteAll({ behavior: "ignoreErrors" }); await page.context().close();
});
for (const silent of ["still", "fly"]) test(`a drawing thread that goes silent at "${silent}" does not keep anybody in the opening`, async ({ browser }) => {
  await mayaOn(browser); if (!process.env.KEEP_PAGES) await Promise.all(browser.contexts().map((c) => c.close())); const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await page.addInitScript((w) => { const post = Worker.prototype.postMessage as (...a: unknown[]) => void; Worker.prototype.postMessage = function (this: Worker, ...a: unknown[]) { if ((a[0] as { does?: string }).does !== w) post.apply(this, a); }; }, silent); await page.goto("/");
  const home = page.frameLocator("iframe.vx-frame"); await expect(home.locator('#intro[data-beat="film"]')).toBeAttached({ timeout: 45_000 });
  await home.locator(".skipb").evaluate((b: HTMLElement) => b.click()); await expect(home.locator("#intro")).toHaveCount(0, { timeout: 20_000 }); await page.context().close();
});
test("coming back to the home page while it is still fading out never leaves it empty", async ({ browser }) => {
  await mayaOn(browser); const v = await firstVisit(browser, { width: 390, height: 844 }, () => sessionStorage.setItem("vx:intro", "1")), frame = v.page.locator("iframe.vx-frame"); await expect(v.home.locator("#hero")).toBeAttached({ timeout: 40_000 });
  const go = (to: string) => v.page.evaluate((u) => (window as unknown as { __vx: { go(u: string): void } }).__vx.go(u), to);
  for (let i = 0; i < 14; i++) { await go("/sports"); await expect(v.page).toHaveURL(/sports$/); await v.page.waitForTimeout(520 + i * 20); await go("/"); await expect(v.page).toHaveURL(/3100\/$/); await v.page.waitForTimeout(900); await expect(frame).not.toHaveAttribute("data-away"); await expect(frame).toBeVisible(); }
  await v.page.context().close();
});
test("the song is this site's own file, asked for once somebody is there, and it plays, pauses and carries on; pictures come once, in the small form", async ({ browser }) => {
  await mayaOn(browser); const v = await firstVisit(browser, { width: 1366, height: 768 });
  await expect(v.film).toBeAttached({ timeout: 60_000 }); await v.page.waitForTimeout(3000); expect(v.asked.filter((u) => /youtube|\/song\//.test(u))).toEqual([]);
  for (const n of ["flaglogo-2027", "hero_dancer4", "night_2k", "night-wide"]) expect(v.asked.filter((u) => u.endsWith(`/art/${n}.webp`)), n).toEqual([]); // the WebP is for browsers that cannot read AVIF
  await v.page.mouse.move(500, 400); await expect.poll(() => v.asked.some((u) => /\/song\/vitopia-\w+\.mp3$/.test(u))).toBe(true);
  const song = v.page.locator(".vx-song"); await v.home.locator(".skipb").click({ force: true }); await expect(song.getByRole("button", { name: "Pause the VITopia song" })).toBeVisible({ timeout: 10_000 });
  await v.home.locator('a[href="/schedule"], a[href="/sports"]').first().evaluate((a: HTMLElement) => a.click()); await expect(v.page).not.toHaveURL(/3100\/$/); await expect(song.getByRole("button", { name: "Pause the VITopia song" })).toBeVisible();   // another page: it carries on
  await song.getByRole("button", { name: "Pause the VITopia song" }).click(); await expect(song.getByRole("button", { name: "Play the VITopia song" })).toBeVisible(); await song.getByRole("button", { name: "Play the VITopia song" }).click(); await expect(song.getByRole("button", { name: "Pause the VITopia song" })).toBeVisible();
  expect(v.asked.filter((u) => /youtube\.com\/iframe_api/.test(u))).toEqual([]); await v.page.context().close(); await activate(await bossPage(browser), "Rangverse"); // as the tests below expect
});
test("only the active theme's code is downloaded", async ({ browser }) => {
  const ctx = await browser.newContext(), p = await ctx.newPage(); await quietIntro(p); const sizes: string[] = []; p.on("response", async (r) => { if (r.url().endsWith(".js")) sizes.push(await r.text().catch(() => "")); });
  await p.goto("/"); await expect(p.locator("canvas")).toHaveCount(await draws3d(p) ? 3 : 1); await p.waitForTimeout(800); const js = sizes.join(""); expect(js).not.toContain("latheGeometry"); expect(js).not.toContain("nr-lamp"); await ctx.close();
});
test("previews and drafts stay private until published", async ({ browser }) => {
  const admin = await bossPage(browser), visitor = await (await browser.newContext()).newPage(); await quietIntro(visitor);
  for (const t of THEMES) { await admin.goto(`/preview/${t}`); await expect(theme(admin)).toHaveAttribute("data-theme", t); }
  await visitor.goto("/about"); await expect(theme(visitor)).toHaveAttribute("data-theme", "rangverse");
  const primary = () => theme(visitor).evaluate((e) => getComputedStyle(e).getPropertyValue("--primary"));
  await admin.goto("/vitapadmins/themes/rangverse"); await admin.getByLabel("Primary").fill("#00aa55"); await admin.getByRole("button", { name: "Save draft" }).click(); await toast(admin, "Saved the draft");
  await visitor.reload(); expect(await primary()).toBe("#FF006E");
  await admin.goto("/preview/rangverse"); expect(await theme(admin).evaluate((e) => getComputedStyle(e).getPropertyValue("--primary"))).toBe("#00AA55");
  await admin.goto("/vitapadmins/themes/rangverse"); await admin.getByRole("button", { name: "Publish settings" }).click(); await toast(admin, "Published these settings"); await visitor.reload(); expect(await primary()).toBe("#00AA55");
  await admin.goto("/vitapadmins/themes"); await admin.getByRole("button", { name: "Undo this change" }).first().click(); await admin.locator("dialog[open]").getByRole("button", { name: "Restore" }).click(); await toast(admin, "Restored those settings"); await visitor.reload(); expect(await primary()).toBe("#FF006E");
});
test("unreadable colours cannot be published", async ({ browser }) => { const p = await bossPage(browser); await p.goto("/vitapadmins/themes/maya"); await p.getByLabel("Text", { exact: true }).first().fill("#0a0b20"); await expect(p.getByRole("button", { name: "Publish settings" })).toBeDisabled(); });

test("an admin adds the 2027 dates, a secret artist and an event", async ({ browser }) => {
  test.setTimeout(120_000);
  const p = await bossPage(browser), v = await (await browser.newContext()).newPage(); await quietIntro(v);
  await v.goto("/"); await expect(v.locator("body")).toContainText("Dates to be announced");
  // artist, first as a draft
  await p.goto("/vitapadmins/artists/new"); await p.getByLabel("Name (required)").fill("Test Headliner"); await expect(p.getByLabel(/^Web address/)).toHaveValue("test-headliner"); await expect(p.getByLabel(/^Edition/).locator("option:checked")).toHaveText("VITopia 2027"); await p.getByLabel("Festival day").fill("1"); await p.getByRole("button", { name: "Add artist" }).click(); await toast(p, "Added the artist"); await expect(p).toHaveURL(/artists\/[0-9a-f-]{36}$/);
  await v.goto("/artists"); await expect(v.locator("body")).not.toContainText("Test Headliner");
  // published but secret
  await p.getByLabel("Visibility").selectOption("published"); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Saved");
  const html = async () => (await v.request.get("/artists")).text(); expect(await html()).toContain("Artist to be revealed"); expect(await html()).not.toMatch(/test.headliner/i);
  // revealed
  await p.reload(); await p.getByLabel("Show the name now").check(); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Saved"); expect(await html()).toContain("Test Headliner");
  // event with a validation error first
  await p.goto("/vitapadmins/events/new"); await p.getByRole("button", { name: "Add event" }).click(); await expect(p.getByText("Title is needed")).toBeVisible();
  await p.getByLabel("Title (required)").fill("Test Relay"); await p.getByLabel(/^Category/).selectOption({ label: "Track and field" }); await p.getByLabel("Visibility").selectOption("published"); await p.getByRole("button", { name: "Add event" }).click(); await toast(p, "Added the event");
  await v.goto("/events"); await expect(v.getByRole("link", { name: "Test Relay" })).toBeVisible();
  // planned dates: worded as tentative in every theme, with no countdown or search listing
  await p.goto("/vitapadmins/editions"); await p.getByRole("link", { name: "VITopia 2027" }).click(); await p.getByLabel("First day").fill("2027-03-04T09:00"); await p.getByLabel("Last day").fill("2027-03-06T22:00"); await p.getByLabel("Show the dates as tentative").check(); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Saved");
  await v.goto("/"); await expect(v.locator("body")).toContainText(/tentatively 4 to 6 March 2027/i); await expect(v.locator(".countdown")).toHaveCount(0); expect(await v.content()).not.toContain('"startDate"');
  await v.goto("/editions/2027"); await expect(v.locator("body")).toContainText("Tentative dates: 4 to 6 March 2027");
  for (const t of THEMES) { await p.goto(`/preview/${t}`); await expect(p.locator("#main")).toContainText(/tentatively (planned for )?4 to 6 March 2027/i); await expect(p.locator("#main .countdown")).toHaveCount(0); }
  await p.goto("/vitapadmins"); await expect(p.locator(".checklist li").filter({ hasText: "Confirm the dates" })).toHaveAttribute("data-done", "false");
  // confirmed dates win
  await p.goto("/vitapadmins/editions"); await p.getByRole("link", { name: "VITopia 2027" }).click(); await p.getByLabel("First day").fill("2027-03-04T09:00"); await p.getByLabel("Last day").fill("2027-03-06T22:00"); await p.getByLabel("The dates are confirmed").check(); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Saved");
  await v.goto("/"); await expect(v.locator("body")).toContainText("4 to 6 March 2027"); await expect(v.locator(".countdown").first()).toBeVisible();
  await p.goto("/preview/maya"); await expect(p.locator(".my-when .countdown i")).toHaveCount(4); await expect(p.locator(".my-when .countdown b").first()).toHaveText(/^\d+$/); // four drums, counting
  await p.goto("/vitapadmins"); await expect(p.locator(".checklist li").filter({ hasText: "Confirm the dates" })).toHaveAttribute("data-done", "true");
});
test("registration opens, counts the click and only ever leads to the portal", async ({ browser }) => {
  const p = await (await browser.newContext({ storageState: state("events") })).newPage(), v = await browser.newContext(), go = (u: string) => v.request.get(u, { maxRedirects: 0 });
  expect((await go("/go/register/test-relay")).headers().location).toContain("/events/test-relay");
  await p.goto("/vitapadmins/registration"); await p.getByLabel("Status").selectOption("open"); await p.getByLabel("Events Portal link").fill("https://example.com/"); await p.getByRole("button", { name: "Send for approval" }).click(); await expect(p.getByText("Registration links must be on https://events.vitap.ac.in")).toBeVisible();
  await p.getByLabel("Events Portal link").fill("https://events.vitap.ac.in/"); await p.getByRole("button", { name: "Send for approval" }).click(); await toast(p, "Sent to a Super Admin"); await approveAll(browser);
  expect((await go("/go/register")).headers().location).toBe("https://events.vitap.ac.in/"); expect((await go("/go/register/test-relay")).headers().location).toContain("/events/test-relay"); // the event itself is not open yet
  await p.goto("/vitapadmins/registration"); await p.getByRole("link", { name: "Test Relay" }).click(); await p.waitForURL(/registration\/[0-9a-f-]{36}$/); await p.getByLabel("Status").selectOption("open"); await p.getByLabel("Events Portal link").fill("https://events.vitap.ac.in/relay"); await p.getByRole("button", { name: "Send for approval" }).click(); await toast(p, "Sent to a Super Admin"); await approveAll(browser);
  expect((await go("/go/register/test-relay")).headers().location).toBe("https://events.vitap.ac.in/relay"); await p.goto("/vitapadmins/registration"); await expect(p.getByRole("row", { name: /Test Relay/ })).toContainText("1");
  await p.goto("/vitapadmins/registration"); await p.getByRole("link", { name: "Test Relay" }).click(); await p.waitForURL(/registration\/[0-9a-f-]{36}$/); await p.getByLabel("Status").selectOption("sold_out"); await p.getByRole("button", { name: "Send for approval" }).click(); await toast(p, "Sent to a Super Admin"); await approveAll(browser); const page = await v.newPage(); await page.goto("/events/test-relay"); await expect(page.getByText("Sold out").first()).toBeVisible(); expect((await go("/go/register/test-relay")).headers().location).toContain("/events/test-relay");
});
test("a deleted record can be brought back", async ({ browser }) => { const p = await (await browser.newContext({ storageState: state("events") })).newPage(); await p.goto("/vitapadmins/events"); await p.getByRole("link", { name: "Test Relay" }).click(); await p.getByRole("button", { name: "Delete" }).first().click(); await p.locator("dialog[open]").getByRole("button", { name: "Delete" }).click(); await expect(p).toHaveURL(/vitapadmins\/events$/); expect(await approveAll(browser)).toEqual(["Delete “Test Relay” from Events"]); await p.reload(); await expect(p.getByRole("link", { name: "Test Relay" })).toHaveCount(0); await p.goto("/vitapadmins/publishing"); await p.locator(".lines li").filter({ hasText: "Deleted Test Relay" }).getByRole("button", { name: "Bring back" }).click(); await p.locator("dialog[open]").getByRole("button", { name: "Restore" }).click(); await toast(p, "Sent to a Super Admin"); expect(await approveAll(browser)).toEqual(["Bring back “Test Relay” in Events"]); await p.goto("/events/test-relay"); await expect(p.getByRole("heading", { level: 1 })).toHaveText("Test Relay"); });
test("pictures are checked, converted and served", async ({ browser }) => {
  const p = await bossPage(browser); await p.goto("/vitapadmins/media"); const up = p.locator(".uploader");
  await up.getByLabel("Description").fill("Test picture"); await up.getByRole("checkbox").check(); await up.locator("input[type=file]").setInputFiles({ name: "x.png", mimeType: "image/png", buffer: Buffer.from("<script>alert(1)</script>") }); await up.getByRole("button", { name: "Upload picture" }).click(); await toast(p, "not a picture we can read");
  await up.locator("input[type=file]").setInputFiles("public/brand/vitopia-logo-2027.png"); await up.getByRole("button", { name: "Upload picture" }).click(); await toast(p, "Uploaded"); await expect(p.locator(".mediagrid li")).toHaveCount(1); const path = (await p.locator(".path").textContent())!; const r = await p.request.get(path); expect(r.headers()["content-type"]).toBe("image/webp");
  await p.getByRole("button", { name: "Delete" }).click(); await p.getByRole("button", { name: "Delete picture" }).click(); await toast(p, "Deleted the picture"); expect((await p.request.get(path)).status()).toBe(404);
});
test("a picture over the host's request limit is shrunk before it is sent", async ({ browser }) => {
  const width = 1600, height = 1200, buffer = await sharp(randomBytes(width * height * 3), { raw: { width, height, channels: 3 } }).png().toBuffer();
  expect(buffer.length).toBeGreaterThan(4_500_000); expect(buffer.length).toBeLessThan(8 * 1024 * 1024);
  const p = await bossPage(browser);
  // Playwright does not report upload sizes, so measure the picture as the page hands it to fetch.
  await p.addInitScript(() => { const real = window.fetch; window.fetch = (input, init) => { if (init?.body instanceof FormData) for (const v of init.body.values()) if (v instanceof File) document.documentElement.dataset.sent = String(v.size); return real(input, init); }; });
  await p.goto("/vitapadmins/media"); const up = p.locator(".uploader");
  await up.getByLabel("Description").fill("Large test picture"); await up.getByRole("checkbox").check(); await up.locator("input[type=file]").setInputFiles({ name: "large.png", mimeType: "image/png", buffer }); await up.getByRole("button", { name: "Upload picture" }).click(); await toast(p, "Uploaded");
  const sent = Number(await p.locator("html").getAttribute("data-sent"));
  expect(sent).toBeGreaterThan(100_000); expect(sent).toBeLessThan(4_500_000);
  await p.getByRole("button", { name: "Delete" }).click(); await p.getByRole("button", { name: "Delete picture" }).click(); await toast(p, "Deleted the picture");
});
test("roles are enforced by the server, not just the menu", async ({ browser }) => {
  test.setTimeout(120_000);
  const sup = await bossPage(browser), ev = await browser.newContext({ storageState: state("events") }), evp = await ev.newPage(), look = await browser.newContext({ storageState: state("viewer") }), anon = await browser.newContext();
  await evp.goto("/vitapadmins"); await expect(evp.getByRole("link", { name: "Theme Manager" })).toHaveCount(0); for (const s of ["themes", "users", "settings", "activity", "faqs"]) { await evp.goto(`/vitapadmins/${s}`); await expect(evp.getByRole("heading", { level: 1 })).toHaveText("Not part of your role"); }
  // capture the Super Admin's real request, then replay it as other people
  const sent = sup.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"], { timeout: 45_000 }); await activate(sup, "Navarasa"); const r = await sent, req = { headers: { "next-action": r.headers()["next-action"]!, "content-type": r.headers()["content-type"]!, origin: "http://localhost:3100" }, data: r.postData()!.replace("navarasa", "maya") }; expect(req.data).toContain("maya");
  for (const c of [ev, look, anon]) { const x = await c.request.post("/vitapadmins/themes", req); expect(await x.text()).toContain("does not allow"); } expect(await (await anon.request.get("/api/theme-state")).json()).toMatchObject({ theme: "navarasa" }); await activate(sup, "Rangverse");
});
test("only Super Admins see who signed in and who tried, and no password is kept", async ({ browser }) => {
  const g = await (await browser.newContext()).newPage(), go = async (who: string, pw: string) => { await g.goto("/vitapadmins/login"); await g.getByLabel("Email").fill(who); await g.getByLabel("Password").fill(pw); await g.getByRole("button", { name: "Sign in", exact: true }).click(); await expect(g.getByRole("alert").filter({ hasText: "do not match" })).toBeVisible(); };
  await go("Stranger@Example.com", "Guess-One-1234"); await go("My-Secret-Pass", "Guess-Two-1234"); await go("media@vitopia.test", "Guess-Three-1234");
  const door = (email: string, d: string) => g.request.post("/merchvoting/test-voter", { data: { email, door: d }, headers: { Origin: "http://localhost:3100" } }); expect((await door("nobody.here@vitap.ac.in", "desk")).status()).toBe(403);
  const p = await bossPage(browser, { viewport: { width: 390, height: 844 } }), out = watch(p); await p.goto("/vitapadmins/activity"); await p.getByRole("link", { name: "Sign-ins" }).click(); const row = (t: string) => p.getByRole("row").filter({ hasText: t }).first();
  await expect(row("stranger@example.com")).toContainText("Wrong details"); await expect(row("stranger@example.com")).toContainText("Nobody with an account here"); await expect(row("media@vitopia.test")).toContainText("Local Media Admin"); await expect(row("Not an email address")).toContainText("Wrong details"); await expect(row("nobody.here@vitap.ac.in")).toContainText("with Google"); await expect(row("super@vitopia.test")).toContainText("Signed in");
  expect(await p.locator("main").innerText()).not.toMatch(/guess-|my-secret/i); expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); expect((await new AxeBuilder({ page: p }).analyze()).violations.map((x) => x.id)).toEqual([]);
  await p.getByRole("link", { name: "Show only failed tries" }).click(); await expect(p.getByRole("link", { name: "Show every sign-in" })).toBeVisible(); await expect(p.locator(".badge.published")).toHaveCount(0);
  await p.getByRole("button", { name: "Clear log" }).click(); await p.locator("dialog[open]").getByRole("button", { name: "Cancel" }).click(); await expect(p.getByRole("row").nth(1)).toBeVisible(); await p.getByRole("button", { name: "Clear log" }).click(); await p.locator("dialog[open]").getByRole("button", { name: "Clear log" }).click(); await toast(p, "Cleared"); await p.getByRole("link", { name: "Show every sign-in" }).click(); await expect(p.getByText("Nobody has signed in since")).toBeVisible();
  await p.getByRole("link", { name: "Changes" }).click(); await expect(p.locator(".lines li").first()).toContainText("cleared the list of sign-ins"); expect(out).toEqual([]);
  for (const who of ["viewer", "admin", "events"]) { const c = await (await browser.newContext({ storageState: state(who) })).newPage(); await c.goto("/vitapadmins/activity?show=sign-ins"); await expect(c.locator("body")).not.toContainText("stranger@example.com"); await expect(c.getByRole("link", { name: "Sign-ins" })).toHaveCount(0); }
});
test("the last Super Admin cannot lock everyone out, and activity is recorded", async ({ browser }) => { const p = await bossPage(browser); await p.goto("/vitapadmins/users"); const me = p.getByRole("row", { name: /\(you\)/ }); await me.getByRole("combobox").selectOption(""); await me.getByRole("button", { name: "Save" }).click(); await p.locator("dialog[open]").getByRole("button", { name: "Change access" }).click(); await toast(p, "at least one active Super Admin"); await p.goto("/vitapadmins/activity"); await expect(p.locator(".lines")).toContainText("switched the theme to Rangverse");
  // the changes of one person, then the whole list cleared
  await p.getByLabel("Changes by").selectOption({ label: "Local Event Admin (events@vitopia.test)" }); await p.getByRole("button", { name: "Show", exact: true }).click(); await p.waitForURL(/by=/); const by = await p.locator(".lines li").allTextContents(); expect(by.length).toBeGreaterThan(0); for (const t of by) expect(t).toMatch(/^events@vitopia\.test|(approved|declined) .*asked by (Local Event Admin|events@vitopia\.test)/); await p.setViewportSize({ width: 390, height: 844 }); await expect(p.getByLabel("Changes by")).toBeVisible();
  expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); expect((await new AxeBuilder({ page: p }).analyze()).violations.map((x) => x.id)).toEqual([]);
  await p.getByRole("button", { name: "Clear log" }).click(); await p.locator("dialog[open]").getByRole("button", { name: "Clear log" }).click(); await toast(p, "Cleared"); await p.goto("/vitapadmins/activity"); for (const t of await p.locator(".lines li").allTextContents()) expect(t).toContain("cleared the list of"); });
test("invited people get exactly the role they were given", async ({ browser }) => {
  const p = await bossPage(browser); await p.goto("/vitapadmins/users"); await p.getByLabel("Name", { exact: true }).fill("New Person"); await p.getByLabel("Email", { exact: true }).fill("new@vitopia.test"); await p.locator("form select[name=role]").selectOption("content_admin"); await p.getByRole("button", { name: "Create account" }).click(); const pw = (await p.locator(".inline p > code").textContent())!, setup = (await p.locator(".inline .setup-code code").textContent())!;
  const n = await (await browser.newContext()).newPage(); await n.goto("/vitapadmins/login"); await n.getByLabel("Email").fill("new@vitopia.test"); await n.getByLabel("Password").fill("wrong-password"); await n.getByRole("button", { name: "Sign in" }).click(); await expect(n.getByRole("alert").filter({ hasText: "do not match" })).toBeVisible(); await n.getByLabel("Email").fill("new@vitopia.test"); await n.getByLabel("Password").fill(pw); await n.getByRole("button", { name: "Sign in" }).click();
  await expect(n.getByRole("heading", { level: 1 })).toHaveText("Choose a password");
  for (const path of ["", "/faqs", "/users", "/verify"]) { await n.goto(`/vitapadmins${path}`); await expect(n).toHaveURL(/\/vitapadmins\/password$/); } // the password they were given opens nothing else
  await ownPassword(n, "new-person"); await expect(n.locator("input:invalid").first()).toBeAttached(); await ownPassword(n, "aaaaaaaaaaaaaa"); await expect(n.getByRole("alert").filter({ hasText: "too easy" })).toBeVisible(); await expect(n.getByText("Step 1 of 2")).toBeVisible(); await ownPassword(n, "seven green kites 27"); await expect(n).toHaveURL(/\/verify$/, { timeout: 20_000 }); // straight on to the authenticator app
  await n.goto("/vitapadmins/faqs"); await expect(n).toHaveURL(/\/verify$/); await expect(n.getByLabel("Setup code")).toBeVisible(); expect(await n.content()).not.toMatch(/otpauth|step-key/); // with a password alone there is nothing to scan
  await n.getByLabel("Setup code").fill("0000-0000-0000-0000"); await n.getByRole("button", { name: "Continue" }).click(); await expect(n.getByRole("alert").filter({ hasText: "setup code is not right" })).toBeVisible(); await n.reload(); await secondStep(n, "new", setup); await expect(n.getByRole("heading", { level: 1 })).toHaveText("Hello, New"); await expect(n.getByRole("link", { name: "FAQs" })).toBeVisible(); await expect(n.getByRole("link", { name: "Users" })).toHaveCount(0); await n.getByRole("button", { name: "Sign out" }).click(); await n.goto("/vitapadmins"); await expect(n).toHaveURL(/login/);
});
test("an admin releases merchandise and every theme shows it", async ({ browser }) => {
  test.setTimeout(120_000); // six pages in three themes, drawn without a graphics card
  const p = await bossPage(browser), v = await (await browser.newContext()).newPage(); await quietIntro(v);
  await v.goto("/merchandise"); await expect(v.locator("#main")).toContainText("coming soon");
  await p.goto("/vitapadmins/merchandise/new"); await p.getByLabel("Name (required)").fill("Test Tee"); await p.getByLabel("Price").fill("₹1"); await p.getByLabel("Availability").selectOption("available"); await p.getByLabel("Where to order").fill("https://example.com/tee"); await p.getByRole("button", { name: "Add item" }).click(); await toast(p, "Added the item");
  await v.reload(); await expect(v.locator("#main")).not.toContainText("Test Tee");
  await p.getByLabel("Visibility").selectOption("published"); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Saved");
  await v.reload(); await expect(v.getByRole("link", { name: /^Order/ })).toHaveAttribute("href", "https://example.com/tee");
  for (const t of THEMES) for (const path of ["", "/merchandise"]) { await p.goto(`/preview/${t}${path}`); await expect(p.locator("#main")).toContainText("Test Tee"); }
});
test("a radio coordinator's update reaches the website, and they can do nothing else", async ({ browser }) => {
  test.setTimeout(90_000);
  const p = await bossPage(browser); await p.goto("/vitapadmins/users"); await p.getByLabel("Name", { exact: true }).fill("Radio Person"); await p.getByLabel("Email", { exact: true }).fill("radio@vitopia.test"); await p.locator("form select[name=role]").selectOption("radio_coordinator"); await p.getByRole("button", { name: "Create account" }).click(); const pw = (await p.locator(".inline p > code").textContent())!;
  const c = await browser.newContext({ viewport: { width: 390, height: 844 } }), r = await c.newPage(); await r.goto("/vitapadmins/login"); await r.getByLabel("Email").fill("radio@vitopia.test"); await r.getByLabel("Password").fill(pw); await r.getByRole("button", { name: "Sign in" }).click();
  await ownPassword(r, "six green kites 2027");
  await expect(r).toHaveURL(/\/vitapadmins\/radio$/); await expect(r.locator("#adm-nav a")).toHaveText(["Live tracker", "My requests", "Radio updates"]);
  for (const s of ["announcements", "users", "media", "publishing", "homepage", "events", "sports-registration"]) { await r.goto(`/vitapadmins/${s}`); await expect(r.getByRole("heading", { level: 1 })).toHaveText("Not part of your role"); }
  await r.goto("/preview/maya"); await expect(r).toHaveURL("/");
  const feed = async () => (await (await browser.newContext()).request.get(`/radio/updates.json?t=${Date.now()}`)).json() as Promise<{ title: string; text: string; time: string }[]>;
  await r.goto("/vitapadmins/radio"); await r.locator("form.record").getByRole("button", { name: "Publish", exact: true }).click(); await expect(r.locator("small.err")).toHaveCount(2);
  await r.getByLabel("Title").fill("Gates <b>open</b>"); await r.getByLabel("Message").fill("The gates are open."); await r.getByRole("button", { name: "Save as draft" }).click(); await toast(r, "Sent to a Super Admin"); await approveAll(browser); expect((await feed()).some((n) => n.title.startsWith("Gates"))).toBe(false);
  await r.getByLabel("Title").fill("Stage is live"); await r.getByLabel("Message").fill("The main stage has started."); await r.locator("form.record").getByRole("button", { name: "Publish", exact: true }).click(); await toast(r, "Sent to a Super Admin"); expect((await feed()).some((n) => n.title === "Stage is live")).toBe(false); await approveAll(browser); await r.reload(); expect((await feed())[0]).toMatchObject({ title: "Stage is live", text: "The main stage has started." });
  await r.getByRole("link", { name: "Stage is live" }).click(); await r.waitForURL(/radio\/[0-9a-f-]{36}$/); await r.getByLabel("Visibility").selectOption("archived"); await r.getByRole("button", { name: "Send for approval" }).click(); await toast(r, "Sent to a Super Admin"); await approveAll(browser); await expect.poll(async () => (await feed()).some((n) => n.title === "Stage is live")).toBe(false);
  await p.goto("/vitapadmins/activity"); await expect(p.locator(".lines")).toContainText("approved Add “Stage is live” to Radio updates, asked by Radio Person");
});
test("an Admin's change waits for a Super Admin, who sees exactly what would change", async ({ browser }) => {
  test.setTimeout(120_000);
  const a = await (await browser.newContext({ storageState: state("admin") })).newPage(), boss = await bossPage(browser, { viewport: { width: 390, height: 844 } }), v = (await browser.newContext()).request, out = watch(a), faqs = async () => (await v.get("/faqs")).text();
  await a.goto("/vitapadmins"); const nav = a.getByRole("navigation", { name: "Admin sections" }); for (const s of ["Homepage", "All events", "Media library", "FAQs", "Radio updates", "My requests"]) await expect(nav.getByRole("link", { name: s })).toBeVisible(); for (const s of ["Users", "Theme Manager", "Website settings", "Activity log"]) await expect(nav.getByRole("link", { name: s })).toHaveCount(0);
  for (const s of ["users", "themes", "settings", "activity"]) { await a.goto(`/vitapadmins/${s}`); await expect(a.getByRole("heading", { level: 1 })).toHaveText("Not part of your role"); }
  // a new record, refused once
  const add = async () => { await a.goto("/vitapadmins/faqs/new"); await a.getByLabel(/^Question/).fill("Is this a test question?"); await a.getByLabel(/^Answer/).fill("It is a test answer."); await a.getByLabel("Visibility").selectOption("published"); await a.getByRole("button", { name: "Add question" }).click(); await toast(a, "Sent to a Super Admin"); await expect(a).toHaveURL(/vitapadmins\/faqs$/); };
  await add(); expect(await faqs()).not.toContain("Is this a test question?"); await expect(a.getByRole("link", { name: "Is this a test question?" })).toHaveCount(0);
  await boss.goto("/vitapadmins"); await expect(boss.getByText("1 change is waiting for your approval")).toBeVisible(); await boss.getByRole("link", { name: "Go through it" }).click(); const card = boss.locator(".request"); await expect(card).toContainText("Local Admin, Admin"); await expect(card).toContainText("It is a test answer.");
  expect(await boss.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); expect((await new AxeBuilder({ page: boss }).analyze()).violations.map((x) => x.id)).toEqual([]);
  await card.getByRole("button", { name: "Decline" }).click(); await boss.locator("dialog[open]").getByRole("textbox").fill("Please shorten it"); await boss.locator("dialog[open]").getByRole("button", { name: "Decline change" }).click(); await toast(boss, "Declined"); expect(await faqs()).not.toContain("Is this a test question?");
  await nav.getByRole("link", { name: "My requests" }).click(); await expect(a.locator(".lines")).toContainText("Reason: Please shorten it"); await add(); expect(await approveAll(browser)).toEqual(["Add “Is this a test question?” to FAQs"]); expect(await faqs()).toContain("Is this a test question?");
  // a change to one field keeps what a Super Admin changed elsewhere in the meantime
  await a.goto("/vitapadmins/faqs"); await a.getByRole("link", { name: "Is this a test question?" }).click(); await a.getByLabel(/^Answer/).fill("A better answer."); await a.getByRole("button", { name: "Send for approval" }).click(); await toast(a, "Sent to a Super Admin"); await expect(a.locator(".pending")).toContainText("A better answer."); await expect(a.getByLabel(/^Answer/)).toHaveValue("It is a test answer."); expect((await new AxeBuilder({ page: a }).include("main").analyze()).violations.map((x) => x.id)).toEqual([]);
  await a.getByRole("button", { name: "Send for approval" }).click(); await toast(a, "Nothing has changed");
  await boss.goto(new URL(a.url()).pathname); await expect(boss.locator(".pending del")).toHaveText("It is a test answer."); await boss.getByLabel(/^Question/).fill("Is this a renamed question?"); await boss.getByRole("button", { name: "Save changes" }).click(); await toast(boss, "Saved"); await approveAll(browser); const html = await faqs(); expect(html).toContain("Is this a renamed question?"); expect(html).toContain("A better answer.");
  // taken back, and the homepage and pictures
  await a.goto("/vitapadmins/homepage"); await a.getByLabel("Heading", { exact: true }).or(a.locator("#f-heroTitle")).first().fill("Test heading"); await a.getByRole("button", { name: "Send for approval" }).click(); await toast(a, "Sent to a Super Admin"); await a.locator(".pending").getByRole("button", { name: "Take back" }).click(); await toast(a, "Taken back"); expect(await approveAll(browser)).toEqual([]);
  await a.goto("/vitapadmins/media"); const up = a.locator(".uploader"); await up.getByLabel("Description").fill("Admin picture"); await up.getByRole("checkbox").check(); await up.locator("input[type=file]").setInputFiles("public/brand/vitopia-logo-2027.png"); await up.getByRole("button", { name: "Upload picture" }).click(); await toast(a, "Uploaded"); const path = (await a.locator(".path").first().textContent())!;
  await a.locator(".mediagrid li").first().getByRole("button", { name: "Delete" }).click(); await expect(a.locator("dialog[open]")).toContainText("A Super Admin has to approve this first"); await a.locator("dialog[open]").getByRole("button", { name: "Delete picture" }).click(); await toast(a, "Sent to a Super Admin"); expect((await v.get(path)).status()).toBe(404); expect((await a.request.get(path)).status()).toBe(200); expect(await approveAll(browser)).toEqual(["Delete the picture “Admin picture” for good"]); expect((await a.request.get(path)).status()).toBe(404);
  expect(out).toEqual([]);
});
test("Google sign-in opens the dashboard only for people a Super Admin added", async ({ browser, request }) => {
  const O = "http://localhost:3100", BACK = `${O}/merchvoting/google/back`, stranger = await browser.newContext(), p = await stranger.newPage();
  await p.goto("/vitapadmins/login"); await expect(p.getByRole("link", { name: "Sign in with Google" })).toHaveAttribute("href", "/vitapadmins/google");
  const off = await request.get("/vitapadmins/google", { maxRedirects: 0 }), to = new URL(off.headers().location!); expect(off.status()).toBe(303); expect(to.origin + to.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
  expect(Object.fromEntries(to.searchParams)).toMatchObject({ response_type: "id_token", response_mode: "form_post", scope: "openid email", redirect_uri: BACK, hd: "*" }); expect(to.searchParams.has("client_secret")).toBe(false);
  const note = off.headers()["set-cookie"]!.split(";")[0]!, answer = (cookie?: string) => fetch(BACK, { method: "POST", redirect: "manual", body: new URLSearchParams({ id_token: "a.b.c" }), headers: cookie ? { cookie } : {} }).then((r) => r.headers.get("location"));
  expect(await answer(note)).toBe(`${O}/vitapadmins/login?error=google`); expect(await answer()).toBe(`${O}/merchvoting?no=google`); expect(await answer(note.replace(/.$/, "x").replace("=", "=x"))).toBe(`${O}/merchvoting?no=google`); // a forged or missing note learns nothing about the dashboard
  for (const [why, text] of [["google", "did not finish"], ["domain", "vitapstudent.ac.in"], ["unknown", "not been added yet"], ["<b>x", "did not finish"]]) { await p.goto(`/vitapadmins/login?error=${encodeURIComponent(why!)}`); await expect(p.locator(".note.bad")).toContainText(text!); }
  const enter = (c: typeof stranger, email: string, door = "desk") => c.request.post("/merchvoting/test-voter", { data: { email, door }, headers: { Origin: O } });
  for (const [email, no] of [["nobody@vitap.ac.in", "unknown"], ["super@vitopia.test", "domain"], ["someone@gmail.com", "domain"]]) { const r = await enter(stranger, email!); expect([r.status(), await r.json()], email).toEqual([403, { no }]); } await p.goto("/vitapadmins/users"); await expect(p).toHaveURL(/admins\/login/);

  const boss = await bossPage(browser); await boss.goto("/vitapadmins/users"); await boss.getByLabel("Name", { exact: true }).fill("Google Person"); await boss.getByLabel("Email", { exact: true }).fill("Google.Person@vitap.ac.in"); await boss.locator("form select[name=role]").selectOption("media_admin"); await boss.getByRole("button", { name: "Create account" }).click(); await expect(boss.locator(".inline .setup-code")).toContainText("sign in with Google");
  const mine = await browser.newContext(), m = await mine.newPage(), out = watch(m); expect((await enter(mine, "google.person@vitap.ac.in")).status()).toBe(204);
  const kept = (await mine.cookies()).find((c) => c.name.endsWith("vitopia-google"))!; expect(kept).toMatchObject({ httpOnly: true, sameSite: "Lax" });
  await m.goto("/vitapadmins/media"); await expect(m).toHaveURL(/\/verify$/); await secondStep(m, "google", undefined, true); /* Google vouched for them: straight to the picture to scan, with no code to type */ await expect(m).toHaveURL(/\/vitapadmins$/); await m.goto("/vitapadmins/login"); await expect(m).toHaveURL(/\/vitapadmins$/); await m.goto("/vitapadmins/users"); await expect(m.getByRole("heading", { level: 1 })).toHaveText("Not part of your role"); await m.goto("/vitapadmins/media"); await expect(m.getByRole("heading", { level: 1 })).toHaveText("Media library");
  await m.goto("/vitapadmins/password"); await m.getByLabel("Present password").fill("anything"); await m.getByLabel("New password").fill("a-long-password-1"); await m.getByLabel("Type it again").fill("a-long-password-1"); await m.getByRole("button", { name: "Save password" }).click(); await expect(m.getByRole("alert").filter({ hasText: "You signed in with Google" })).toBeVisible();
  await m.goto("/vitapadmins"); await m.getByRole("button", { name: "Sign out" }).first().click(); await expect(m).toHaveURL(/admins\/login/); await mine.addCookies([kept]); await m.goto("/vitapadmins/media"); await expect(m).toHaveURL(/admins\/login/); expect(out).toEqual([]); // the old cookie is worth nothing after signing out
});
test("a viewer sees every page a Super Admin sees, and can change nothing", async ({ browser }) => {
  test.setTimeout(300_000);
  const p = await bossPage(browser); await p.goto("/vitapadmins/users"); await p.getByLabel("Name", { exact: true }).fill("Look Only"); await p.getByLabel("Email", { exact: true }).fill("look.only@vitap.ac.in"); await p.locator("form select[name=role]").selectOption({ label: "Viewer (view only)" }); await p.getByRole("button", { name: "Create account" }).click(); const pw = (await p.locator(".inline p > code").textContent())!, setup = (await p.locator(".inline .setup-code code").textContent())!;
  const c = await browser.newContext(), v = await c.newPage(), out = watch(v); await v.goto(`/vitapadmins/login#setup=${setup}`); await expect(v).toHaveURL(/login$/); await v.getByLabel("Email").fill("look.only@vitap.ac.in"); await v.getByLabel("Password").fill(pw); await v.getByRole("button", { name: "Sign in" }).click(); await ownPassword(v, "nine quiet rivers 27"); await secondStep(v, "look", setup, true); // the setup link: from the password straight to the picture to scan, with nothing to type await expect(v.getByRole("heading", { level: 1 })).toHaveText("Hello, Look");
  const links = (q: Page) => q.locator("#adm-nav a").evaluateAll((a) => a.map((x) => x.getAttribute("href")!).filter((h) => h.startsWith("/vitapadmins"))), all = (await links(p)).filter((h) => h !== "/vitapadmins/approvals"); expect(all.length).toBeGreaterThan(20); expect(await links(v)).toEqual(all); await expect(v.getByRole("link", { name: /Entries and QR/ })).toHaveCount(0);
  await v.goto("/vitapadmins/approvals"); await expect(v.getByRole("heading", { level: 1 })).toHaveText("Not part of your role"); // requests can name players
  await v.goto("/vitapadmins/shirt-vote"); const wait = v.waitForEvent("download"); await v.getByRole("button", { name: "Download results" }).click(); expect((await wait).suggestedFilename()).toContain("vote");
  /** Everything on the page that can still be pressed or typed in, apart from searching a list and turning the preview. */
  const usable = (q: Page) => q.locator("#content").evaluate((el) => [...el.querySelectorAll("button, input, select, textarea, form")].filter((x) => !x.matches(":disabled") && !x.closest(".tools, .frame .seg")).map((x) => (x.textContent || x.getAttribute("aria-label") || x.tagName).trim().slice(0, 40)).filter((t) => t !== "Download results")); // saving the counts they can see changes nothing
  const rows = (q: Page) => q.locator("#content table:not(.rank) tbody tr").count();
  for (const href of all) {
    await v.goto(href); await expect(v.getByRole("heading", { level: 1 }), href).not.toHaveText(/Not part of your role|not found/i); expect(await usable(v), href).toEqual([]); await expect(v.locator("#content").getByRole("link", { name: /^(Add|Customise)/ }), href).toHaveCount(0);
    await p.goto(href); const noRole = await p.locator("#content td select[aria-label^='Role']").evaluateAll((s) => s.filter((x) => !(x as HTMLSelectElement).value).length); expect(await rows(v), href).toBe((await rows(p)) - noRole); // accounts without a role may be players, so a viewer is not shown them
    const first = v.locator("#content td a[href^='/vitapadmins/']").first(); if (!(await first.count())) continue;
    const to = (await first.getAttribute("href"))!; await v.goto(to); await expect(v.locator(".sheet dt").first(), to).toBeVisible(); expect(await usable(v), to).toEqual([]);
  }
  await v.goto("/vitapadmins/themes/maya"); expect(await usable(v)).toEqual([]); await expect(v.getByLabel("Animation", { exact: false }).first()).toBeDisabled();
  await v.goto("/vitapadmins/events/new"); await expect(v.getByRole("heading", { level: 1 })).toHaveText("Not part of your role");
  await v.goto("/vitapadmins/shirt-vote"); await expect(v.getByText("People who voted")).toBeVisible(); await expect(v.getByRole("heading", { name: /Who voted/ })).toHaveCount(0); await p.goto("/vitapadmins/shirt-vote"); await expect(p.getByRole("heading", { name: /Who voted/ })).toBeVisible();
  await v.goto("/preview/maya"); await expect(v).toHaveURL(/preview\/maya/); expect(out).toEqual([]);
  // the Super Admin's own requests, sent again with the viewer's sign-in
  await p.goto("/vitapadmins/faqs"); for (const [press, page] of [["Unpublish", "faqs"], ["Publish", "faqs"]] as const) {
    const sent = p.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]); await p.locator("td.act").getByRole("button", { name: press, exact: true }).first().click(); const r = await sent; await toast(p, press === "Publish" ? "Published" : "Moved back to drafts");
    const again = await c.request.post(`/vitapadmins/${page}`, { headers: { "next-action": r.headers()["next-action"]!, "content-type": r.headers()["content-type"]!, origin: "http://localhost:3100" }, data: r.postData()! }); expect(await again.text()).toContain("does not allow");
  }
  await v.goto("/sportsportal/staff"); await expect(v).toHaveURL(/staff\/login/); await expect(v.getByText("not a coordinator account")).toBeVisible();
  const g = await browser.newContext(), google = await g.newPage(); expect((await g.request.post("/merchvoting/test-voter", { data: { email: "look.only@vitap.ac.in", door: "desk" }, headers: { Origin: "http://localhost:3100" } })).status()).toBe(204); await google.goto("/vitapadmins"); await enterCode(google, "look"); await expect(google.getByRole("heading", { level: 1 })).toHaveText("Hello, Look"); await google.goto("/vitapadmins/settings"); expect(await usable(google)).toEqual([]);
  await p.goto("/vitapadmins/users"); const row = p.getByRole("row", { name: /look\.only@vitap\.ac\.in/ }); await row.getByRole("checkbox").uncheck(); await row.getByRole("button", { name: "Save" }).click(); await p.locator("dialog[open]").getByRole("button", { name: "Change access" }).click(); await toast(p, "Access updated"); for (const q of [v, google]) { await q.goto("/vitapadmins/activity"); await expect(q).toHaveURL(/admins\/login/); } // switched off: both sign-ins end at once
});

test("the first screen: lasers over Central Block write the countdown and VITOPIA 27, with no buttons and no zoom", async ({ browser }) => {
  test.setTimeout(240_000); const admin = await bossPage(browser), page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage(); await quietIntro(page); await activate(admin, "Maya");
  try {
    await page.goto("/sports"); await page.goto("/"); const home = page.frameLocator("iframe.vx-frame"), hero = home.locator("#hero"), wrote = () => hero.getAttribute("data-lasers");
    await expect(hero).toHaveAttribute("data-lasers", /^\d\d+:\d\d:\d\d:\d\d$/, { timeout: 40_000 }); const first = await wrote(); await expect.poll(wrote, { timeout: 5_000 }).not.toBe(first);
    const said = (await home.locator("#countdown").textContent())!.match(/\d+/g)!; expect((await wrote())!.split(":").slice(0, 2)).toEqual(said.slice(0, 2)); // the same time in words, for screen readers
    await expect(hero).toHaveAttribute("data-lasers", "VITOPIA 27", { timeout: 20_000 }); await expect(hero).toHaveAttribute("data-lasers", /:/, { timeout: 20_000 });
    await expect(hero.locator("a, button")).toHaveCount(0); await expect(home.getByRole("timer")).toHaveCount(1); // one countdown on the page
     await expect(home.getByRole("heading", { level: 1 })).toContainText("VITopia 27");
    for (const [width, height] of [[1366, 768], [390, 844], [844, 390]] as const) { // it fills the screen, stays its own size under the pointer and a press, and leads nowhere
      await page.setViewportSize({ width, height }); await page.waitForTimeout(500); const size = () => home.locator(".scene").evaluate((e) => { const r = e.getBoundingClientRect(); return [r.left, r.width, getComputedStyle(e).transform].join(); }), was = await size(); expect(was).toBe(`0,${width},none`);
      await page.mouse.move(width / 2, height * .6); await page.mouse.click(width / 2, height * .6); await page.waitForTimeout(700); expect(await size()).toBe(was); expect(new URL(page.url()).pathname).toBe("/");
    }
  } finally { await activate(admin, "Rangverse"); }
});

test("the words under the photographs stand out: a title and its date in light letters on the page itself, without a box", async ({ browser, page }) => {
  const admin = await bossPage(browser); await activate(admin, "Maya");
  try {
    await quietIntro(page); await page.goto("/gallery"); const cap = page.locator(".pcap").first(); await expect(cap.locator("b")).not.toBeEmpty(); await expect(cap.locator("i")).toHaveText(/^\d{1,2} [A-Z][a-z]{2} 20\d\d$/);
    expect(await cap.evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e.querySelector("b")!).color])).toEqual(["rgba(0, 0, 0, 0)", "rgb(241, 236, 255)"]);
  } finally { await activate(admin, "Rangverse"); }   // the tests after this one start from Rangverse
});

test("the 2026 photographs load on the gallery, the pro shows and the culturals", async ({ page }) => {
  await quietIntro(page);
  for (const path of ["/gallery", "/pro-shows", "/culturals"]) {
    await page.goto(path); const pics = page.locator('img[src*="/art/past26/"]:not(.opening img)'); /* the opening's own pictures are described together, by the scene */ expect(await pics.count(), path).toBeGreaterThan(7);
    await pics.first().evaluate((i) => i.scrollIntoView({ block: "center" })); /* the gallery's photographs never stand still, which scrollIntoViewIfNeeded waits for */ await expect.poll(() => pics.first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300); expect((await pics.first().getAttribute("alt"))!.length).toBeGreaterThan(10);
  }
});

test("the buttons: four kinds in the festival's colours, each with a focus ring, and still for people who ask for less motion", async ({ browser }) => {
  const admin = await bossPage(browser), page = await (await browser.newContext({ viewport: { width: 1366, height: 900 } })).newPage(); await quietIntro(page); await activate(admin, "Maya");
  try {
    await page.goto("/sports"); await page.goto("/"); const home = page.frameLocator("iframe.vx-frame"), look = (l: import("@playwright/test").Locator) => l.evaluate((e) => { const a = getComputedStyle(e, "::after"), b = getComputedStyle(e, "::before"); return { face: a.backgroundColor, edge: b.backgroundColor, cut: a.clipPath.startsWith("polygon"), ink: getComputedStyle(e).color }; });
    const gold = "rgb(255, 191, 80)", navy = "rgb(17, 24, 44)", ivory = "rgb(255, 244, 223)";
    await page.mouse.move(2, 400); await expect(home.locator("#about .btn").first()).toBeVisible({ timeout: 25_000 });
    expect(await look(page.locator(".my-top .btn"))).toEqual({ face: gold, edge: gold, cut: true, ink: navy });
    expect(await look(home.locator("#about .btn").first())).toMatchObject({ edge: gold, cut: true }); expect(await look(home.locator("#about .btn.ghost"))).toEqual({ face: navy, edge: gold, cut: true, ink: ivory });
    expect((await look(page.locator(".vx-song > button").last())).edge).toBe(gold);
    await page.locator(".menu-btn").focus(); await page.keyboard.press("Shift+Tab"); await page.locator(".my-top .btn").focus(); expect(await page.locator(".my-top .btn").evaluate((e) => getComputedStyle(e).outlineStyle)).toBe("solid");
    await page.emulateMedia({ reducedMotion: "reduce" }); await page.locator(".my-top .btn").hover(); expect(await page.locator(".my-top .btn").evaluate((e) => parseFloat(getComputedStyle(e).transitionDuration))).toBeLessThan(0.001);
  } finally { await activate(admin, "Rangverse"); }
});
