import { readFileSync } from "node:fs";
import { expect, type Browser, type Page } from "@playwright/test";
export const PASSWORD = () => /LOCAL_ADMIN_PASSWORD=(.*)/.exec(readFileSync(".env.local", "utf8"))![1]!.trim();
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
export const quietIntro = (page: Page) => page.addInitScript(() => { try { sessionStorage.setItem("vitopia:intro", "1"); } catch { /* storage blocked */ } });
/** A Super Admin approves everything that is waiting. Returns the titles, oldest first. */
export async function approveAll(browser: Browser) {
  const c = await browser.newContext({ storageState: state("super") }), p = await c.newPage(), done: string[] = []; await p.goto("/vitapadmins/approvals");
  while (await p.locator(".request").count()) { const n = await p.locator(".request").count(), first = p.locator(".request").first(); done.push(await first.locator("> h2").innerText()); await first.getByRole("button", { name: "Approve" }).click(); await expect(p.locator(".toasts")).toContainText("Approved. The change is made"); await expect(p.locator(".request")).toHaveCount(n - 1); }
  await c.close(); return done;
}
