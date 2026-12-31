// The website attacked from outside, on this computer, with made-up accounts only.
import sharp from "sharp";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { approveAll, bossPage, enterCode, nextCode, PASSWORD, state } from "./helpers";
test.describe.configure({ mode: "serial" });
const O = "http://localhost:3100", V = "/merchvoting";
const headersOf = async (r: APIRequestContext, p: string) => (await r.get(p, { maxRedirects: 0 })).headers();
/** Every script the server put in the page must carry this answer's code, or be data. */
const loose = (html: string, nonce: string) => [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]!).filter((a) => !a.includes(`nonce="${nonce}"`) && !/type="application\/(ld\+)?json"/.test(a));

test("every page has its security headers and a script code of its own", async ({ request }) => {
  for (const path of ["/", "/vx-home", "/vx-campus", "/schedule", "/pro-shows", "/campus-map", "/no-such-page", "/vitapadmins/login", "/sportsportal", V]) {
    const r = await request.get(path), h = r.headers(), rule = h["content-security-policy"]!, nonce = /'nonce-([^']+)'/.exec(rule)?.[1];
    expect(nonce, path).toBeTruthy(); const scripts = /script-src ([^;]+)/.exec(rule)![1]!; expect(scripts, path).not.toMatch(/unsafe|\*|data:|http:/); expect(rule, path).toContain("object-src 'none'"); expect(loose(await r.text(), nonce!), path).toEqual([]);
    expect(h, path).toMatchObject({ "x-content-type-options": "nosniff", "cross-origin-opener-policy": "same-origin", "cross-origin-resource-policy": "same-origin", "x-permitted-cross-domain-policies": "none" }); expect(h["strict-transport-security"], path).toMatch(/max-age=31536000/); expect(h["permissions-policy"], path).toContain("microphone=()"); expect(h["x-powered-by"], path).toBeUndefined(); expect(h["cache-control"], path).toMatch(/no-store/);
    expect((await headersOf(request, path))["content-security-policy"], path).not.toContain(nonce!);
  }
  for (const p of ["/vitapadmins/login", "/sportsportal"]) expect((await headersOf(request, p))["content-security-policy"], p).not.toContain("youtube");
  // a visitor cannot choose the code, the preview or the page
  const forged = await request.get("/", { headers: { "x-nonce": "mine", "content-security-policy": "script-src 'nonce-mine'", "x-vitopia-preview": "navarasa" } }); expect(await forged.text()).not.toMatch(/nonce="mine"|Preview of/);
});
test("a script slipped into a page does not run", async ({ page }) => {
  const said: string[] = []; page.on("console", (m) => said.push(m.text())); await page.goto("/about");
  await page.evaluate(() => { const s = document.createElement("script"); s.textContent = "window.pwned = 1"; document.body.append(s); const i = document.createElement("img"); i.setAttribute("onerror", "window.pwned = 2"); i.src = "/none.png"; document.body.append(i); const x = document.createElement("script"); x.src = "https://evil.example/x.js"; document.body.append(x); });
  await page.waitForTimeout(800); expect(await page.evaluate(() => (window as unknown as { pwned?: number }).pwned)).toBeUndefined(); expect(said.join()).toContain("Content Security Policy");
});
test("a style sheet slipped into a page does nothing, and the pages' own ones all work", async ({ page }) => {
  const broken: string[] = []; await page.addInitScript(() => addEventListener("securitypolicyviolation", (e) => console.log(`BLOCKED ${e.effectiveDirective} ${e.blockedURI} ${e.sourceFile}`)));
  page.on("console", (m) => { if (m.text().startsWith("BLOCKED")) broken.push(`${new URL(page.url()).pathname} ${m.text()}`); });
  for (const p of ["/", "/sports", "/campus-map", "/gallery", "/team", "/schedule", "/vitapadmins/login", "/sportsportal", V]) { await page.goto(p); await page.waitForTimeout(2500); } expect(broken).toEqual([]);
  await page.goto("/about"); await page.evaluate(() => { const s = document.createElement("style"); s.textContent = "h1{color:rgb(1,2,3)!important}"; document.head.append(s); }); await expect(page.locator("h1").first()).not.toHaveCSS("color", "rgb(1, 2, 3)"); expect(broken.join()).toContain("style-src-elem");
});
test("the small previews of the themes stand still", async ({ browser }) => {
  const p = await bossPage(browser), said: string[] = []; p.on("console", (m) => { if (/Content Security/.test(m.text())) said.push(m.text()); }); await p.goto("/vitapadmins/themes"); const f = p.frameLocator('iframe[name="theme-thumb"]').first(); await expect(f.locator("#main")).toBeAttached({ timeout: 30_000 });
  await expect.poll(() => f.locator("html").evaluate((h) => h.ownerDocument.adoptedStyleSheets.length), { timeout: 30_000 }).toBeGreaterThan(0); expect(await f.locator("body").evaluate((b) => { const i = document.createElement("i"); i.style.animation = "spin 1s infinite"; b.append(i); const a = getComputedStyle(i).animationName; i.remove(); return a; })).toBe("none"); expect(said).toEqual([]);
});
test("a private address and a made-up one get the same answer, which names no folder", async ({ request }) => {
  const look = async (p: string) => { const r = await request.get(p, { maxRedirects: 0 }), h = r.headers(), nonce = /'nonce-([^']+)'/.exec(h["content-security-policy"] ?? "")?.[1] ?? "no-code"; for (const k of ["date", "content-security-policy", "etag"]) delete h[k]; h.link = (h.link ?? "").replaceAll(nonce, "N");
    const text = (await r.text()).replaceAll(nonce, "N").replaceAll(JSON.stringify(p.slice(1).split("/")).slice(1, -1).replaceAll('"', '\\"'), "PATH").replaceAll(p, "PATH").replace(/pass\\?":\\?"[\w.-]+/g, "pass"); return { status: r.status(), h, text, size: text.replace(/PATH/g, "").length }; };
  const made = await look("/zzz-random"); expect(made.status).toBe(404); expect(made.text).toContain("This page left early");
  for (const p of ["/admin", "/admin/login", "/admin/users", "/portal", "/shirt-vote", "/shirt-vote/cast", "/api/none", "/zzz/random", "/wp-login.php", "/.env"]) { const a = await look(p); expect(a.status, p).toBe(404); expect(a.h, p).toEqual(made.h); expect(a.text, p).toContain("This page left early"); expect(Math.abs(a.size - made.size), p).toBeLessThan(60); }
  for (const p of ["/brand/none.png", "/art/none.png", "/icon-none", "/vote/none.webp", "/vx/none.js"]) { const a = await look(p); expect(a.status, p).toBe(404); expect(a.text, p).toBe("Not found"); } // nothing in it, so nothing kept from another visitor
  // the framework's own notes in the page must not list the private folders
  for (const p of ["/zzz-random", "/admin", "/brand/none.png", "/media/none.webp", "/events/none", "/"]) { const { text } = await look(p); for (const name of ["\"admin\"", "\"portal\"", "\"shirt-vote\"", "\"sportsportal\"", "vitapadmins"].filter((n) => n !== `"${p.slice(1)}"`)) { expect(text, `${p} ${name}`).not.toContain(name); expect(text, `${p} ${name}`).not.toContain(name.replaceAll('"', '\\"')); } }
});
test("a link that no longer works says nothing about who sends such links", async ({ request }) => { for (const q of ["", "?token_hash=x&type=invite", "?code=x"]) { const r = await request.get(`/auth/confirm${q}`), t = await r.text(); expect(r.status()).toBe(410); expect(t).toContain("does not work any more"); expect(t).not.toMatch(/admin|expired|already used|invitation/i); } });
test("the dashboard can be kept as an app on a phone, and the public site does not name its address", async ({ page, request }) => {
  await page.goto("/vitapadmins/login"); const at = await page.locator("link[rel=manifest]").getAttribute("href"); expect(at).toBe("/vitapadmins/app.webmanifest");
  const r = await request.get(at!), app = await r.json(); expect(r.headers()["content-type"]).toContain("application/manifest+json"); expect(app).toMatchObject({ id: "/vitapadmins", start_url: "/vitapadmins/live", scope: "/vitapadmins", display: "standalone" });
  for (const i of app.icons as { src: string; sizes: string }[]) { const pic = await request.get(i.src); expect(pic.status(), i.src).toBe(200); expect(`${(await pic.body()).readUInt32BE(16)}x${(await pic.body()).readUInt32BE(20)}`).toBe(i.sizes); }
  expect((await request.get("/admin/app.webmanifest")).status()).toBe(404); expect(await (await request.get("/")).text()).not.toContain("vitapadmins");
});
test("requests that are too big are refused before anything reads them", async ({ request }) => {
  const big = "x".repeat(70_000); for (const p of ["/", `${V}/cast`, `${V}/google/back`, "/sportsportal/me", "/api/view"]) expect((await request.post(p, { data: big, headers: { Origin: O } })).status(), p).toBe(413);
  expect((await request.post("/api/view", { data: { path: "/", theme: "maya", more: "y".repeat(1100) } })).status()).toBe(413); expect((await request.post("/api/view", { data: { path: "/", theme: "maya", pass: "x" }, headers: { Origin: O } })).status()).toBe(204); expect((await request.post("/api/view", { data: { path: "/", theme: "maya", pass: "x" } })).status()).toBe(403);
});
test("a password alone does not open the dashboard, and a page left open cannot act", async ({ browser }) => {
  test.setTimeout(150_000); // codes change every half minute
  const c = await browser.newContext(), p = await c.newPage(); await p.goto("/vitapadmins/login"); await p.getByLabel("Email").fill("content@vitopia.test"); await p.getByLabel("Password").fill(PASSWORD()); await p.getByRole("button", { name: "Sign in" }).click();
  await expect(p.getByRole("heading", { level: 1 })).toHaveText("Enter your code");
  for (const path of ["", "/faqs", "/media", "/users", "/activity", "/password"]) { await p.goto(`/vitapadmins${path}`); await expect(p, path).toHaveURL(/\/verify$/); } expect((await c.request.get("/preview/navarasa", { maxRedirects: 0 })).headers().location ?? "").toBe("/"); await p.goto("/sportsportal/staff"); await expect(p).toHaveURL(/staff\/(verify|login)/);
  // a real request of a signed-in content admin, sent again with only the password behind it
  const full = await (await browser.newContext({ storageState: state("content") })).newPage(); await full.goto("/vitapadmins/faqs"); const sent = full.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]); await full.locator("td.act").getByRole("button", { name: "Unpublish" }).first().click(); const r = await sent; await expect(full.locator(".toasts")).toContainText(/Super Admin/);
  const again = await c.request.post("/vitapadmins/faqs", { headers: { "next-action": r.headers()["next-action"]!, "content-type": r.headers()["content-type"]!, origin: O }, data: r.postData()! }); expect(await again.text()).toContain("does not allow");
  const evil = await c.request.post("/vitapadmins/faqs", { headers: { "next-action": r.headers()["next-action"]!, "content-type": r.headers()["content-type"]!, origin: "https://evil.example" }, data: r.postData()! }); expect(evil.status()).toBeGreaterThanOrEqual(400); // another site cannot send it either
  // wrong codes, a used code, then the right one
  await p.goto("/vitapadmins/verify"); await p.getByLabel("Code from the app").fill("000000"); await p.getByRole("button", { name: "Continue" }).click(); await expect(p.getByRole("alert").filter({ hasText: "not right" })).toBeVisible();
  const code = await nextCode("content"); await p.getByLabel("Code from the app").fill(code); await p.getByRole("button", { name: "Continue" }).click(); await expect(p.getByRole("heading", { level: 1 })).toContainText("Hello");
  const two = await browser.newContext(), q = await two.newPage(); await q.goto("/vitapadmins/login"); await q.getByLabel("Email").fill("content@vitopia.test"); await q.getByLabel("Password").fill(PASSWORD()); await q.getByRole("button", { name: "Sign in" }).click(); await q.getByLabel("Code from the app").fill(code); await q.getByRole("button", { name: "Continue" }).click(); await expect(q.getByRole("alert").filter({ hasText: "not right" })).toBeVisible(); await enterCode(q, "content"); await expect(q.getByRole("heading", { level: 1 })).toContainText("Hello");
  // the cookie of the second step belongs to one person and ends with signing out
  const step = (await two.cookies()).find((x) => x.name.endsWith("vitopia-step"))!; expect(step).toMatchObject({ httpOnly: true, sameSite: "Lax" }); await c.addCookies([step]); await q.getByRole("button", { name: "Sign out" }).first().click(); await expect(q).toHaveURL(/login/); await p.goto("/vitapadmins/faqs"); await expect(p).toHaveURL(/verify/);
});
test("guessing a password stops after eight tries, even with the right one next", async ({ browser }) => {
  const p = await (await browser.newContext()).newPage(); await p.goto("/vitapadmins/login"); const go = async (pw: string) => { await p.getByLabel("Email").fill("norole@vitopia.test"); await p.getByLabel("Password").fill(pw); const done = p.waitForResponse((r) => r.request().method() === "POST"); await p.getByRole("button", { name: "Sign in" }).click(); await (await done).finished(); await expect(p.getByRole("button", { name: "Sign in", exact: true })).toBeEnabled(); };
  for (let i = 0; i < 8; i++) { await go("wrong"); await expect(p.getByRole("alert").filter({ hasText: "do not match" })).toBeVisible(); } await go(PASSWORD()); await expect(p.getByRole("alert").filter({ hasText: "Too many attempts" })).toBeVisible();
});
test("a password change wants the present one and signs every other browser out", async ({ browser }) => {
  const enter = async (pw: string) => { const p = await (await browser.newContext()).newPage(); await p.goto("/vitapadmins/login"); await p.getByLabel("Email").fill("viewer@vitopia.test"); await p.getByLabel("Password").fill(pw); await p.getByRole("button", { name: "Sign in" }).click(); await enterCode(p, "viewer"); await expect(p.getByRole("heading", { level: 1 })).toContainText("Live tracker"); return p; };
  test.setTimeout(240_000); // three sign-ins, each with a code of its own
  const a = await enter(PASSWORD()), b = await enter(PASSWORD()), change = async (now: string, next: string) => { await a.goto("/vitapadmins/password"); await a.getByLabel("Present password").fill(now); await a.getByLabel("New password").fill(next); await a.getByLabel("Type it again").fill(next); await a.getByRole("button", { name: "Save password" }).click(); };
  await change("not-the-password", "blue lanterns 2027 x"); await expect(a.getByRole("alert").filter({ hasText: "present password is not right" })).toBeVisible(); await change(PASSWORD(), "blue lanterns 2027 x"); await expect(a.getByRole("status").filter({ hasText: "Password changed" })).toBeVisible();
  await a.goto("/vitapadmins/faqs"); await expect(a).toHaveURL(/vitapadmins\/live$/); await b.goto("/vitapadmins/faqs"); await expect(b).toHaveURL(/login/); await enter("blue lanterns 2027 x");
});
test("an uploaded picture stays private until something published uses it", async ({ browser, request }) => {
  const p = await bossPage(browser), c = p.context(); await p.goto("/vitapadmins/media");
  const photo = await sharp({ create: { width: 900, height: 700, channels: 3, background: "#884422" } }).jpeg().withExif({ IFD0: { Copyright: "SECRET-PLACE" } }).toBuffer();
  await p.locator("input[type=file]").setInputFiles({ name: "x.jpg", mimeType: "image/jpeg", buffer: photo }); await p.locator("[data-n=alt]").fill("Private picture"); await p.locator("[data-n=rights]").check(); await p.getByRole("button", { name: "Upload picture" }).click(); await expect(p.locator(".toasts")).toContainText("Uploaded");
  const url = (await p.locator(".card.media", { has: p.locator("input[value='Private picture']") }).locator(".path").innerText()).trim(); expect(url).toMatch(/^\/media\/[0-9a-f-]{36}\.webp$/);
  const mine = await c.request.get(url); expect(mine.status()).toBe(200); expect(mine.headers()["cache-control"]).toContain("private"); expect((await mine.body()).includes("SECRET-PLACE")).toBe(false); expect((await sharp(await mine.body()).metadata()).exif).toBeUndefined();
  for (const u of [url, `${url}?w=384`, `${url}?k=zzz.zzz`, `${url}?w=384&k=`]) { const r = await request.get(u); expect(r.status(), u).toBe(404); expect(r.headers()["cache-control"], u).toBe("no-store"); }
  expect([400, 404]).toContain((await c.request.get(`/_next/image?url=${encodeURIComponent(url)}&w=384&q=75`)).status()); // the resizer keeps public copies, so it may not have it at all: it refuses (400), or is switched off (404)
  expect((await request.get(`/media/${"0".repeat(8)}-0000-4000-8000-${"0".repeat(12)}.webp`)).status()).toBe(404); for (const bad of ["/media/..%2f..%2f.env.local", "/media/x.png", `${url}?w=9999`, "/media/%2e%2e/secret.webp"]) expect((await c.request.get(bad)).status(), bad).toBe(404);
  // published in the gallery
  await p.goto("/vitapadmins/gallery/new"); await p.getByRole("button", { name: /^Photograph\b/ }).click(); await p.locator("dialog[open]").getByRole("button", { name: "Private picture" }).click(); await p.getByLabel(/^Status|^Visibility/).selectOption("published"); await p.locator("form, .record").getByRole("button", { name: /^(Add|Create|Save)/ }).last().click(); await expect(p.locator(".toasts")).toContainText(/Added/);
  const shown = await request.get(`${url}?w=384`); expect(shown.status()).toBe(200); expect(shown.headers()["cache-control"]).toContain("public"); expect((await sharp(await shown.body()).metadata()).width).toBe(384);
  const g = await (await browser.newContext()).newPage(); await g.goto("/gallery"); await expect(g.getByRole("img", { name: "Private picture" })).toHaveAttribute("src", /^\/media\/.*w=/); expect(await g.getByRole("img", { name: "Private picture" }).evaluate(async (i: HTMLImageElement) => { i.scrollIntoView(); await i.decode(); return i.naturalWidth; })).toBeGreaterThan(0);
  await p.goto("/vitapadmins/gallery"); await p.locator("td.act").getByRole("button", { name: "Unpublish" }).first().click(); await expect(p.locator(".toasts")).toContainText("Moved back to drafts"); expect((await request.get(url)).status()).toBe(404);
});
test("a file that only pretends to be a picture is refused", async ({ browser }) => {
  const p = await bossPage(browser); await p.goto("/vitapadmins/media");
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><script>alert(1)</script></svg>'), frames = await sharp({ create: { width: 8, height: 16, channels: 3, background: "red" } }).gif().toBuffer();
  for (const [name, mimeType, buffer] of [["a.png", "image/png", svg], ["b.jpg", "image/jpeg", Buffer.from("<html><script>1</script>")], ["c.webp", "image/webp", frames]] as const) { await p.locator("input[type=file]").setInputFiles({ name, mimeType, buffer }); await p.locator("[data-n=alt]").fill("Trick file"); await p.locator("[data-n=rights]").check(); await p.getByRole("button", { name: "Upload picture" }).click(); await expect(p.locator(".uploader .err").first(), name).toContainText(/picture/); }
});
test("a Super Admin lets one person in without the authenticator app, and takes it back", async ({ browser }) => {
  test.setTimeout(200_000); const boss = await bossPage(browser), row = boss.getByRole("row", { name: /media@vitopia\.test/ }), box = row.getByLabel("Authenticator app"), save = async () => { await row.getByRole("button", { name: "Save" }).click(); await boss.locator("dialog[open]").getByRole("button", { name: "Change access" }).click(); };
  await boss.goto("/vitapadmins/users"); await expect(boss.getByRole("row", { name: /\(you\)/ }).getByLabel("Authenticator app")).toHaveCount(0); await expect(box).toBeChecked(); await box.uncheck(); await save(); await expect(row).toContainText("Signs in without an authenticator app"); await expect(box).not.toBeChecked();
  const p = await (await browser.newContext()).newPage(); await p.goto("/vitapadmins/login"); await p.getByLabel("Email").fill("media@vitopia.test"); await p.getByLabel("Password").fill(PASSWORD()); await p.getByRole("button", { name: "Sign in" }).click();
  await expect(p.getByRole("heading", { level: 1 })).toContainText("Hello"); await p.goto("/vitapadmins/media"); await expect(p).toHaveURL(/admins\/media/); await p.goto("/vitapadmins/activity"); await expect(p.locator("table")).toHaveCount(0); // the role is what it was
  await box.check(); await save(); await expect(row).not.toContainText("Signs in without"); await p.goto("/vitapadmins/media"); await expect(p).toHaveURL(/verify$/);
});
test("lost phone: a Super Admin resets the app, every session ends, and only the new setup code opens the way", async ({ browser }) => {
  test.setTimeout(200_000); const boss = await bossPage(browser), was = await browser.newContext({ storageState: state("content") }), w = await was.newPage(); await w.goto("/vitapadmins/faqs"); await expect(w).toHaveURL(/login|verify|faqs/);
  const row = boss.getByRole("row", { name: /content@vitopia\.test/ }); await boss.goto("/vitapadmins/users"); await expect(row.getByRole("button", { name: "Setup code" })).toHaveCount(0); await row.getByRole("button", { name: "Reset app" }).click(); await boss.locator("dialog[open]").getByRole("button", { name: "Reset it" }).click();
  const shown = row.getByTestId("setup-code"); await expect(shown).toBeVisible(); const code = await shown.innerText(); expect(code).toMatch(/^([0-9A-F]{4}-){3}[0-9A-F]{4}$/); await w.goto("/vitapadmins/faqs"); await expect(w).toHaveURL(/login|verify/);
  const n = await (await browser.newContext()).newPage(); await n.goto("/vitapadmins/login"); await n.getByLabel("Email").fill("content@vitopia.test"); await n.getByLabel("Password").fill(PASSWORD()); await n.getByRole("button", { name: "Sign in" }).click();
  await expect(n.getByRole("heading", { level: 1 })).toHaveText("Set up your authenticator app"); await boss.reload(); await expect(row).toContainText(/Has a setup code|No authenticator app yet/); await expect(row.getByTestId("setup-code")).toHaveCount(0); // shown once
  const sample = await n.getByTestId("sample-setup-code").innerText(); await n.getByLabel("Setup code").fill(code); await n.getByRole("button", { name: "Continue" }).click(); await expect(n.getByRole("alert").filter({ hasText: "not right" })).toBeVisible(); // the sample account's page made a newer one, which ends the first
  await n.getByLabel("Setup code").fill(sample); await n.getByRole("button", { name: "Continue" }).click(); await expect(n.getByTestId("step-key")).toBeAttached();
});
test("the picture folders can be checked, and an ordinary admin cannot ask for it", async ({ browser }) => {
  const p = await bossPage(browser); await p.goto("/vitapadmins/media"); await expect(p.getByRole("heading", { name: "Picture files" })).toBeVisible(); await expect(p.getByRole("button", { name: "Make them private" })).toHaveCount(0);
  await p.getByRole("button", { name: "Check the folders" }).click(); await expect(p.locator(".toasts")).toContainText(/Everything fits|private file/);
  const e = await (await browser.newContext({ storageState: state("admin") })).newPage(); await e.goto("/vitapadmins/media"); await expect(e.getByRole("heading", { name: "Media library" })).toBeVisible(); await expect(e.getByRole("heading", { name: "Picture files" })).toHaveCount(0);
});
test("fifty tries at once make one vote", async ({ browser }) => {
  test.setTimeout(120_000); const p = await bossPage(browser);
  await approveAll(browser); // nothing left over from the tests above
  // three designs, then voting opens
  for (const n of [1, 2, 3]) {
    await p.goto("/vitapadmins/media"); await p.locator("input[type=file]").setInputFiles({ name: `${n}.png`, mimeType: "image/png", buffer: await sharp({ create: { width: 600, height: 800, channels: 3, background: { r: 60 * n, g: 90, b: 120 } } }).png().toBuffer() }); await p.locator("[data-n=alt]").fill(`Race design ${n}`); await p.locator("[data-n=rights]").check(); await p.getByRole("button", { name: "Upload picture" }).click(); await expect(p.locator(".toasts")).toContainText("Uploaded"); await expect(p.locator(`input[value='Race design ${n}']`)).toBeVisible();
    await p.goto("/vitapadmins/shirts/new"); await p.getByLabel(/^(Title|Name)/).first().fill(`Race ${n}`); await p.getByRole("button", { name: /^Front picture\b/ }).click(); await p.locator("dialog[open]").getByRole("button", { name: `Race design ${n}` }).click(); await p.getByLabel(/^Status|^Visibility/).selectOption("published"); await p.locator("form, .record").getByRole("button", { name: /^(Add|Create|Save)/ }).last().click(); await expect(p.locator(".toasts")).toContainText(/Added/);
  }
  await p.goto("/vitapadmins/shirt-vote"); await p.getByRole("button", { name: "Open voting", exact: true }).click(); const box = p.locator("dialog[open]"); if (await box.count()) await box.getByRole("button", { name: /Open/ }).click(); await expect(p.locator(".toasts")).toContainText("Voting is open");
  const voter = await browser.newContext(), other = await browser.newContext(); for (const [x, email] of [[voter, "race.one@vitapstudent.ac.in"], [other, "race.two@vitapstudent.ac.in"]] as const) expect((await x.request.post(`${V}/test-voter`, { data: { email }, headers: { Origin: O } })).status()).toBe(204);
  await p.waitForTimeout(5500); // the racks are held for five seconds
  const me = await (await voter.request.get(`${V}/me`)).json(), shirts = me.votes.tshirt.shirts as { id: string; front: string }[]; expect(shirts).toHaveLength(3); expect(JSON.stringify(me)).not.toMatch(/Race|reg/);
  // their pictures open with the signed link only
  const front = shirts[0]!.front, stranger = await browser.newContext(); expect(front).toMatch(/^\/media\/[0-9a-f-]+\.webp\?k=/); expect((await voter.request.get(`${front}&w=384`)).status()).toBe(200); expect((await stranger.request.get(front.split("?")[0]!)).status()).toBe(404); expect((await stranger.request.get(front.slice(0, -2) + "zz")).status()).toBe(404); expect((await stranger.request.get(shirts[1]!.front.split("?")[0] + "?" + front.split("?")[1])).status()).toBe(404);
  const cast = (x: typeof voter, picks: string[]) => x.request.post(`${V}/cast`, { data: { vote: "tshirt", picks, pass: "" }, headers: { Origin: O } }), ids = shirts.map((s) => s.id), orders = [ids, [...ids].reverse()];
  const got = await Promise.all(Array.from({ length: 50 }, (_, i) => cast(voter, orders[i % 2]!).then((r) => r.status()))); expect(got.filter((s) => s === 200)).toHaveLength(1); expect(new Set(got)).toEqual(new Set([200, 409, 429]));
  expect((await cast(other, ids)).status()).toBe(200); await p.reload(); await expect(p.locator(".voters li")).toHaveCount(2); await expect(p.locator(".voters li", { hasText: "race.one@" })).toHaveCount(1); await expect(p.locator("dl.stats dd").first()).toHaveText("2"); const mine = (await (await voter.request.get(`${V}/me`)).json()).votes.tshirt; expect(mine.vote).toHaveLength(3); expect(mine.results).toBeNull(); expect((await stranger.request.get(`${V}/board.json`)).ok()).toBe(true);
  await p.getByRole("button", { name: "Close voting", exact: true }).first().click(); if (await box.count()) await box.getByRole("button", { name: /Close/ }).click(); await expect(p.locator(".toasts")).toContainText("Voting is closed");
  expect((await cast(other, ids)).status()).toBe(409);
  // the next round is one against one: the server sets the order, and takes only fights that could have happened in it
  await p.getByLabel("Name of the new round").fill("Fights"); await p.getByRole("button", { name: "Start a new round" }).click(); await box.getByRole("button", { name: "Start new round" }).click(); await expect(p.locator(".toasts")).toContainText("New round ready"); await p.reload();
  await p.getByRole("button", { name: "Open voting", exact: true }).click(); await box.getByRole("button", { name: /Open/ }).click(); await expect(p.locator(".toasts")).toContainText("Voting is open");
  // each batch at its own time: 26 now, 25 tomorrow, the others next week; staff at any time
  const times = p.locator("section.card", { has: p.getByRole("heading", { name: "Voting time for each batch" }) }), ist = (h: number) => new Date(Date.now() + h * 3600e3 + 330 * 60e3).toISOString().slice(0, 16), slot = (name: string) => times.getByRole("group", { name });
  await times.getByRole("checkbox").check(); await slot("26 batch").getByLabel("Starts").fill(ist(-1)); await slot("26 batch").getByLabel("Ends").fill(ist(2)); await slot("25 batch").getByLabel("Starts").fill(ist(24)); await slot("25 batch").getByLabel("Ends").fill(ist(30)); await slot("24 batch").getByLabel("Starts").fill(ist(-9)); await slot("24 batch").getByLabel("Ends").fill(ist(-5));
  await times.getByRole("button", { name: "Save the times" }).click(); await expect(p.locator(".toasts")).toContainText("nobody is left out"); await slot("Other batches").getByLabel("Starts").fill(ist(150)); await times.getByRole("button", { name: "Save the times" }).click(); await expect(p.locator(".toasts")).toContainText("Each batch votes at its own time");
  await p.waitForTimeout(5500); const people = { "asha.26mis7001@vitapstudent.ac.in": true, "ravi.25bce7001@vitapstudent.ac.in": false, "mira.24bce7001@vitapstudent.ac.in": false, "anu.22mis7001@vitapstudent.ac.in": false, "dean@vitap.ac.in": true };
  for (const [email, may] of Object.entries(people)) {
    const x = await browser.newContext(); await x.request.post(`${V}/test-voter`, { data: { email }, headers: { Origin: O } }); const got = await (await x.request.get(`${V}/me`)).json(); expect(got.votes.tshirt.shirts.length, email).toBe(may ? 3 : 0); expect(!got.turn, email).toBe(may);
    const r = await x.request.post(`${V}/cast`, { data: { vote: "tshirt", outs: ids.slice(0, 1), pass: "" }, headers: { Origin: O } }); if (!may) expect([r.status(), (await r.json()).result], email).toEqual([403, "batch"]); else expect([r.status(), (await r.json()).result], email).toEqual([400, "picks"]); // too short to count, but let through
    const v = await x.newPage(); await v.goto(V); await expect(v.getByRole("heading", { level: 1 })).toHaveText(may ? "3 T-shirts, one winner" : "Voting is closed for your batch"); if (!may) { await expect(v.locator(".du-say p")).toContainText(email.includes(".24") ? "Your batch could vote until" : "Your batch votes "); await expect(v.locator(".du-secrets")).toBeVisible(); await expect(v.getByRole("button", { name: "Start the first fight" })).toHaveCount(0); } await x.close();
  }
  const outside = await (await browser.newContext()).newPage(); await outside.goto(V); await expect(outside.locator(".du-times li")).toHaveCount(5); await p.reload(); await times.getByRole("checkbox").uncheck(); await times.getByRole("button", { name: "Save the times" }).click(); await expect(p.locator(".toasts")).toContainText("All batches vote together");
  const third = await browser.newContext(); await third.request.post(`${V}/test-voter`, { data: { email: "race.three@vitapstudent.ac.in" }, headers: { Origin: O } }); await p.waitForTimeout(5500);
  const mineNow = async () => (await (await third.request.get(`${V}/me`)).json()).votes.tshirt as { vote: string[] | null; shirts: { id: string; n: number; original: string | null }[] }, now = (await mineNow()).shirts.map((s) => s.id), send = (body: object) => third.request.post(`${V}/cast`, { data: { vote: "tshirt", pass: "", ...body }, headers: { Origin: O } }).then((r) => r.status()); expect((await mineNow()).shirts.map((s) => s.id)).toEqual(now);
  expect((await mineNow()).shirts.map((s) => [s.n, s.original])).toEqual(Array(3).fill([0, null])); expect(await send({ picks: now })).toBe(400); expect(await send({ outs: [now[2], now[0]] })).toBe(400); expect(await send({ outs: [now[0]] })).toBe(400); expect(await send({ outs: [now[0], now[1]], order: now })).toBe(400); expect(await send({ outs: [now[0], now[1]], points: 99 })).toBe(400); expect(await send({ outs: [now[0], now[1]], pad: "x".repeat(5000) })).toBe(400);
  expect(await send({ outs: [now[0], now[1]] })).toBe(200); expect(await send({ outs: [now[1], now[2]] })).toBe(409); expect((await mineNow()).vote).toEqual([now[2], now[1], now[0]]); await p.reload(); await expect(p.getByRole("columnheader", { name: "Votes" })).toBeVisible(); await expect(p.locator("dl.stats dd").first()).toHaveText("1");
  await p.getByRole("button", { name: "Close voting", exact: true }).first().click(); await box.getByRole("button", { name: /Close/ }).click(); await expect(p.locator(".toasts")).toContainText("Voting is closed");
});
test("an account can be deleted, not one's own, and the address can be used again", async ({ browser }) => {
  const p = await bossPage(browser), row = p.getByRole("row", { name: /gone\.soon@vitap\.ac\.in/ }), ask = p.locator("dialog[open]"); await p.goto("/vitapadmins/users");
  await expect(p.getByRole("row", { name: /\(you\)/ }).getByRole("button", { name: "Delete" })).toHaveCount(0);
  for (let i = 0; i < 2; i++) { // the second time shows that nothing of the first is in the way
    const form = p.locator("form.inline"); await form.getByLabel("Name").fill("Gone Soon"); await form.getByLabel("Email").fill("gone.soon@vitap.ac.in"); await form.getByRole("button", { name: "Create account" }).click(); await expect(form.getByRole("status")).toContainText("Account created"); await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Delete" }).click(); await ask.getByRole("button", { name: "Cancel" }).click(); await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Delete" }).click(); await expect(ask).toContainText("cannot be undone"); await ask.getByRole("button", { name: "Delete account" }).click(); await expect(p.locator(".toasts")).toContainText("Account deleted"); await expect(row).toHaveCount(0); await p.reload(); await expect(row).toHaveCount(0);
  }
  await p.goto("/vitapadmins/activity"); await expect(p.getByText(/gone\.soon@vitap\.ac\.in is now without a role/).first()).toBeVisible();
});
test("the permanent record is shown as whole", async ({ browser }) => {
  const p = await bossPage(browser); await p.goto("/vitapadmins/activity"); await expect(p.getByTestId("permanent-record")).toContainText(/\d+ entries.*complete/);
});
