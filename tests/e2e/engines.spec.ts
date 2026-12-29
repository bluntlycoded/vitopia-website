// The opening, the moving painting and the song button in the engines behind Safari and Firefox (ENGINES=webkit,firefox). The dashboard part stays in Chromium.
import { chromium, expect, firefox, test, webkit, type Page } from "@playwright/test";
import { bossPage, watch } from "./helpers";
test.describe.configure({ mode: "serial" });
const KINDS = { webkit, firefox, chromium }, wanted = (process.env.ENGINES ?? "").split(",").filter((k): k is keyof typeof KINDS => k in KINDS);
async function maya(p: Page) { if (/data-theme="maya"/.test(await (await p.request.get("/")).text())) return; await p.goto("/vitapadmins/themes"); const card = p.locator(".themes > li").filter({ hasText: "Maya" }); await card.getByRole("button", { name: "Activate", exact: true }).click(); await card.getByRole("dialog").getByRole("button", { name: "Activate Maya" }).click(); await expect(p.locator(".toasts")).toContainText("Every visitor now gets this theme", { timeout: 20_000 }); }
for (const kind of wanted) for (const [where, o] of [["computer", { viewport: { width: 1366, height: 768 } }], ["phone", { viewport: { width: 390, height: 844 }, hasTouch: true }]] as const)
  test(`${kind}, ${where}: the opening ends, the painting moves and nothing breaks`, async ({ browser, baseURL }) => {
    test.setTimeout(240_000); await maya(await bossPage(browser)); const other = await KINDS[kind].launch(kind === "chromium" && process.env.PW_CHANNEL !== "chromium" ? { channel: "msedge" } : { channel: undefined, args: [] }); // the settings' channel and switches are Chromium's
    try {
      const page = await (await other.newContext({ ...o, baseURL })).newPage(), errors = watch(page); let threads = 0, own = 0;
      // before every picture Playwright writes an empty style sheet into each frame, in WebKit only, and the content policy refuses it: that many refusals are its own, one more is ours
      const shot = (o: Parameters<Page["screenshot"]>[0]) => { if (kind === "webkit") own += page.frames().length; return page.screenshot(o); }; page.on("worker", () => { threads++; }); await page.goto("/"); const home = page.frameLocator("iframe.vx-frame");
      await expect(home.locator('#intro[data-beat="film"]')).toBeAttached({ timeout: 90_000 }); await shot({ path: `test-results/engines/${kind}-${where}-film.png` });
      await home.locator(".skipb").evaluate((b: HTMLElement) => b.click()); await expect(home.locator("#intro")).toHaveCount(0, { timeout: 30_000 }); await page.waitForTimeout(3000);
      const how = await home.locator("html").evaluate((h) => (h.classList.contains("live") ? "moving 3D" : h.classList.contains("flat") ? "still picture" : "nothing")), seen = new Set<string>();
      for (let i = 0; i < 6; i++) { seen.add((await shot({ clip: { x: o.viewport.width * .2, y: 150, width: o.viewport.width * .6, height: 200 } })).toString("base64")); await page.waitForTimeout(400); }
      await shot({ path: `test-results/engines/${kind}-${where}-home.png` });
      test.info().annotations.push({ type: "drawn", description: `${how}, ${threads} threads, ${seen.size} different pictures of 6` }); console.log(`${kind} ${where}: ${how}, ${threads} threads, ${seen.size} different pictures of 6`, errors.slice(0, 4));
      expect(how).toBe("moving 3D"); expect(seen.size).toBeGreaterThan(1); const refused = /^Refused to apply a stylesheet/; expect(errors.filter((e) => refused.test(e)).length, "style sheets refused").toBeLessThanOrEqual(own); expect(errors.filter((e) => !refused.test(e) && !/youtube|ERR_|Failed to load resource|cookie|partition/i.test(e))).toEqual([]);
    } finally { await other.close(); }
  });
