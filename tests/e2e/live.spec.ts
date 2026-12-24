// These tests change the shared test site, so they run one after another.
import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { quietIntro, state, THEMES, watch } from "./helpers";
test.describe.configure({ mode: "serial" });
const theme = (p: Page) => p.locator("[data-theme]");
const toast = (p: Page, t: string | RegExp) => expect(p.locator(".toasts")).toContainText(t, { timeout: 20_000 });
async function activate(p: Page, name: string) { await p.goto("/admin/themes"); const card = p.locator(".themes > li").filter({ hasText: name }); await card.getByRole("button", { name: "Activate", exact: true }).click(); await card.getByRole("dialog").getByRole("button", { name: `Activate ${name}` }).click(); await toast(p, "Every visitor now gets this theme"); }

test("switching the theme reaches open tabs, new visitors and survives reloads", async ({ browser }) => {
  test.setTimeout(120_000);
  const admin = await (await browser.newContext({ storageState: state("super") })).newPage(), a = await (await browser.newContext()).newPage(), b = await (await browser.newContext({ viewport: { width: 390, height: 800 } })).newPage(), problems = watch(a);
  for (const p of [a, b]) { await quietIntro(p); await p.goto("/"); await expect(theme(p)).toHaveAttribute("data-theme", "rangverse"); }
  await activate(admin, "Maya");
  for (const p of [a, b]) await expect(theme(p)).toHaveAttribute("data-theme", "maya", { timeout: 25_000 }); // nobody reloaded
  const fresh = await (await browser.newContext()).request.get("/"); expect(await fresh.text()).toContain('data-theme="maya"'); // already right in the HTML, so no flash
  await a.reload(); await expect(theme(a)).toHaveAttribute("data-theme", "maya");
  await admin.getByRole("button", { name: "Go back to Rangverse" }).first().click(); await admin.getByRole("dialog").getByRole("button", { name: "Go back to Rangverse" }).click(); await toast(admin, "The previous theme is back");
  await expect(theme(a)).toHaveAttribute("data-theme", "rangverse", { timeout: 25_000 });
  await expect(a.locator("canvas")).toHaveCount(3); expect(problems).toEqual([]);
});
test("Maya's home page: its sponsor cards stand side by side, and its light and dark switch reaches the page around its frame", async ({ browser }) => {
  test.setTimeout(120_000);
  const admin = await (await browser.newContext({ storageState: state("super") })).newPage(), p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" })).newPage(); await quietIntro(p);
  await activate(admin, "Maya"); await p.goto("/"); const home = p.frameLocator("iframe.vx-frame"), sw = home.locator(".nav .theme"), cards = home.locator(".vx-belt-run ul:first-child li");
  await expect(cards.first()).toBeAttached({ timeout: 25_000 }); const edges = await cards.evaluateAll((all) => all.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right]; })); edges.slice(1).forEach(([left], i) => expect(left!).toBeGreaterThanOrEqual(edges[i]![1]!));
  await expect(sw).toHaveAttribute("aria-checked", "false"); await sw.click(); await expect(sw).toHaveAttribute("aria-checked", "true"); await expect(home.locator("html")).toHaveClass(/light/); await expect(p.locator("html")).toHaveAttribute("data-mode", "light");
  // a frame whose colour scheme differs from its page gets a solid sheet behind it, which would hide the sky
  expect([await p.locator("iframe.vx-frame").evaluate((e) => getComputedStyle(e).colorScheme), await home.locator("html").evaluate((e) => getComputedStyle(e).colorScheme)]).toEqual(["light", "light"]);
  await p.goto("/no-such-page"); await expect(p.locator("h1")).toBeVisible(); await expect(p.locator("html")).toHaveAttribute("data-mode", "light");
  await activate(admin, "Rangverse"); await expect(theme(p)).toHaveAttribute("data-theme", "rangverse", { timeout: 25_000 });
});
test("only the active theme's code is downloaded", async ({ browser }) => {
  const ctx = await browser.newContext(), p = await ctx.newPage(); await quietIntro(p); const sizes: string[] = []; p.on("response", async (r) => { if (r.url().endsWith(".js")) sizes.push(await r.text().catch(() => "")); });
  await p.goto("/"); await expect(p.locator("canvas")).toHaveCount(3); await p.waitForTimeout(800); const js = sizes.join(""); expect(js).not.toContain("latheGeometry"); expect(js).not.toContain("nr-lamp"); await ctx.close();
});
test("previews and drafts stay private until published", async ({ browser }) => {
  const admin = await (await browser.newContext({ storageState: state("super") })).newPage(), visitor = await (await browser.newContext()).newPage(); await quietIntro(visitor);
  for (const t of THEMES) { await admin.goto(`/preview/${t}`); await expect(theme(admin)).toHaveAttribute("data-theme", t); }
  await visitor.goto("/about"); await expect(theme(visitor)).toHaveAttribute("data-theme", "rangverse");
  const primary = () => theme(visitor).evaluate((e) => getComputedStyle(e).getPropertyValue("--primary"));
  await admin.goto("/admin/themes/rangverse"); await admin.getByLabel("Primary").fill("#00aa55"); await admin.getByRole("button", { name: "Save draft" }).click(); await toast(admin, "Saved the draft");
  await visitor.reload(); expect(await primary()).toBe("#FF006E");
  await admin.goto("/preview/rangverse"); expect(await theme(admin).evaluate((e) => getComputedStyle(e).getPropertyValue("--primary"))).toBe("#00AA55");
  await admin.goto("/admin/themes/rangverse"); await admin.getByRole("button", { name: "Publish settings" }).click(); await toast(admin, "Published these settings"); await visitor.reload(); expect(await primary()).toBe("#00AA55");
  await admin.goto("/admin/themes"); await admin.getByRole("button", { name: "Undo this change" }).first().click(); await admin.locator("dialog[open]").getByRole("button", { name: "Restore" }).click(); await toast(admin, "Restored those settings"); await visitor.reload(); expect(await primary()).toBe("#FF006E");
});
test("unreadable colours cannot be published", async ({ browser }) => { const p = await (await browser.newContext({ storageState: state("super") })).newPage(); await p.goto("/admin/themes/maya"); await p.getByLabel("Text", { exact: true }).first().fill("#0a0b20"); await expect(p.getByRole("button", { name: "Publish settings" })).toBeDisabled(); });

