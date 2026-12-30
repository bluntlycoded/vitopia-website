// Sports registration from an empty set-up to a scanned ticket.
import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { approveAll, bossPage, enterCode, PASSWORD, secondStep, quietIntro, state, watch } from "./helpers";
test.describe.configure({ mode: "serial" });
const PORTAL = "http://localhost:3100/sportsportal";
const toast = (p: Page, t: string | RegExp) => expect(p.locator(".toasts")).toContainText(t, { timeout: 20_000 });
async function player(browser: Browser, name: string, side: "men" | "women", campus = "North Campus") {
  const p = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(); await quietIntro(p);
  await p.goto(PORTAL); await p.getByRole("link", { name: `Register for ${side}’s sports` }).click();
  await p.getByLabel("Your email address").fill(`${name.toLowerCase().replace(" ", ".")}@campus.example.com`); await p.getByRole("button", { name: "Send me a code" }).click();
  const code = await p.locator(".sf-test b").innerText(); await p.getByLabel("Code", { exact: true }).fill(code === "000000" ? "111111" : "000000"); await p.getByRole("button", { name: "Sign in", exact: true }).click(); await expect(p.getByText("That code is wrong")).toBeVisible();
  await p.getByLabel("Code", { exact: true }).fill(code); await p.getByRole("button", { name: "Sign in", exact: true }).click();
  await p.getByLabel(/^Full name/).fill(name); await p.getByLabel(/^Phone number/).fill("9876543210"); await p.getByLabel(/^Date of birth/).fill("2005-05-05"); await p.getByLabel(/^Gender/).selectOption(side === "men" ? "male" : "female"); await p.getByLabel(/^University or campus/).selectOption(campus.endsWith("!") ? "other" : { label: campus }); if (campus.endsWith("!")) await p.getByLabel(/^Name of your university/).fill(campus.slice(0, -1)); await p.getByLabel(/^College ID number/).fill("AB12"); await p.getByLabel(/I agree/).check();
  await p.getByRole("button", { name: "Save and continue" }).click(); await expect(p.getByRole("heading", { name: "Enter a sport" })).toBeVisible(); return p;
}
test("the portal and the public website stay apart", async ({ browser }) => {
  const p = await (await browser.newContext()).newPage(); await quietIntro(p);
  for (const path of ["/portal", "/portal/me", "/portal/staff/login", "/api/digilocker/start", "/sports-registration", "/me", "/staff"]) expect((await p.goto(path))!.status(), path).toBe(404);
  const boss = await bossPage(browser); expect((await boss.goto("/preview/maya/portal"))!.status()).toBe(404);
  for (const path of ["/", "/sports", "/registration", "/sitemap.xml", "/robots.txt"]) { const html = await (await p.request.get(path)).text(); expect(html, path).not.toMatch(/sportsportal|\/portal|sports portal/i); }
  for (const path of ["/vitapadmins", "/vitapadmins/login", "/sports", "/about", "/sitemap.xml", "/preview/maya", "/portal"]) { const r = (await p.goto(PORTAL + path))!; expect(r.status(), path).toBe(404); expect(await p.locator("[data-theme]").count(), path).toBe(0); }
  const first = (await p.goto(PORTAL))!; expect(first.headers()["x-robots-tag"]).toContain("noindex"); await expect(p.getByText("Registration is not open right now")).toBeVisible();
});
test("an admin sets it up", async ({ browser }) => {
  const p = await (await browser.newContext({ storageState: state("events") })).newPage();
  for (const [title, division] of [["Test Doubles (Men)", "men"], ["Test Doubles (Women)", "women"]]) { await p.goto("/vitapadmins/events/new"); await p.getByLabel("Title (required)").fill(title!); await p.getByLabel(/^Category/).selectOption({ label: "Racquet and board" }); await p.getByLabel(/^Entry(?! fee)/).selectOption("team"); await p.getByLabel(/^Division/).selectOption(division!); await p.getByLabel("Team size").fill("Pair"); await p.getByLabel(/^Status|^Visibility/).selectOption("published"); await p.getByRole("button", { name: "Add event" }).click(); await toast(p, "Sent to a Super Admin"); } expect(await approveAll(browser)).toHaveLength(2);
  await p.goto("/vitapadmins/sports-registration"); for (const [label, path] of [["Entries and QR tickets", "/staff"], ["Scan tickets", "/staff/scan"]]) await expect(p.getByRole("navigation", { name: "Admin sections" }).getByRole("link", { name: label! })).toHaveAttribute("href", PORTAL + path);
  const door = await (await browser.newContext()).newPage(); await door.goto(`${PORTAL}/staff/scan`); await door.getByLabel("Email").fill("events@vitopia.test"); await door.getByLabel("Password").fill(PASSWORD()); await door.getByRole("button", { name: "Sign in" }).click(); await enterCode(door, "events"); await expect(door.getByRole("heading", { name: "Scan tickets" })).toBeVisible();
  const media = await (await browser.newContext()).newPage(); await media.goto("/vitapadmins/login"); await media.getByLabel("Email").fill("media@vitopia.test"); await media.getByLabel("Password").fill(PASSWORD()); await media.getByRole("button", { name: "Sign in" }).click(); await secondStep(media, "media"); await expect(media.getByRole("link", { name: "Media library" })).toBeVisible(); await expect(media.getByRole("link", { name: "Scan tickets" })).toHaveCount(0);
  for (const c of ["North Campus", "South Campus"]) { await p.getByPlaceholder("Add a campus or college").fill(c); await p.getByRole("button", { name: "Add", exact: true }).click(); await toast(p, "Sent to a Super Admin"); await approveAll(browser); await p.reload(); await expect(p.locator(`.campuses input[value="${c}"]`)).toBeVisible(); }
  for (const t of ["Test Doubles (Men)", "Test Doubles (Women)"]) { const row = p.getByRole("row").filter({ hasText: t }); await expect(row.getByLabel(/^Most players/)).toHaveValue("2"); await row.getByLabel("Taking entries").check(); await row.getByRole("button", { name: "Save" }).click(); await toast(p, "Sent to a Super Admin"); await approveAll(browser); await p.reload(); await expect(row.getByLabel("Taking entries")).toBeChecked(); }
  await p.getByRole("button", { name: "Allow only approved emails" }).click(); await p.locator("dialog[open]").getByRole("button", { name: "Allow only approved" }).click(); await toast(p, "Sent to a Super Admin"); await approveAll(browser); await p.reload();
  for (const [v, says] of [["@gmail.com", "free email account"], ["@campus.example.com", "Sent to a Super Admin"]]) { await p.getByPlaceholder("@college.edu or name@college.edu").fill(v!); await p.getByRole("button", { name: "Approve" }).click(); await toast(p, says!); }
  await p.getByRole("button", { name: "Open registration" }).click(); await p.locator("dialog[open]").getByRole("button", { name: "Open", exact: true }).click(); await toast(p, "Sent to a Super Admin"); expect(await approveAll(browser)).toEqual(["Let everyone with an @campus.example.com address register for sports", "Open sports registration"]);
});
test("players and coordinators can use Google", async ({ browser, request }) => {
  const O = "http://localhost:3100", enter = async (email: string, door: string) => { const c = await browser.newContext({ viewport: { width: 390, height: 844 } }); const r = await c.request.post("/merchvoting/test-voter", { data: { email, door }, headers: { Origin: O } }); return [await c.newPage(), r.status()] as const; };
  const p = await (await browser.newContext({ viewport: { width: 360, height: 780 } })).newPage(), out = watch(p); await p.goto(`${PORTAL}/me`); await expect(p.getByRole("link", { name: "Continue with Google" })).toHaveAttribute("href", "/sportsportal/google"); await expect(p.getByLabel("Your email address")).toBeVisible();
  expect(await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); expect((await new AxeBuilder({ page: p }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await p.goto(`${PORTAL}/me?error=domain`); await expect(p.getByRole("alert").filter({ hasText: "Get a code by email instead" })).toBeVisible(); await p.goto(`${PORTAL}/staff/login?error=unknown`); await expect(p.getByText("not been added yet")).toBeVisible(); await expect(p.getByRole("link", { name: "Sign in with Google" })).toHaveAttribute("href", "/sportsportal/staff/google"); expect(out).toEqual([]);
  const any = new URL((await request.get(`${PORTAL}/google`, { maxRedirects: 0 })).headers().location!); expect(any.host).toBe("accounts.google.com"); expect(any.searchParams.has("hd")).toBe(false); expect(new URL((await request.get(`${PORTAL}/staff/google`, { maxRedirects: 0 })).headers().location!).searchParams.get("hd")).toBe("*");
  expect((await enter("not.approved@gmail.com", "player"))[1]).toBe(403); // the same rule as for a code by email
  const [a, ok] = await enter("google.player@campus.example.com", "player"); expect(ok).toBe(204); await a.goto(`${PORTAL}/me`); await expect(a.getByText("Signed in as google.player@campus.example.com")).toBeVisible(); await a.goto("/vitapadmins/users"); await expect(a).not.toHaveURL(/users$/); // a player is still only a player
  await a.goto(`${PORTAL}/me`); await a.getByRole("button", { name: "Sign out" }).click(); await expect(a.getByRole("link", { name: "Continue with Google" })).toBeVisible();
  expect((await enter("google.player@campus.example.com", "staff"))[1]).toBe(403);
  // the same person can be given a role afterwards, although players are not in the Users list
  const boss = await bossPage(browser), add = async () => { await boss.goto("/vitapadmins/users"); await boss.getByLabel("Name", { exact: true }).fill("Player Too"); await boss.getByLabel("Email", { exact: true }).fill("google.player@campus.example.com"); await boss.locator("form select[name=role]").selectOption("radio_coordinator"); await boss.getByRole("button", { name: "Create account" }).click(); };
  await add(); await expect(boss.getByText("had signed in as a sports player")).toBeVisible(); await expect(boss.locator(".inline code")).toBeVisible(); await expect(boss.getByRole("region", { name: "Users" })).toContainText("google.player@campus.example.com");
  await add(); await expect(boss.getByText("already has an account")).toBeVisible();
});
test("players form a team, a coordinator confirms it, and each ticket works once", async ({ browser }) => {
  test.setTimeout(180_000);
  const cap = await player(browser, "Test Captain", "men"), problems = watch(cap), mate = await player(browser, "Test Mate", "men"), far = await player(browser, "Far Player", "men", "South Campus"), woman = await player(browser, "Test Woman", "women");
  const outsider = await (await browser.newContext()).newPage(); await outsider.goto(`${PORTAL}/me`); await outsider.getByLabel("Your email address").fill("someone@elsewhere.example.com"); await outsider.getByRole("button", { name: "Send me a code" }).click(); await expect(outsider.getByText("not approved")).toBeVisible();
  const admin = await (await browser.newContext({ storageState: state("events") })).newPage(); await admin.goto("/vitapadmins/sports-registration"); await admin.getByRole("button", { name: "Let any email address register" }).click(); await toast(admin, "Sent to a Super Admin"); await approveAll(browser);
  await outsider.getByRole("button", { name: "Send me a code" }).click(); await expect(outsider.locator(".sf-test b")).toBeVisible();
  const away = await player(browser, "Away Player", "men", "Faraway Example University!"); await expect(away.getByText("Faraway Example University, men")).toBeVisible();
  await admin.reload(); const row = admin.getByRole("listitem").filter({ hasText: "Faraway Example University" }).last(); await expect(row).toContainText("1 player"); await row.getByRole("button", { name: "Accept" }).click(); await toast(admin, "Sent to a Super Admin"); await approveAll(browser); await admin.reload(); await expect(admin.locator(`.campuses input[value="Faraway Example University"]`)).toBeVisible();
  await expect(woman.getByLabel(/^Sport/).locator("option")).toHaveText(["Choose", "Test Doubles (Women), 2 players"]);
  await cap.getByLabel(/^Sport/).selectOption({ label: "Test Doubles (Men), 2 players" }); await cap.getByLabel(/^Team name/).fill("Test Smashers"); await cap.getByRole("button", { name: "Create the team" }).click();
  const code = await cap.locator(".sf-code b").innerText(); await expect(cap.getByText("You need 1 more player")).toBeVisible();
  for (const [p, why] of [[far, "another campus"], [woman, "men's event"]] as const) { await p.getByLabel(/^Team code/).fill(code); await p.getByRole("button", { name: "Join the team" }).click(); await expect(p.getByText(why)).toBeVisible(); }
  await mate.getByLabel(/^Team code/).fill(code); await mate.getByRole("button", { name: "Join the team" }).click(); await expect(mate.getByRole("heading", { name: "Test Smashers" })).toBeVisible();
  await cap.reload(); expect((await new AxeBuilder({ page: cap }).include("main").withRules(["label", "button-name", "color-contrast", "select-name"]).analyze()).violations).toEqual([]);
  await cap.getByRole("button", { name: "Send to the coordinator" }).click(); await expect(cap.getByText("With the coordinator")).toBeVisible();

  const c = await (await browser.newContext()).newPage(); await c.goto(`${PORTAL}/staff`); await expect(c).toHaveURL(/staff\/login/); await c.getByLabel("Email").fill("coordinator@vitopia.test"); await c.getByLabel("Password").fill(PASSWORD()); await c.getByRole("button", { name: "Sign in" }).click();
  await expect(c.getByText("You have no sports yet")).toBeVisible(); await c.getByRole("button", { name: "Sign out" }).click(); await expect(c.getByRole("heading", { name: "Coordinator sign-in" })).toBeVisible(); await c.goto(`${PORTAL}/staff/scan`); await expect(c).toHaveURL(/staff\/login/);
  await c.getByLabel("Email").fill("coordinator@vitopia.test"); await c.getByLabel("Password").fill(PASSWORD()); await c.getByRole("button", { name: "Sign in" }).click(); await expect(c.getByRole("heading", { name: "Scan tickets" })).toBeVisible(); const staffProblems = watch(c); const main = await c.context().newPage(); await main.goto("/vitapadmins/login"); await expect(main.getByRole("link", { name: "Open the sports portal" })).toHaveAttribute("href", `${PORTAL}/staff`); for (const u of ["/vitapadmins/users", "/vitapadmins/events"]) { await main.goto(u); await expect(main.getByRole("heading", { name: "Coordinators work in the sports portal" })).toBeVisible(); } await main.goto("/preview/maya"); await expect(main).toHaveURL("/");
  const boss = await bossPage(browser); await boss.goto("/vitapadmins/users"); await expect(boss.getByText("test.captain@campus.example.com")).toHaveCount(0);
  await boss.locator(".sports-pick").getByLabel("Test Doubles (Men)").check(); await boss.getByRole("button", { name: "Save sports" }).click(); await toast(boss, "Sports updated");
  await c.goto(`${PORTAL}/staff`); await expect(c.getByRole("link", { name: "Test Doubles (Women)" })).toHaveCount(0); await c.getByLabel("Search").fill("smash"); await c.getByRole("button", { name: "Show" }).click(); await expect(c).toHaveURL(/sportsportal\/staff\?.*q=smash/); await c.getByRole("link", { name: "Test Smashers" }).click(); await expect(c.getByRole("button", { name: "Confirm entry" }).first()).toBeDisabled();
  for (let i = 1; i <= 2; i++) { await c.getByRole("button", { name: "ID matches" }).first().click(); await c.locator("dialog[open]").getByRole("button", { name: "It matches" }).click(); await toast(c, "Sent to a Super Admin"); await expect(c.locator(".pending")).toContainText("ID checked and correct for"); await approveAll(browser); await c.reload(); await expect(c.locator(".players .badge.published")).toHaveCount(i); }
  await c.getByRole("button", { name: "Confirm entry" }).first().click(); await c.locator("dialog[open]").getByRole("button", { name: "Confirm entry" }).click(); await toast(c, "Sent to a Super Admin"); await cap.reload(); await expect(cap.locator(".sf-qr svg")).toHaveCount(0); expect(await approveAll(browser)).toEqual(["Confirm “Test Smashers”, Test Doubles (Men)"]);
  await cap.reload(); await expect(cap.locator(".sf-qr svg")).toBeVisible(); const ticket = await cap.locator(".sf-mono").innerText(); await mate.reload(); expect(await mate.locator(".sf-mono").innerText()).not.toBe(ticket);
  await c.goto(`${PORTAL}/staff/scan`); const result = c.locator(".scan-result > h2"), type = async (t: string) => { await c.getByLabel(/Or type the code/).fill(t); await c.getByRole("button", { name: "Check code" }).click(); };
  await type(ticket); await expect(result).toHaveText("Valid"); await type(ticket); await expect(result).toHaveText("Already used"); await type("AAAA-BBBB-CCCC-DDDD"); await expect(result).toHaveText("Not valid");
  await cap.reload(); await expect(cap.getByText(/^Used on/)).toBeVisible();
  // an organiser who also plays: deleting that account is refused, since it would take the team's entry with it
  await boss.goto("/vitapadmins/users"); const add = boss.locator("form.inline"); await add.getByLabel("Name").fill("Test Captain"); await add.getByLabel("Email").fill("test.captain@campus.example.com"); await add.getByRole("button", { name: "Create account" }).click(); await expect(add.getByRole("status")).toContainText("sports player"); const both = boss.getByRole("row", { name: /test\.captain@campus\.example\.com/ });
  await both.getByRole("button", { name: "Delete" }).click(); await boss.locator("dialog[open]").getByRole("button", { name: "Delete account" }).click(); await toast(boss, "also registered for sports"); await boss.reload(); await expect(both).toBeVisible();
  await boss.goto("/vitapadmins/activity"); await expect(boss.getByText(/Test Smashers, Test Doubles \(Men\)/).first()).toBeVisible(); expect(problems).toEqual([]); expect(staffProblems).toEqual([]);
});

test("under maintenance every visitor gets the coming soon screen, open pages included, and the dashboard brings the website back", async ({ browser }) => {
  test.setTimeout(180_000);
  const admin = await bossPage(browser), visitor = await (await browser.newContext()).newPage(), problems = watch(visitor); await quietIntro(visitor); await visitor.goto("/schedule");
  const soon = visitor.getByRole("heading", { level: 1, name: "VITopia 2027 is coming soon" }), card = admin.locator(".card").filter({ hasText: "The website is" });
  await admin.goto("/vitapadmins"); await card.getByRole("button", { name: "Start maintenance" }).first().click(); await admin.getByRole("dialog").getByRole("button", { name: "Start maintenance" }).click(); await expect(card).toContainText("under maintenance", { timeout: 20_000 });
  try {
    await expect(soon).toBeVisible({ timeout: 25_000 }); // nobody reloaded
    for (const path of ["/", "/team", "/events/chess"]) { await visitor.goto(path); await expect(soon).toBeVisible(); await expect(visitor.locator("nav, iframe")).toHaveCount(0); }
    expect(new URL((await visitor.request.get("/vx-home")).url()).pathname).toBe("/"); expect((await visitor.request.get("/go/register", { maxRedirects: 0 })).headers().location).toBe("/");
    for (const [width, height] of [[1440, 900], [1920, 1080], [1024, 768], [768, 1024], [390, 844], [320, 568], [844, 390]] as const) {
      await visitor.setViewportSize({ width, height }); await visitor.goto("/");
      expect(await visitor.locator(".cs-board").evaluate((e) => { const r = e.getBoundingClientRect(), s = e.parentElement!; return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && s.scrollWidth <= s.clientWidth; }), `${width}`).toBe(true);
      if (process.env.SHOTS) { await visitor.waitForTimeout(4500); await visitor.screenshot({ path: `${process.env.SHOTS}/mt-${width}.png` }); }
    }
    if (process.env.SHOTS) await admin.screenshot({ path: `${process.env.SHOTS}/mt-admin.png` });
    await admin.goto("/preview/maya"); await expect(admin.locator(".preview-flag")).toBeVisible(); // staff still see the website
  } finally { await admin.goto("/vitapadmins"); await card.getByRole("button", { name: "Open the website" }).first().click(); await admin.getByRole("dialog").getByRole("button", { name: "Open the website" }).click(); await expect(card).toContainText("open to visitors", { timeout: 20_000 }); }
  await expect(soon).toBeHidden({ timeout: 25_000 }); expect(problems).toEqual([]);
});
