import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { answersCode, state, watch } from "./helpers";
const V = "/merchvoting", O = "http://localhost:3100";
type Kind = "tshirt" | "hoodie";
const id = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`, LOGO = "/brand/vitopia-logo-2027.webp";
/** Hoodies get ids from 501 on. Every design but the first has a registration number. */
const designs = (kind: Kind, n: number) => Array.from({ length: n }, (_, i) => ({ id: id((kind === "hoodie" ? 501 : 1) + i), kind, n: i + 1, reg: i ? `25MIS${7001 + i}` : null, front: LOGO, back: null as string | null, frontFit: "print", backFit: "print", shape: null, original: null as string | null }));
const round = { title: "Test", open: true, soon: false, opens: null, closes: null, ranked: true, announced: false, duel: false }, board = { ready: true, siteKey: null, votes: { tshirt: round, hoodie: round }, turns: [] };
const rack = (shirts: ReturnType<typeof designs>, vote: string[] | null = null) => ({ vote, shirts, results: null });
type Me = { email: string | null; votes: { tshirt: ReturnType<typeof rack>; hoodie: ReturnType<typeof rack> } | null };
const signedIn = (tshirt = rack(designs("tshirt", 9)), hoodie = rack(designs("hoodie", 5))): Me => ({ email: "a@vitap.ac.in", votes: { tshirt, hoodie } });
/** Answers the page from here instead of the database. Returns what the page may ask next. */
async function stage(page: Page, me: Me) {
  const now = { me, sent: [] as unknown[] };
  await page.route("**/board.json", (r) => r.fulfill({ json: board })); await page.route("**/merchvoting/me", (r) => r.fulfill({ json: now.me }));
  await page.route("**/merchvoting/cast", (r) => { now.sent.push(r.request().postDataJSON()); return r.fulfill({ json: { result: "counted" } }); });
  await page.route("**/merchvoting/leave", (r) => { now.me = { email: null, votes: null }; return r.fulfill({ status: 204 }); });
  return now;
}
const clean = async (page: Page) => expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]!.html.slice(0, 160)} ${v.nodes[0]!.any[0]?.message ?? ""}`)).toEqual([]);