test("an admin adds the 2027 dates, a secret artist and an event", async ({ browser }) => {
  test.setTimeout(120_000);
  const p = await (await browser.newContext({ storageState: state("super") })).newPage(), v = await (await browser.newContext()).newPage(); await quietIntro(v);
  await v.goto("/"); await expect(v.locator("body")).toContainText("Dates to be announced");
  // artist, first as a draft
  await p.goto("/admin/artists/new"); await p.getByLabel("Name (required)").fill("Test Headliner"); await expect(p.getByLabel(/^Web address/)).toHaveValue("test-headliner"); await expect(p.getByLabel(/^Edition/).locator("option:checked")).toHaveText("VITopia 2027"); await p.getByLabel("Festival day").fill("1"); await p.getByRole("button", { name: "Add artist" }).click(); await toast(p, "Added the artist"); await expect(p).toHaveURL(/artists\/[0-9a-f-]{36}$/);
  await v.goto("/artists"); await expect(v.locator("body")).not.toContainText("Test Headliner");
  // published but secret
  await p.getByLabel("Visibility").selectOption("published"); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Saved");
  const html = async () => (await v.request.get("/artists")).text(); expect(await html()).toContain("Artist to be revealed"); expect(await html()).not.toMatch(/test.headliner/i);
  // revealed
  await p.reload(); await p.getByLabel("Show the name now").check(); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Saved"); expect(await html()).toContain("Test Headliner");
  // event with a validation error first
  await p.goto("/admin/events/new"); await p.getByRole("button", { name: "Add event" }).click(); await expect(p.getByText("Title is needed")).toBeVisible();
  await p.getByLabel("Title (required)").fill("Test Relay"); await p.getByLabel(/^Category/).selectOption({ label: "Track and field" }); await p.getByLabel("Visibility").selectOption("published"); await p.getByRole("button", { name: "Add event" }).click(); await toast(p, "Added the event");
  await v.goto("/events"); await expect(v.getByRole("link", { name: "Test Relay" })).toBeVisible();
  // planned dates: worded as tentative in every theme, with no countdown or search listing
  await p.goto("/admin/editions"); await p.getByRole("link", { name: "VITopia 2027" }).click(); await p.getByLabel("First day").fill("2027-03-04T09:00"); await p.getByLabel("Last day").fill("2027-03-06T22:00"); await p.getByLabel("Show the dates as tentative").check(); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Saved");
  await v.goto("/"); await expect(v.locator("body")).toContainText(/tentatively 4 to 6 March 2027/i); await expect(v.locator(".countdown")).toHaveCount(0); expect(await v.content()).not.toContain('"startDate"');
  await v.goto("/editions/2027"); await expect(v.locator("body")).toContainText("Tentative dates: 4 to 6 March 2027");
  for (const t of THEMES) { await p.goto(`/preview/${t}`); await expect(p.locator("#main")).toContainText(/tentatively (planned for )?4 to 6 March 2027/i); await expect(p.locator("#main .countdown")).toHaveCount(0); }
  await p.goto("/admin"); await expect(p.locator(".checklist li").filter({ hasText: "Confirm the dates" })).toHaveAttribute("data-done", "false");
  // confirmed dates win
  await p.goto("/admin/editions"); await p.getByRole("link", { name: "VITopia 2027" }).click(); await p.getByLabel("First day").fill("2027-03-04T09:00"); await p.getByLabel("Last day").fill("2027-03-06T22:00"); await p.getByLabel("The dates are confirmed").check(); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Saved");
  await v.goto("/"); await expect(v.locator("body")).toContainText("4 to 6 March 2027"); await expect(v.locator(".countdown").first()).toBeVisible();
  await p.goto("/preview/maya"); await expect(p.locator(".my-when .countdown i")).toHaveCount(4); await expect(p.locator(".my-when .countdown b").first()).toHaveText(/^\d+$/); // four drums, counting
  await p.goto("/admin"); await expect(p.locator(".checklist li").filter({ hasText: "Confirm the dates" })).toHaveAttribute("data-done", "true");
});
test("registration opens, counts the click and only ever leads to the portal", async ({ browser }) => {
  const p = await (await browser.newContext({ storageState: state("events") })).newPage(), v = await browser.newContext(), go = (u: string) => v.request.get(u, { maxRedirects: 0 });
  expect((await go("/go/register/test-relay")).headers().location).toContain("/events/test-relay");
  await p.goto("/admin/registration"); await p.getByLabel("Status").selectOption("open"); await p.getByLabel("Events Portal link").fill("https://example.com/"); await p.getByRole("button", { name: "Save changes" }).click(); await expect(p.getByText("Registration links must be on https://events.vitap.ac.in")).toBeVisible();
  await p.getByLabel("Events Portal link").fill("https://events.vitap.ac.in/"); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Registration updated");
  expect((await go("/go/register")).headers().location).toBe("https://events.vitap.ac.in/"); expect((await go("/go/register/test-relay")).headers().location).toContain("/events/test-relay"); // the event itself is not open yet
  await p.goto("/admin/registration"); await p.getByRole("link", { name: "Test Relay" }).click(); await p.waitForURL(/registration\/[0-9a-f-]{36}$/); await p.getByLabel("Status").selectOption("open"); await p.getByLabel("Events Portal link").fill("https://events.vitap.ac.in/relay"); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Registration updated");
  expect((await go("/go/register/test-relay")).headers().location).toBe("https://events.vitap.ac.in/relay"); await p.goto("/admin/registration"); await expect(p.getByRole("row", { name: /Test Relay/ })).toContainText("1");
  await p.goto("/admin/registration"); await p.getByRole("link", { name: "Test Relay" }).click(); await p.waitForURL(/registration\/[0-9a-f-]{36}$/); await p.getByLabel("Status").selectOption("sold_out"); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Registration updated"); const page = await v.newPage(); await page.goto("/events/test-relay"); await expect(page.getByText("Sold out").first()).toBeVisible(); expect((await go("/go/register/test-relay")).headers().location).toContain("/events/test-relay");
});
test("a deleted record can be brought back", async ({ browser }) => { const p = await (await browser.newContext({ storageState: state("events") })).newPage(); await p.goto("/admin/events"); await p.getByRole("link", { name: "Test Relay" }).click(); await p.getByRole("button", { name: "Delete" }).first().click(); await p.locator("dialog[open]").getByRole("button", { name: "Delete" }).click(); await expect(p).toHaveURL(/admin\/events$/); await expect(p.getByRole("link", { name: "Test Relay" })).toHaveCount(0); await p.goto("/admin/publishing"); await p.locator(".lines li").filter({ hasText: "Deleted Test Relay" }).getByRole("button", { name: "Bring back" }).click(); await p.locator("dialog[open]").getByRole("button", { name: "Restore" }).click(); await toast(p, "Restored that version"); await p.goto("/events/test-relay"); await expect(p.getByRole("heading", { level: 1 })).toHaveText("Test Relay"); });
test("pictures are checked, converted and served", async ({ browser }) => {
  const p = await (await browser.newContext({ storageState: state("super") })).newPage(); await p.goto("/admin/media"); const up = p.locator(".uploader");
  await up.getByLabel("Description").fill("Test picture"); await up.getByRole("checkbox").check(); await up.locator("input[type=file]").setInputFiles({ name: "x.png", mimeType: "image/png", buffer: Buffer.from("<script>alert(1)</script>") }); await up.getByRole("button", { name: "Upload picture" }).click(); await toast(p, "not a picture we can read");
  await up.locator("input[type=file]").setInputFiles("public/brand/vitopia-logo.png"); await up.getByRole("button", { name: "Upload picture" }).click(); await toast(p, "Uploaded"); await expect(p.locator(".mediagrid li")).toHaveCount(1); const path = (await p.locator(".path").textContent())!; const r = await p.request.get(path); expect(r.headers()["content-type"]).toBe("image/webp");
  await p.getByRole("button", { name: "Delete" }).click(); await p.getByRole("button", { name: "Delete picture" }).click(); await toast(p, "Deleted the picture"); expect((await p.request.get(path)).status()).toBe(404);
});
test("a picture over the host's request limit is shrunk before it is sent", async ({ browser }) => {
  const width = 1600, height = 1200, buffer = await sharp(randomBytes(width * height * 3), { raw: { width, height, channels: 3 } }).png().toBuffer();
  expect(buffer.length).toBeGreaterThan(4_500_000); expect(buffer.length).toBeLessThan(8 * 1024 * 1024);
  const p = await (await browser.newContext({ storageState: state("super") })).newPage();
  // Playwright does not report upload sizes, so measure the picture as the page hands it to fetch.
  await p.addInitScript(() => { const real = window.fetch; window.fetch = (input, init) => { if (init?.body instanceof FormData) for (const v of init.body.values()) if (v instanceof File) document.documentElement.dataset.sent = String(v.size); return real(input, init); }; });
  await p.goto("/admin/media"); const up = p.locator(".uploader");
  await up.getByLabel("Description").fill("Large test picture"); await up.getByRole("checkbox").check(); await up.locator("input[type=file]").setInputFiles({ name: "large.png", mimeType: "image/png", buffer }); await up.getByRole("button", { name: "Upload picture" }).click(); await toast(p, "Uploaded");
  const sent = Number(await p.locator("html").getAttribute("data-sent"));
  expect(sent).toBeGreaterThan(100_000); expect(sent).toBeLessThan(4_500_000);
  await p.getByRole("button", { name: "Delete" }).click(); await p.getByRole("button", { name: "Delete picture" }).click(); await toast(p, "Deleted the picture");
});
test("roles are enforced by the server, not just the menu", async ({ browser }) => {
  test.setTimeout(120_000);
  const sup = await (await browser.newContext({ storageState: state("super") })).newPage(), ev = await browser.newContext({ storageState: state("events") }), evp = await ev.newPage(), anon = await browser.newContext();
  await evp.goto("/admin"); await expect(evp.getByRole("link", { name: "Theme Manager" })).toHaveCount(0); for (const s of ["themes", "users", "settings", "activity", "faqs"]) { await evp.goto(`/admin/${s}`); await expect(evp.getByRole("heading", { level: 1 })).toHaveText("Not part of your role"); }
  // capture the Super Admin's real request, then replay it as other people
  const sent = sup.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"], { timeout: 45_000 }); await activate(sup, "Navarasa"); const r = await sent, req = { headers: { "next-action": r.headers()["next-action"]!, "content-type": r.headers()["content-type"]!, origin: "http://localhost:3100" }, data: r.postData()!.replace("navarasa", "maya") }; expect(req.data).toContain("maya");
  for (const c of [ev, anon]) { const x = await c.request.post("/admin/themes", req); expect(await x.text()).toContain("does not allow"); } expect(await (await anon.request.get("/api/theme-state")).json()).toMatchObject({ theme: "navarasa" }); await activate(sup, "Rangverse");
});
test("the last Super Admin cannot lock everyone out, and activity is recorded", async ({ browser }) => { const p = await (await browser.newContext({ storageState: state("super") })).newPage(); await p.goto("/admin/users"); const me = p.getByRole("row", { name: /\(you\)/ }); await me.getByRole("combobox").selectOption(""); await me.getByRole("button", { name: "Save" }).click(); await p.locator("dialog[open]").getByRole("button", { name: "Change access" }).click(); await toast(p, "at least one active Super Admin"); await p.goto("/admin/activity"); await expect(p.locator(".lines")).toContainText("switched the theme to Rangverse"); });
test("invited people get exactly the role they were given", async ({ browser }) => {
  const p = await (await browser.newContext({ storageState: state("super") })).newPage(); await p.goto("/admin/users"); await p.getByLabel("Name", { exact: true }).fill("New Person"); await p.getByLabel("Email", { exact: true }).fill("new@vitopia.test"); await p.locator("form select[name=role]").selectOption("content_admin"); await p.getByRole("button", { name: "Create account" }).click(); const pw = (await p.locator(".inline code").textContent())!;
  const n = await (await browser.newContext()).newPage(); await n.goto("/admin/login"); await n.getByLabel("Email").fill("new@vitopia.test"); await n.getByLabel("Password").fill("wrong-password"); await n.getByRole("button", { name: "Sign in" }).click(); await expect(n.getByRole("alert").filter({ hasText: "do not match" })).toBeVisible(); await n.getByLabel("Email").fill("new@vitopia.test"); await n.getByLabel("Password").fill(pw); await n.getByRole("button", { name: "Sign in" }).click(); await expect(n.getByRole("heading", { level: 1 })).toHaveText("Hello, New"); await expect(n.getByRole("link", { name: "FAQs" })).toBeVisible(); await expect(n.getByRole("link", { name: "Users" })).toHaveCount(0); await n.getByRole("button", { name: "Sign out" }).click(); await n.goto("/admin"); await expect(n).toHaveURL(/login/);
});
test("an admin releases merchandise and every theme shows it", async ({ browser }) => {
  const p = await (await browser.newContext({ storageState: state("super") })).newPage(), v = await (await browser.newContext()).newPage(); await quietIntro(v);
  await v.goto("/merchandise"); await expect(v.locator("#main")).toContainText("coming soon");
  await p.goto("/admin/merchandise/new"); await p.getByLabel("Name (required)").fill("Test Tee"); await p.getByLabel("Price").fill("₹1"); await p.getByLabel("Availability").selectOption("available"); await p.getByLabel("Where to order").fill("https://example.com/tee"); await p.getByRole("button", { name: "Add item" }).click(); await toast(p, "Added the item");
  await v.reload(); await expect(v.locator("#main")).not.toContainText("Test Tee");
  await p.getByLabel("Visibility").selectOption("published"); await p.getByRole("button", { name: "Save changes" }).click(); await toast(p, "Saved");
  await v.reload(); await expect(v.getByRole("link", { name: /^Order/ })).toHaveAttribute("href", "https://example.com/tee");
  for (const t of THEMES) for (const path of ["", "/merchandise"]) { await p.goto(`/preview/${t}${path}`); await expect(p.locator("#main")).toContainText("Test Tee"); }
});
test("a radio coordinator's update reaches the website, and they can do nothing else", async ({ browser }) => {
  test.setTimeout(90_000);
  const p = await (await browser.newContext({ storageState: state("super") })).newPage(); await p.goto("/admin/users"); await p.getByLabel("Name", { exact: true }).fill("Radio Person"); await p.getByLabel("Email", { exact: true }).fill("radio@vitopia.test"); await p.locator("form select[name=role]").selectOption("radio_coordinator"); await p.getByRole("button", { name: "Create account" }).click(); const pw = (await p.locator(".inline code").textContent())!;
  const c = await browser.newContext({ viewport: { width: 390, height: 844 } }), r = await c.newPage(); await r.goto("/admin/login"); await r.getByLabel("Email").fill("radio@vitopia.test"); await r.getByLabel("Password").fill(pw); await r.getByRole("button", { name: "Sign in" }).click();
  await expect(r).toHaveURL(/\/admin\/radio$/); await expect(r.locator("#adm-nav a")).toHaveCount(1);
  for (const s of ["announcements", "users", "media", "publishing", "homepage", "events", "sports-registration"]) { await r.goto(`/admin/${s}`); await expect(r.getByRole("heading", { level: 1 })).toHaveText("Not part of your role"); }
  await r.goto("/preview/maya"); await expect(r).toHaveURL(/login|no-access|admin/);
  const feed = async () => (await (await browser.newContext()).request.get(`/radio/updates.json?t=${Date.now()}`)).json() as Promise<{ title: string; text: string; time: string }[]>;
  await r.goto("/admin/radio"); await r.locator("form.record").getByRole("button", { name: "Publish", exact: true }).click(); await expect(r.locator("small.err")).toHaveCount(2);
  await r.getByLabel("Title").fill("Gates <b>open</b>"); await r.getByLabel("Message").fill("The gates are open."); await r.getByRole("button", { name: "Save as draft" }).click(); await toast(r, "Saved as a draft"); expect((await feed()).some((n) => n.title.startsWith("Gates"))).toBe(false);
  await r.getByLabel("Title").fill("Stage is live"); await r.getByLabel("Message").fill("The main stage has started."); await r.locator("form.record").getByRole("button", { name: "Publish", exact: true }).click(); await toast(r, "Published"); expect((await feed())[0]).toMatchObject({ title: "Stage is live", text: "The main stage has started." });
  await r.getByRole("link", { name: "Stage is live" }).click(); await r.waitForURL(/radio\/[0-9a-f-]{36}$/); await r.getByLabel("Visibility").selectOption("archived"); await r.getByRole("button", { name: "Save changes" }).click(); await expect(r.getByText("Unsaved changes")).toHaveCount(0); await expect.poll(async () => (await feed()).some((n) => n.title === "Stage is live")).toBe(false);
  await p.goto("/admin/activity"); await expect(p.locator(".lines")).toContainText("radio@vitopia.test added Stage is live in radio updates");
});
test("Google sign-in never opens the dashboard by itself", async ({ browser }) => {
  const p = await (await browser.newContext()).newPage(); await p.goto("/admin/login"); await p.getByRole("link", { name: "Sign in with Google" }).click(); await expect(p.getByRole("alert").filter({ hasText: "only on the live website" })).toBeVisible();
  for (const u of ["/auth/google/done", "/auth/google/done?code=made-up", "/auth/google/done?error_code=signup_disabled"]) { await p.goto(u); await expect(p).toHaveURL(/admin\/login\?error=/); await p.goto("/admin/users"); await expect(p).toHaveURL(/admin\/login/); }
});
