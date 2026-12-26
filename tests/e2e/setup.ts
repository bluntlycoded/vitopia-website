import { expect, test } from "@playwright/test";
import { PASSWORD, secondStep, state } from "./helpers";
for (const who of ["super", "admin", "events", "content", "viewer"]) test(`sign in as ${who}`, async ({ page }) => {
  await page.goto("/vitapadmins/login"); await page.getByLabel("Email").fill(`${who}@vitopia.test`); await page.getByLabel("Password").fill(PASSWORD()); await page.getByRole("button", { name: "Sign in" }).click();
  if (who !== "viewer") await secondStep(page, who); // a viewer changes nothing, so a password is enough
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Hello", { timeout: 30_000 }); await page.context().storageState({ path: state(who) });
});