test.describe("T-shirt vote and hoodie vote", () => {
  test("live only at their own address, behind their own rules", async ({ page, request }) => {
    const out = watch(page), h1 = page.getByRole("heading", { level: 1 }); await page.goto(V); await expect(h1).toHaveText("Voting is closed"); await expect(page.getByRole("link", { name: "Continue with Google" })).toHaveCount(0); await page.getByRole("link", { name: "Hoodies" }).click(); await expect(page).toHaveURL(`${O}${V}#hoodies`); await expect(h1).toHaveText("Voting is closed"); expect(out).toEqual([]);
    const h = (await request.get(V)).headers(); expect(h["x-frame-options"]).toBe("DENY"); expect(h["content-security-policy"]).toContain("frame-ancestors 'none'"); expect(h["content-security-policy"]).not.toContain("youtube"); expect(h["x-robots-tag"]).toContain("noindex");
    for (const p of ["/shirt-vote", "/shirt-vote/me", "/shirt-vote/cast", `${V}/admin`]) expect((await request.get(p)).status(), p).toBe(404);
  });
  test("have a privacy policy of their own", async ({ page, request }) => {
    const out = watch(page); expect((await (await request.get(`${V}/me`)).json()).privacy).toBe(`${O}${V}/privacy`); await page.setViewportSize({ width: 360, height: 740 }); await page.goto(`${V}/privacy`); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privacy for the merchandise vote"); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0); await clean(page);
    await page.getByRole("link", { name: "Back to the vote" }).click(); await expect(page).toHaveURL(`${O}${V}`); expect(out).toEqual([]); await page.goto("/privacy"); await expect(page.locator("main")).not.toContainText("hoodie"); expect((await request.get("/shirt-vote/privacy")).status()).toBe(404);
  });
  test("refuse votes without a campus sign-in, from other pages, or for no vote in particular", async ({ request }) => {
    const data = { vote: "tshirt", picks: [id(1), id(2), id(3)], pass: "" }, own = { Origin: O }, send = async (d: unknown, headers?: Record<string, string>) => (await request.post(`${V}/cast`, { data: d, headers })).status();
    expect(await send(data)).toBe(403); expect(await send(data, { Origin: "https://evil.test" })).toBe(403); expect(await send(data, own)).toBe(401);
    expect((await request.post(`${V}/test-voter`, { data: { email: "a@gmail.com" }, headers: own })).status()).toBe(403);
    expect((await request.post(`${V}/test-voter`, { data: { email: "a@vitap.ac.in" }, headers: own })).status()).toBe(204);
    expect(await send(data, own)).toBe(409); expect(await send({ ...data, vote: "hoodie" }, own)).toBe(409); // signed in, but both votes are closed
    for (const bad of [{ picks: data.picks, pass: "" }, { ...data, vote: "cap" }, { ...data, picks: [id(1), id(1), id(2)] }, { ...data, picks: [id(1), id(2)] }]) expect(await send(bad, own)).toBe(400);
    const r = await request.post(`${V}/google/back`, { form: { id_token: "a.b.c" }, maxRedirects: 0 }); expect([r.status(), r.headers().location]).toEqual([303, `${O}${V}?no=google`]);
  });
  test("ask for the sign-in first, and send no designs before it", async ({ page, request }) => {
    const b = await (await request.get(`${V}/board.json`)).json(), keys = (o: object) => Object.keys(o).sort(); expect(keys(b)).toEqual(keys(board)); expect(keys(b.votes)).toEqual(["hoodie", "tshirt"]); for (const k of ["tshirt", "hoodie"]) expect(keys(b.votes[k])).toEqual(keys(round));
    expect(await (await request.get(`${V}/me`)).json()).toMatchObject({ email: null, votes: null });
    await page.route("**/board.json", (r) => r.fulfill({ json: board })); await page.goto(V);
    await expect(page.getByRole("heading", { name: "Sign in to see the T-shirts" })).toBeVisible(); await expect(page.getByRole("link", { name: "Continue with Google" })).toHaveAttribute("href", `${V}/google`); await expect(page.locator(".vt-card, .vt-lock, canvas, input")).toHaveCount(0); await clean(page);
    await page.getByRole("link", { name: "Hoodies" }).click(); await expect(page.getByRole("heading", { name: "Sign in to see the hoodies" })).toBeVisible(); await expect(page.locator(".vt-card, .vt-lock, canvas, input")).toHaveCount(0); await clean(page);
    await page.goto(`${V}?no=domain`); await expect(page.getByRole("alert").filter({ hasText: "not a campus Google account" })).toBeVisible();
  });
  test("show no sign-in and no designs until voting starts", async ({ browser }) => {
    const c = await browser.newContext({ javaScriptEnabled: false }), page = await c.newPage(); await page.goto(O + V);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Voting is closed"); await expect(page.getByRole("link", { name: "Continue with Google" })).toHaveCount(0); await expect(page.locator(".vt-gate, .vt-card, canvas, input, [data-shirt]")).toHaveCount(0); await c.close();
    // someone who is signed in already gets no designs either: the server does not send them
    const s = await browser.newContext(), own = { Origin: O }; expect((await s.request.post(`${O}${V}/test-voter`, { data: { email: "early@vitap.ac.in" }, headers: own })).status()).toBe(204);
    const me = await (await s.request.get(`${O}${V}/me`)).json(); expect(me.email).toBe("early@vitap.ac.in"); for (const k of ["tshirt", "hoodie"]) expect(me.votes[k]).toEqual({ vote: null, results: null, shirts: [] });
    const p = await s.newPage(); await p.goto(O + V); await expect(p.getByRole("heading", { level: 1 })).toHaveText("Voting is closed"); await expect(p.getByText("Nobody can vote for the T-shirts right now.")).toBeVisible(); await expect(p.locator(".vt-card, canvas, [data-shirt]")).toHaveCount(0); await s.close();
  });
  test("show two mystery ones while voting is closed, apart from each other and from the \"vs\"", async ({ page }) => {
    const shut = { ...round, open: false, duel: true }, asks: string[] = []; page.on("request", (r) => asks.push(r.url()));
    await page.addInitScript(() => { (window as Window & { __gpu?: string }).__gpu = "fine"; }); // machines without a graphics chip show the flat pictures; here the 3D is what is tested
    await page.route("**/board.json", (r) => r.fulfill({ json: { ...board, votes: { tshirt: shut, hoodie: shut } } })); await page.route("**/merchvoting/me", (r) => r.fulfill({ json: signedIn(rack([]), rack([])) }));
    for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [844, 390], [900, 700], [1092, 1006], [1366, 768], [1920, 1080]] as const) {
      await page.setViewportSize({ width, height }); await page.goto(V); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Voting is closed"); await expect(page.getByRole("link", { name: "Continue with Google" })).toHaveCount(0);
      const [a, v, b] = await page.locator(".du-secrets > *").evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] as const; })), gap = (p: readonly number[], q: readonly number[]) => Math.max(q[0]! - p[2]!, q[1]! - p[3]!);
      expect(gap(a!, v!), `${width}`).toBeGreaterThanOrEqual(7); expect(gap(v!, b!), `${width}`).toBeGreaterThanOrEqual(7); await expect(page.locator(".vt-kinds")).toHaveCSS("border-top-width", "0px"); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
    await page.getByRole("button", { name: /^First mystery T-shirt, a question mark/ }).click(); await expect(page.getByRole("button", { name: /^First mystery T-shirt, it says: nice try/ })).toBeVisible(); await clean(page);
    await page.getByRole("link", { name: "Hoodies" }).click(); await expect(page.getByRole("button", { name: /mystery hoodie/ })).toHaveCount(2); const solid = page.locator(".du-secrets canvas[data-on]"); await expect(solid).toHaveCount(2, { timeout: 20_000 }); await page.getByRole("link", { name: "T-shirts" }).click(); await expect(page.getByRole("button", { name: /mystery T-shirt/ })).toHaveCount(2); await expect(solid).toHaveCount(2, { timeout: 20_000 }); // both kinds are in 3D after a switch
    expect(asks.filter((u) => /:3100\/media\/|\/storage\//.test(u))).toEqual([]); // no student's picture is asked for
  });
  test("tell someone who voted so at once, and show the saved vote, not new picks", async ({ page }) => {
    const now = await stage(page, signedIn()), picks = page.getByRole("button", { name: /^Pick T-shirt/ }), spots = page.locator(".vt-spots"), h1 = page.getByRole("heading", { level: 1 }), lock = page.locator(".vt-lock");
    await page.goto(V); for (const n of [7, 8, 9]) await page.getByRole("button", { name: `Pick T-shirt ${n}`, exact: true }).click(); await expect(lock).toBeVisible();
    now.me = signedIn(rack(designs("tshirt", 9), [id(1), id(2), id(3)])); await page.goto(`${V}?in`);
    await expect(h1).toHaveText("You have already voted"); for (const n of [1, 2, 3]) await expect(spots.locator(`[data-place="${n}"]`)).toContainText(`No. ${n}`); await expect(page.getByRole("dialog")).toHaveCount(0); await expect(lock).toHaveCount(0); await expect(picks).toHaveCount(0);
    await page.reload(); await expect(h1).toHaveText("Your vote is in"); await expect(spots.locator('[data-place="1"]')).toContainText("No. 1");
    await page.getByRole("button", { name: "Sign out" }).click(); await expect(page.getByRole("heading", { name: "Sign in to see the T-shirts" })).toBeVisible(); await expect(page.locator(".vt-card, [data-shirt]")).toHaveCount(0); // nothing is left behind for the next person
  });
  test("are counted apart: each has its own designs, picks and ballot", async ({ page }) => {
    const now = await stage(page, signedIn()), nav = page.getByRole("navigation", { name: "The two votes" }), h1 = page.getByRole("heading", { level: 1 }), place = (n: number) => page.locator(`[data-place="${n}"]`), pick = (name: string) => page.getByRole("button", { name, exact: true }).click();
    await page.goto(V); await expect(page.getByRole("heading", { name: "9 T-shirts" })).toBeVisible(); await pick("Pick T-shirt 4"); await pick("Pick T-shirt 2"); await pick("Pick T-shirt 1");
    await nav.getByRole("link", { name: "Hoodies" }).click(); await expect(page.getByRole("heading", { name: "5 hoodies" })).toBeVisible(); await expect(page.locator("[data-shirt]")).toHaveCount(0); await expect(page.getByRole("button", { name: /T-shirt/ })).toHaveCount(0); await pick("Pick hoodie 5"); await expect(place(1)).toContainText("No. 5");
    await page.goBack(); await expect(place(1)).toContainText("No. 4"); await expect(place(3)).toContainText("No. 1"); // Back works, and the picks are still there
    await page.getByRole("button", { name: "Lock in my top 3" }).click(); const box = page.getByRole("dialog"); await expect(box.getByRole("heading", { name: "Lock in these three T-shirts?" })).toBeVisible(); await expect(box.getByRole("listitem").first()).toContainText("No. 4"); await box.getByRole("button", { name: "Cast my vote" }).click();
    await expect(h1).toHaveText("Your vote is in"); expect(now.sent).toEqual([{ vote: "tshirt", picks: [id(4), id(2), id(1)], pass: "" }]); await expect(nav.getByRole("link", { name: "T-shirts (you have voted)" })).toBeVisible();
    await page.getByRole("link", { name: "Now choose your top 3 hoodies" }).click(); await expect(h1).toHaveText("Put your top three in the spotlight"); await expect(place(1)).toContainText("No. 5"); await pick("Pick hoodie 1"); await pick("Pick hoodie 3");
    await page.getByRole("button", { name: "Lock in my top 3" }).click(); await expect(box.getByRole("heading", { name: "Lock in these three hoodies?" })).toBeVisible(); await box.getByRole("button", { name: "Cast my vote" }).click();
    await expect(h1).toHaveText("Your vote is in"); expect(now.sent[1]).toEqual({ vote: "hoodie", picks: [id(505), id(501), id(503)], pass: "" }); await expect(page.getByRole("link", { name: /^Now choose/ })).toHaveCount(0);
  });
  test("show the number alone, and the picture as it was sent", async ({ page }) => {
    const list = designs("tshirt", 3); list[1]!.back = "/brand/vitap-university.webp"; list[1]!.original = "/brand/vitap-university.webp"; list[2]!.frontFit = "whole"; await stage(page, signedIn(rack(list)));
    const card = (n: number) => page.locator(`.vt-card[data-design="${id(n)}"]`), box = page.getByRole("dialog"); await page.goto(V);
    await expect(card(1).locator("p")).toHaveText("No. 1"); expect(await page.locator("body").innerHTML()).not.toContain("25MIS"); await expect(card(2).locator("p")).toHaveText("No. 2"); await expect(card(3).locator("canvas")).toHaveCount(0); await expect(card(3).locator("img")).toHaveAttribute("src", /vitopia-logo/); await expect(card(2).locator(".sh-flat img")).toHaveAttribute("src", /vitap-university/); await expect(card(1).locator(".sh-flat img")).toHaveAttribute("src", /vitopia-logo/); // the back first, or the front when that is all there is
    await page.getByRole("button", { name: "Look at T-shirt 2" }).click(); await expect(box.getByRole("heading")).toHaveText("No. 2"); await expect(box.getByRole("img", { name: "T-shirt 2, back" })).toBeVisible();
    await box.getByRole("button", { name: "See the front" }).click(); await expect(box.getByRole("img", { name: "T-shirt 2, front" })).toBeVisible(); await expect(box.getByRole("button", { name: "See the back" })).toBeVisible(); for (let i = 0; i < 3; i++) await box.getByRole("button", { name: "Next T-shirt" }).click(); await expect(box.getByRole("img", { name: "T-shirt 2, back" })).toBeVisible(); // every design opens on its back
    await box.getByRole("button", { name: "See the original" }).click(); await expect(box.getByRole("link", { name: /the picture as it was sent/ })).toHaveAttribute("href", "/brand/vitap-university.webp"); await expect(box.locator("canvas")).toHaveCount(0); await page.waitForTimeout(400); await clean(page); await box.getByRole("button", { name: "See it in 3D" }).click(); await expect(box.locator("canvas")).toHaveCount(1); await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Look at T-shirt 3" }).click(); await expect(box.getByRole("link", { name: /the picture as it was sent/ })).toHaveAttribute("href", LOGO); await expect(box.getByRole("button", { name: /^See/ })).toHaveCount(0); // it is the original already
    const cross = (await box.getByRole("button", { name: "Close" }).boundingBox())!, sent = (await box.locator(".vt-sent img").boundingBox())!; expect(sent.y).toBeGreaterThanOrEqual(cross.y + cross.height); // nothing lies on a student's picture
  });
  test("fit a very narrow window", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 }); await stage(page, signedIn(rack(designs("tshirt", 40).slice(9).map((d) => ({ ...d, frontFit: "whole" }))))); await page.goto(V);
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: /^Pick / }).first().click(); await page.waitForTimeout(1000); const at = async (q: string) => (await page.locator(q).first().boundingBox())!;
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0); const plate = await at(".vt-plate"), out = await at(".vt-who button"); expect(plate.x + plate.width).toBeLessThanOrEqual(out.x); expect(out.height).toBeLessThan(50); // the logos and "Sign out" sit side by side, on one line each
    for (const n of [1, 2, 3]) { const b = await at(`[data-place="${n}"] .vt-tag b`), x = await at(`[data-place="${n}"] .vt-tag button`); expect(Math.abs(b.y + b.height / 2 - x.y - x.height / 2)).toBeLessThan(12); }
  });
  test("show only the T-shirt of a picture that also has a hoodie, and the whole picture on request", async ({ page }) => {
    const list = designs("tshirt", 3); for (const d of list) { d.frontFit = "whole"; d.original = d.front; } const whole = "/brand/vitap-university.webp", part = list[0]!.front; list[0]!.original = whole; await stage(page, signedIn(rack(list))); await page.goto(V);
    const box = page.getByRole("dialog"), look = async (i: number) => { await page.locator(`.vt-card[data-design="${list[i]!.id}"] .vt-look`).click(); await expect(box).toBeVisible(); };
    await look(0); await expect(box.locator(".vt-sent")).toHaveAttribute("href", part); await box.getByRole("button", { name: "See the original" }).click(); await expect(box.locator(".vt-sent")).toHaveAttribute("href", whole);
    await box.getByRole("button", { name: "See only the T-shirt" }).click(); await expect(box.locator(".vt-sent")).toHaveAttribute("href", part); await page.keyboard.press("Escape");
    await look(1); await expect(box.locator(".vt-sent")).toBeVisible(); await expect(box.getByRole("button", { name: "See the original" })).toHaveCount(0);
  });
  test("put the designs with a 3D view first, in a new order each time", async ({ page }) => {
    const list = designs("tshirt", 30); for (const d of list.slice(0, 15)) d.frontFit = "whole"; const flat = new Set(list.slice(0, 15).map((d) => d.id)); await stage(page, signedIn(rack(list)));
    const cards = page.locator(".vt-card"), all = async () => { const ids: string[] = []; for (let p = 1; p <= 3; p++) { await expect(page.getByText(`Page ${p} of 3`, { exact: true })).toBeVisible(); ids.push(...(await cards.evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.design!)))); if (p < 3) await page.getByRole("button", { name: "Next", exact: true }).click(); } return ids; };
    await page.goto(V); const one = await all(); await page.reload(); const two = await all();
    for (const ids of [one, two]) { expect(new Set(ids).size).toBe(30); expect(ids.map((i) => flat.has(i))).toEqual([...Array(15).fill(false), ...Array(15).fill(true)]); } expect(two).not.toEqual(one);
  });
  test("show many designs in pages, in a new order each time", async ({ page }) => {
    await stage(page, signedIn(rack(designs("tshirt", 70))));
    const cards = page.locator(".vt-card"), next = page.getByRole("button", { name: "Next", exact: true }), order = async () => { await expect(cards.first()).toBeVisible(); return cards.evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.design!)); };
    await page.goto(V); const one = await order(); expect(one).toHaveLength(12); await page.reload(); const seen = await order(); expect(seen).not.toEqual(one);
    const pick = `No. ${Number(seen[0]!.slice(-12))}`; await expect(page.locator(".vt-card b").first()).toHaveText(pick, { useInnerText: true }); // a design keeps its own number wherever it lands
    await page.getByRole("button", { name: "Pick T-shirt" }).first().click(); await expect(page.getByRole("button", { name: "Back", exact: true })).toBeDisabled();
    for (let p = 2; p <= 6; p++) { await next.click(); await expect(page.getByText(`Page ${p} of 6`, { exact: true })).toBeVisible(); seen.push(...(await order())); await expect(page.locator('[data-place="1"]')).toContainText(pick); }
    expect(new Set(seen).size).toBe(70); await expect(next).toBeDisabled();
    for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Pick T-shirt" }).first().click();
    await page.getByRole("button", { name: "Lock in my top 3" }).click(); await expect(page.getByRole("dialog").getByRole("button", { name: "Cast my vote" })).toBeVisible();
  });
  test("one against one: swipe out, undo, come back later, send, then the hoodies", async ({ page }) => {
    const out = watch(page), now = await stage(page, signedIn(rack(designs("tshirt", 4)), rack(designs("hoodie", 2)))), duel = { ...round, duel: true }, h1 = page.getByRole("heading", { level: 1 }), no = (side: number) => page.locator(`.du-side[data-side="${side}"] .du-shirt`), fight = (t: string) => expect(page.locator(".du-say p")).toHaveText(t);
    await page.route("**/board.json", (r) => r.fulfill({ json: { ...board, votes: { tshirt: duel, hoodie: duel } } })); await page.goto(`${V}#hoodies`);
    await expect(h1).toHaveText("4 T-shirts, one winner"); await expect(page.getByText("Then hoodies")).toBeVisible(); await expect(page.locator(".du-rules")).toContainText("It takes 3 swipes"); await clean(page); // the T-shirts come first, whatever the address says
    await page.getByRole("button", { name: "Start the first fight" }).click(); await fight("Fight 1 of 3"); await expect(no(0)).toHaveAttribute("data-shirt", id(1)); await expect(no(1)).toHaveAttribute("data-shirt", id(2)); await clean(page);
    const drag = async (side: number, by: number) => { const b = (await page.locator(`.du-side[data-side="${side}"] .du-shirt`).boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + by, y, { steps: 6 }); await page.waitForTimeout(250); await page.mouse.up(); await page.waitForTimeout(600); };
    await drag(0, 30); await fight("Fight 1 of 3"); await drag(0, -260); await fight("Fight 2 of 3"); await expect(no(0)).toHaveAttribute("data-shirt", id(3)); await expect(no(1)).toHaveAttribute("data-shirt", id(2)); // a short pull changes nothing, a swipe does
    await page.getByRole("button", { name: "Undo" }).click(); await fight("Fight 1 of 3"); await expect(no(0)).toHaveAttribute("data-shirt", id(1)); await drag(1, -260); await fight("Fight 2 of 3"); await expect(no(0)).toHaveAttribute("data-shirt", id(1)); await expect(no(1)).toHaveAttribute("data-shirt", id(3)); // either way throws it out
    await page.locator(".du-shirt").first().click(); await fight("Fight 2 of 3"); await page.reload(); await fight("Fight 2 of 3"); await expect(no(0)).toHaveAttribute("data-shirt", id(1));
    await page.keyboard.press("ArrowLeft"); await fight("Fight 3 of 3"); await expect(no(0)).toHaveAttribute("data-shirt", id(4)); await page.getByRole("button", { name: "Out: the second T-shirt" }).click(); await expect(h1).toHaveText("Your last one standing"); expect(await page.locator("main").innerText()).not.toMatch(/No\. ?\d|\d points?/); await clean(page);
    await page.getByRole("button", { name: "Send my vote" }).click(); const box = page.getByRole("dialog"); await expect(box.getByRole("listitem")).toHaveCount(1); await box.getByRole("button", { name: "Cast my vote" }).click();
    await expect(h1).toHaveText("Your T-shirt vote is in"); expect(now.sent).toEqual([{ vote: "tshirt", outs: [id(2), id(1), id(3)], pass: "" }]);
    await page.getByRole("link", { name: "Now the hoodies" }).click(); await expect(h1).toHaveText("2 hoodies, one winner"); await page.getByRole("button", { name: "Start the first fight" }).click(); await fight("Fight 1 of 1"); await page.keyboard.press("ArrowRight"); await expect(h1).toHaveText("Your last one standing"); expect(out).toEqual([]);
  });
  test("one against one fits every screen", async ({ page }) => {
    test.setTimeout(400_000); /* ten screens in 3D, on GitHub without a graphics chip */ await stage(page, signedIn(rack(designs("tshirt", 6)))); await page.route("**/board.json", (r) => r.fulfill({ json: { ...board, votes: { tshirt: { ...round, duel: true }, hoodie: { ...round, duel: true } } } }));
    for (const [width, height] of [[320, 568], [360, 740], [390, 844], [430, 932], [768, 1024], [844, 390], [1024, 768], [1366, 768], [1440, 900], [1920, 1080]] as const) {
      await page.setViewportSize({ width, height }); await page.goto(V); const start = page.getByRole("button", { name: "Start the first fight" }); await expect(start.or(page.locator(".du-arena"))).toBeVisible(); if (await start.count()) await start.click(); await expect(page.locator(".du-arena")).toBeVisible(); await page.waitForTimeout(300);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width} sideways`).toBe(0); await page.evaluate(() => scrollTo(0, 0));
      for (const q of [".du-out", ".du-look", ".du-text"]) for (const b of await page.locator(q).all()) { const r = (await b.boundingBox())!; expect(r.x >= 0 && r.x + r.width <= width && r.height >= 44, `${width} ${q}`).toBe(true); if (height > 560) expect(r.y + r.height, `${width} ${q} below the edge`).toBeLessThanOrEqual(height); }
    }
  });
});
test.describe("The votes, Super Admin", () => {
  test.use({ storageState: state("super") }); test.beforeEach(async ({ page }) => { await answersCode(page); });
  test("run from the dashboard, one page for each", async ({ page }) => {
    const h1 = page.getByRole("heading", { level: 1 }), open = async (what: string) => { await page.getByRole("button", { name: "Open voting" }).first().click(); const box = page.getByRole("dialog"); await expect(box.getByRole("heading", { name: `Open voting for the ${what}?` })).toBeVisible(); await box.getByRole("button", { name: "Open voting" }).click(); await expect(page.locator(".toasts p:not([inert])")).toHaveText("Publish at least three designs first."); await page.waitForTimeout(500); }; // the message fades in, while an earlier one (inert) may still be fading out
    await page.goto("/vitapadmins"); await page.getByRole("navigation", { name: "Admin sections" }).getByRole("link", { name: "Voting and results" }).click(); await expect(h1).toHaveText("T-shirt vote"); await expect(page.getByRole("heading", { name: /^Who voted/ })).toBeVisible(); await expect(page.getByText("Nobody has voted yet.")).toBeVisible(); await open("T-shirts"); await clean(page);
    const wait = page.waitForEvent("download"); await page.getByRole("button", { name: "Download results" }).click(); const file = await wait; expect(file.suggestedFilename()).toMatch(/^vitopia-tshirt-vote-.*\.csv$/); const csv = readFileSync(await file.path(), "utf8"); expect(csv).toMatch(/^\uFEFFRank,Design number,Name,Registration number,Points/); expect(csv).toContain("People who voted,0"); expect(csv).not.toContain("@");
    await page.setViewportSize({ width: 390, height: 844 }); await expect(page.getByRole("navigation", { name: "The two votes" })).toBeVisible(); await page.setViewportSize({ width: 1280, height: 720 }); // the tabs once went away on phones
    await page.getByRole("navigation", { name: "The two votes" }).getByRole("link", { name: "Hoodies" }).click(); await expect(h1).toHaveText("Hoodie vote"); await expect(page.getByText("Nobody has voted yet.")).toBeVisible(); await open("hoodies"); await clean(page);
  });
});
test.describe("The votes, Event Admin", () => {
  test.use({ storageState: state("events") });
  test("show no results or switches unless they are shared", async ({ page }) => { for (const v of ["", "?vote=hoodie"]) { await page.goto(`/vitapadmins/shirt-vote${v}`); await expect(page.getByText("not shared with your role")).toBeVisible(); await expect(page.getByRole("button", { name: "Download results" })).toHaveCount(0); await expect(page.getByRole("heading", { name: /^Who voted/ })).toHaveCount(0); await expect(page.getByRole("button", { name: /voting/ })).toHaveCount(0); } await page.goto("/vitapadmins/shirts"); await expect(page.getByRole("heading", { level: 1 })).toHaveText("Not part of your role"); });
});
