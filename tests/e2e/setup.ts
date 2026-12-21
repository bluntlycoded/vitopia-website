import { expect, test } from "@playwright/test";
import { PASSWORD, state } from "./helpers";
for (const who of ["super", "events", "content"]) test(`sign in as ${who}`, async ({ page }) => {
  await page.goto("/admin/login"); await page.getByLabel("Email").fill(`${who}@vitopia.test`); await page.getByLabel("Password").fill(PASSWORD()); await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Hello"); await page.context().storageState({ path: state(who) });
});
