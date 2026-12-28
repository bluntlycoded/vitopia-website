import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { codeFor, stepAt } from "../../src/lib/auth/totp";
import { expect, type Browser, type BrowserContextOptions, type Page } from "@playwright/test";
export const PASSWORD = () => /LOCAL_ADMIN_PASSWORD=(.*)/.exec(readFileSync(".env.local", "utf8"))![1]!.trim();
/** Finishes signing in: sets up the authenticator app the way a person would, from the setup code and the key on the page, and keeps that key for later codes. setup: the code a Super Admin was shown. The sample accounts see theirs on the page. linked: they came with a setup link. */
export async function secondStep(page: Page, who: string, setup?: string, linked = false) {
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Set up your authenticator app", { timeout: 30_000 }); if (!linked) await expect(page.getByTestId("sample-setup-code")).toHaveCount(setup ? 0 : 1);
  if (!linked) { await page.getByLabel("Setup code").fill(setup ?? await page.getByTestId("sample-setup-code").innerText()); await page.getByRole("button", { name: "Continue" }).click(); }
  await page.getByText("I cannot scan it").click(); const key = (await page.getByTestId("step-key").innerText()).replace(/\s/g, "");
  mkdirSync("test-results/auth", { recursive: true }); writeFileSync(`test-results/auth/${who}.key`, key);
  const step = stepAt(Date.now()); writeFileSync(`test-results/auth/${who}.step`, String(step)); await page.getByLabel("Code from the app").fill(codeFor(key, step)); await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.locator(".recovery li")).toHaveCount(10); const codes = await page.locator(".recovery code").allInnerTexts();
  await page.getByLabel("I have saved them").check(); await page.getByRole("button", { name: "Continue" }).click();
  return { key, codes };
}
/** The next code of someone whose app is set up. Each works once, also across test files, so this waits for a new one when it has to. */
export async function nextCode(who: string) {
  const file = `test-results/auth/${who}.step`, n = Math.max(stepAt(Date.now()), Number(readFileSync(file, "utf8")) + 1);
  while (n > stepAt(Date.now()) + 1) await new Promise((r) => setTimeout(r, 500));
  writeFileSync(file, String(n)); return codeFor(readFileSync(`test-results/auth/${who}.key`, "utf8"), n);
}
export async function enterCode(page: Page, who: string) { await expect(page.getByRole("heading", { level: 1 })).toHaveText("Enter your code", { timeout: 20_000 }); await page.getByLabel("Code from the app").fill(await nextCode(who)); await page.getByRole("button", { name: "Continue" }).click(); }
/** Someone new chooses a password in place of the one they were given. */
export async function ownPassword(page: Page, password: string) { await expect(page.getByRole("heading", { level: 1 })).toHaveText("Choose a password", { timeout: 20_000 }); await page.getByLabel("New password").fill(password); await page.getByLabel("Type it again").fill(password); await page.getByRole("button", { name: "Save password" }).click(); }
/** Whether this browser draws 3D with a graphics chip. GitHub's machines have none, and the website is right to show its painted background there (src/lib/gpu.ts). */
export const draws3d = (page: Page) => page.evaluate(() => { const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }), x = gl?.getExtension("WEBGL_debug_renderer_info"); return !!gl && !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER))); });
export const state = (who: string) => `test-results/auth/${who}.json`;
export const THEMES = ["rangverse", "navarasa", "maya"] as const;
/** Everything the page complains about, minus notices from the graphics driver. */
export function watch(page: Page) {
  const out: string[] = [];
  page.on("console", (m) => { if (m.type() === "error" && !/GPU stall|GL Driver/.test(m.text())) out.push(m.text()); });
  page.on("pageerror", (e) => out.push(e.message));
  page.on("response", (r) => { if (r.status() >= 400 && new URL(r.url()).pathname !== "/api/view") out.push(`${r.status()} ${r.url()}`); });
  return out;
}
/** No opening: the shared one, and Maya's home page's own, which another page only calls off once its scripts have started (too late for a test that goes straight on, on a slow machine). */
export const quietIntro = (page: Page) => page.addInitScript(() => { try { sessionStorage.setItem("vitopia:intro", "1"); sessionStorage.setItem("vx:intro", "1"); } catch { /* storage blocked */ } });
/**
 * The website wants a new code before the few things that matter most when the last one is over 15 minutes old. A slow machine takes longer than that for all
 * the tests, so the Super Admin types one whenever asked, like a person. A new code ends the pass before it, so the saved sign-in is renewed for the tests that follow.
 */
export async function answersCode(page: Page) {
  const box = page.locator("dialog[open]").filter({ hasText: "Is it still you?" });
  await page.addLocatorHandler(box, async () => { await box.getByLabel("Code").fill(await nextCode("super")); await box.getByRole("button", { name: "Continue" }).click(); await expect(box).toBeHidden(); await page.context().storageState({ path: state("super") }); });
  return page;
}
export const bossPage = async (browser: Browser, more: BrowserContextOptions = {}) => answersCode(await (await browser.newContext({ storageState: state("super"), ...more })).newPage());
/** A Super Admin approves everything that is waiting. Returns the titles, oldest first. */
export async function approveAll(browser: Browser) {
  const p = await bossPage(browser), c = p.context(), done: string[] = []; await p.goto("/vitapadmins/approvals");
  while (await p.locator(".request").count()) { const n = await p.locator(".request").count(), first = p.locator(".request").first(); done.push(await first.locator("> h2").innerText()); await first.getByRole("button", { name: "Approve" }).click(); await expect(p.locator(".toasts")).toContainText("Approved. The change is made"); await expect(p.locator(".request")).toHaveCount(n - 1); }
  await c.close(); return done;
}
