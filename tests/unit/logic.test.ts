import { shared, splitTitle, toCards } from "@/themes/maya/cards";
import { artFor } from "@/themes/maya/sports";
import { isCampusEmail } from "@/lib/auth/campus-email";
import { describe, expect, it } from "vitest";
import { slugify, schemaFor, registrationSchema, emptyValues } from "@/lib/admin/schema";
import { RESOURCES, REGISTRATION_FIELDS, resource } from "@/lib/admin/resources";
import { resultsCsv } from "@/lib/vote/csv";
import { AREAS, asksFirst, can, canView, homeOf, ROLES, seesLive, usesDashboard } from "@/lib/auth/permissions";
import { eventsOnShow, filterEvents, groupByDay, nowAndNext, readFilters, slotTime } from "@/lib/content/queries";
import { resolveRegistration, type RegistrationRow } from "@/lib/registration";
import { contrast, defaultThemeConfig, readThemeConfig, resolveColors, themeTokens } from "@/lib/theme/config";
import { THEME_SLUGS } from "@/lib/theme/definitions";
import { median, nextPace } from "@/lib/pace";
import { formatRange, istDay, istToUtc, utcToIst } from "@/lib/time";
import { isSafeLink, parsePortalUrl } from "@/lib/validation/portal-url";
import { loaderFor, SPORTS } from "@/themes/maya/sports";
import { keepWhole } from "@/themes/vx/split";
import type { Category, FestEvent, ScheduleItem } from "@/types/content";

describe("Events Portal links", () => {
  it.each(["https://events.vitap.ac.in/", "https://events.vitap.ac.in/e/cricket?x=1"])("accepts %s", (u) => expect(parsePortalUrl(u)).toBe(u));
  it.each(["http://events.vitap.ac.in/", "https://events.vitap.ac.in.evil.com/", "https://evil.com/events.vitap.ac.in", "https://events.vitap.ac.in@evil.com/", "https://user:pw@events.vitap.ac.in/", "https://events.vitap.ac.in:8443/", "javascript:alert(1)", "//events.vitap.ac.in", "https://events.vitap.ac.in\\@evil.com", "", null])("rejects %s", (u) => expect(parsePortalUrl(u)).toBeNull());
  it("allows only https and same-site links in content", () => { expect(isSafeLink("/faqs")).toBe(true); for (const bad of ["javascript:alert(1)", "//evil.com", "/\\evil.com", "http://a.com", "data:text/html,x"]) expect(isSafeLink(bad)).toBe(false); });
});
describe("Indian Standard Time", () => {
  it("converts both ways", () => { expect(istToUtc("2027-02-25T04:00")).toBe("2027-02-24T22:30:00.000Z"); expect(utcToIst("2027-02-24T22:30:00.000Z")).toBe("2027-02-25T04:00"); expect(istDay("2027-02-24T22:30:00.000Z")).toBe("2027-02-25"); });
  it("rejects dates that do not exist", () => { expect(istToUtc("2027-02-31T10:00")).toBeNull(); expect(istToUtc("soon")).toBeNull(); });
  it("shortens ranges", () => { expect(formatRange("2026-02-22T04:00:00Z", "2026-02-24T10:00:00Z")).toBe("22 to 24 February 2026"); expect(formatRange("2026-02-27T04:00:00Z", "2026-03-01T10:00:00Z")).toBe("27 February to 1 March 2026"); });
});
describe("registration state", () => {
  const row = (o: Partial<RegistrationRow> = {}): RegistrationRow => ({ status: "open", opens_at: null, closes_at: null, url: "https://events.vitap.ac.in/", note: "", ...o });
  const now = new Date("2027-01-10T00:00:00Z");
  it("opens only when both the festival and the event are open", () => { expect(resolveRegistration({ global: row(), event: row(), now }).state).toBe("open"); expect(resolveRegistration({ global: row({ status: "coming_soon" }), event: row(), now }).state).toBe("coming_soon"); expect(resolveRegistration({ global: row(), event: null, now }).state).toBe("coming_soon"); });
  it("keeps sold out and closed", () => { expect(resolveRegistration({ global: row(), event: row({ status: "sold_out" }), now }).state).toBe("sold_out"); expect(resolveRegistration({ global: row({ status: "closed" }), event: row(), now }).state).toBe("closed"); });
  it("follows the scheduled window", () => { const s = row({ status: "scheduled", opens_at: "2027-01-10T00:00:00Z", closes_at: "2027-01-11T00:00:00Z" }); const at = (t: string) => resolveRegistration({ global: s, now: new Date(t) }).state; expect([at("2027-01-09T23:59:59Z"), at("2027-01-10T00:00:00Z"), at("2027-01-11T00:00:00Z")]).toEqual(["coming_soon", "open", "closed"]); });
  it("uses the festival link when the event has none, and never an untrusted one", () => { expect(resolveRegistration({ global: row(), event: row({ url: "" }), now }).url).toBe("https://events.vitap.ac.in/"); expect(resolveRegistration({ global: row({ url: "" }), event: row({ url: "https://evil.com/" }), now }).state).toBe("coming_soon"); });
  it("closes past editions", () => expect(resolveRegistration({ global: row(), event: row(), past: true, now }).state).toBe("closed"));
});
describe("theme settings", () => {
  it.each(THEME_SLUGS)("%s keeps text readable", (s) => { const c = resolveColors(s, defaultThemeConfig()); expect(contrast(c.ink, c.bg)).toBeGreaterThan(7); expect(contrast(c.muted, c.bg)).toBeGreaterThan(4.5); });
  it("falls back when stored settings are damaged", () => { expect(readThemeConfig({ animationIntensity: "fast" })).toEqual(defaultThemeConfig()); expect(readThemeConfig(null)).toEqual(defaultThemeConfig()); });
  it("never lets a colour carry CSS", () => { expect(readThemeConfig({ colors: { bg: "red;}body{display:none" } }).colors).toEqual({}); });
  it("exposes overrides as tokens", () => { const t = themeTokens("maya", { ...defaultThemeConfig(), colors: { primary: "#112233" } }); expect(t["--primary"]).toBe("#112233"); expect(t["--on-primary"]).toBe("#FFFFFF"); });
});
describe("programme queries", () => {
  const cat = (id: string, grouping: string) => ({ id, slug: id, name: id, grouping }) as unknown as Category;
  const ev = (o: Partial<FestEvent>) => ({ id: o.title, title: "", summary: "", venue: "", participation: "team", division: "open", category_id: "team", ...o }) as FestEvent;
  const cats = [cat("team", "sports"), cat("dance", "cultural_prime")], list = [ev({ title: "Cricket (Men)", division: "men" }), ev({ title: "Kabaddi (Women)", division: "women" }), ev({ title: "Classical Dance", category_id: "dance", participation: "solo" })];
  const titles = (g: Parameters<typeof filterEvents>[2], f: Record<string, string>) => filterEvents(list, cats, g, readFilters(f)).map((e) => e.title);
  it("switches sports and culturals to the new year separately", () => {
    const at = (edition_id: string, category_id: string, title: string) => ev({ edition_id, category_id, title }), years = [{ id: "2027" }, { id: "2026" }, { id: "2025" }];
    const past = [at("2025", "team", "Older"), at("2026", "team", "Cricket"), at("2026", "dance", "Dance Battle")], show = (all: FestEvent[]) => eventsOnShow(all, cats, years, "2027").map((e) => e.edition_id + " " + e.title);
    expect(show(past)).toEqual(["2026 Cricket", "2026 Dance Battle"]);
    expect(show([...past, at("2027", "team", "Kabaddi")])).toEqual(["2026 Dance Battle", "2027 Kabaddi"]);
    expect(show([...past, at("2027", "team", "Kabaddi"), at("2027", "dance", "Solo")])).toEqual(["2027 Kabaddi", "2027 Solo"]);
    expect(show([])).toEqual([]);
  });
  it("searches and filters", () => { expect(titles(null, { q: "KABADDI wom" })).toEqual(["Kabaddi (Women)"]); expect(titles("sports", {})).toHaveLength(2); expect(titles(null, { division: "men" })).toEqual(["Cricket (Men)", "Classical Dance"]); expect(titles(null, { type: "solo" })).toEqual(["Classical Dance"]); expect(titles(null, { category: "nope" })).toEqual([]); });
  it("tells men from women, and finds a title typed without its space", () => {
    const run = [ev({ title: "100 Metres (Men)", division: "men" }), ev({ title: "100 Metres (Women)", division: "women" }), ev({ title: "Table Tennis Singles (Men)", division: "men" })];
    const by = (q: string) => filterEvents(run, cats, null, readFilters({ q })).map((e) => e.title);
    expect(by("men")).toEqual(["100 Metres (Men)", "Table Tennis Singles (Men)"]); expect(by("women")).toEqual(["100 Metres (Women)"]);
    expect(by("100m men")).toEqual(["100 Metres (Men)"]); expect(by("tabletennis")).toEqual(["Table Tennis Singles (Men)"]); expect(by("women's 100m")).toEqual(["100 Metres (Women)"]); expect(by("chess")).toEqual([]);
  });
  const item = (title: string, starts_at: string, more: Partial<ScheduleItem> = {}) => ({ title, starts_at, ends_at: null, time_tba: false, ...more }) as ScheduleItem;
  it("groups by Indian calendar day", () => expect(groupByDay([item("late", "2026-02-22T18:00:00Z"), item("after midnight", "2026-02-22T19:00:00Z")]).map((d) => d.day)).toEqual(["2026-02-22", "2026-02-23"]));
  it("lists something whose times are not set on every day it runs", () => {
    const cricket = item("Cricket", "2027-02-01T18:30:00Z", { ends_at: "2027-02-03T18:30:00Z", time_tba: true }), late = item("Late show", "2027-02-02T17:00:00Z", { ends_at: "2027-02-02T20:00:00Z" }), days = groupByDay([late, cricket]);
    expect(days.map((d) => [d.day, d.items.map((i) => i.title), istDay(d.first)])).toEqual([["2027-02-02", ["Cricket", "Late show"], "2027-02-02"], ["2027-02-03", ["Cricket"], "2027-02-03"], ["2027-02-04", ["Cricket"], "2027-02-04"]]);
    expect([slotTime(cricket, new Date("2027-01-01T00:00:00Z")), slotTime({ ...cricket, ends_at: null }, new Date("2027-01-01T00:00:00Z")), slotTime(cricket, new Date("2028-01-01T00:00:00Z"))]).toEqual(["2 to 4 Feb, time to be announced", "Time to be announced", "2 to 4 Feb, time not listed"]);
  });
  it("knows what is on now and next", () => { const r = nowAndNext([item("a", "2026-02-22T10:00:00Z"), item("b", "2026-02-22T12:00:00Z"), item("tba", "2026-02-22T10:00:00Z", { time_tba: true })], new Date("2026-02-22T10:30:00Z")); expect(r.now.map((x) => x.title)).toEqual(["a"]); expect(r.next.map((x) => x.title)).toEqual(["b"]); });
});
describe("admin forms", () => {
  const uid = "3f1c2b7a-0f57-4a62-9d0f-2f3f0f1d2c3b", events = resource("events")!.fields;
  const ok = (over = {}) => schemaFor(events).safeParse(emptyValues(events, { title: "Cricket", slug: "cricket", edition_id: uid, category_id: uid, ...over }));
  it("starts every new record as a draft", () => { for (const r of RESOURCES) expect(emptyValues(r.fields).status).toBe("draft"); });
  it("turns blanks into nulls and IST into UTC", () => { const r = ok({ starts_at: "2027-02-25T09:00" }); expect(r.success && r.data).toMatchObject({ image_id: null, ends_at: null, starts_at: "2027-02-25T03:30:00.000Z", sort: 0 }); });
  it("reports missing and impossible values", () => { expect(ok({ title: "" }).success).toBe(false); expect(ok({ slug: "Bad Slug" }).success).toBe(false); expect(ok({ starts_at: "2027-02-25T09:00", ends_at: "2027-02-24T09:00" }).success).toBe(false); expect(ok({ status: "live" }).success).toBe(false); });
  it("needs a date before dates can be tentative", () => { const f = resource("editions")!.fields, v = emptyValues(f, { name: "VITopia 2028", year: "2028", slug: "2028" }); expect(schemaFor(f).safeParse({ ...v, dates_tentative: true }).error?.issues[0]?.message).toBe("Add the first day before showing the dates"); expect(schemaFor(f).safeParse({ ...v, dates_tentative: true, starts_at: "2028-02-01T09:00" }).success).toBe(true); });
  it("needs a date before dates can be confirmed", () => { const f = resource("editions")!.fields; expect(schemaFor(f).safeParse(emptyValues(f, { name: "VITopia 2028", year: "2028", slug: "2028", dates_confirmed: true })).success).toBe(false); });
  it("only takes portal links for registration", () => { const r = (url: string) => registrationSchema.safeParse(emptyValues(REGISTRATION_FIELDS, { url })).success; expect(r("https://events.vitap.ac.in/x")).toBe(true); expect(r("https://example.com/")).toBe(false); });
  it("makes tidy addresses", () => expect(slugify("  V-Glam: Boys & Gîrls! ")).toBe("v-glam-boys-girls"));
});
describe("the results file", () => {
  it("opens cleanly in a spreadsheet, and runs nothing", () => {
    const row = (number: number, title: string, points: number, firsts = 0) => ({ design_id: String(number), number, title, reg_no: number === 1 ? "24BCE1" : null, points, firsts, seconds: 0, thirds: 0 });
    const lines = resultsCsv("Round, one", [row(2, "=HYPERLINK(1)", 9, 3), row(1, 'A "B", C', 3, 1), row(3, "D", 3, 1), row(4, "E", 0)], { voters: 5, staff: 1 }, new Date("2026-12-25T00:00:00Z")).split("\r\n");
    expect(lines[0]!.startsWith("\uFEFFRank,")).toBe(true); expect(lines[1]).toBe("1,2,'=HYPERLINK(1),,9,3,0,0,3"); expect(lines[2]).toBe('2,1,"A ""B"", C",24BCE1,3,1,0,0,1'); expect(lines[3]!.startsWith("2,3,")).toBe(true); expect(lines[4]!.startsWith(",4,")).toBe(true); // a tie shares a rank, no votes means none
    expect(lines).toContain('Round,"Round, one"'); expect(lines).toContain("Student accounts,4");
  });
});
describe("roles", () => {
  it("keeps themes, users, settings and activity with Super Admins", () => { for (const a of ["themes", "users", "settings", "activity"] as const) { expect(AREAS[a]).toEqual([]); expect(can("super_admin", a)).toBe(true); for (const r of ["admin", "event_admin"] as const) expect(can(r, a)).toBe(false); } expect(can(null, "events")).toBe(false); });
  it("lets an Admin work everywhere else, and makes everyone below a Super Admin ask first", () => {
    for (const [a, who] of Object.entries(AREAS)) expect(can("admin", a as keyof typeof AREAS), a).toBe(who.length > 0);
    expect(ROLES.filter(asksFirst)).toEqual(["admin", "event_admin", "media_admin", "content_admin", "coordinator", "radio_coordinator"]);
  });
  it("gives a viewer the live tracker alone, without the players' entries", () => {
    for (const a of Object.keys(AREAS) as (keyof typeof AREAS)[]) { expect(can("viewer", a), a).toBe(false); expect(canView("viewer", a), a).toBe(false); expect(seesLive("viewer", a), a).toBe(a !== "entries" && a !== "approvals"); for (const r of ROLES) { expect(canView(r, a), `${r} ${a}`).toBe(can(r, a)); if (r !== "viewer") expect(seesLive(r, a), `${r} ${a}`).toBe(can(r, a)); } }
    expect(ROLES.filter(usesDashboard)).toEqual(["super_admin", "admin", "event_admin", "media_admin", "content_admin", "radio_coordinator"]); expect(homeOf("viewer")).toBe("/vitapadmins/live"); expect(homeOf("coordinator")).toBe("/vitapadmins/no-access");
  });
});
describe("sport loaders", () => {
  it.each([["Cricket (Men)", "cricket"], ["Boxing (Men)", "boxing"], ["Football (Men)", "football"], ["Kho-Kho (Women)", "khokho"], ["Table Tennis Doubles (Men)", "tabletennis"], ["Lawn Tennis Singles (Men)", "tennis"], ["Throwball (Women)", "throwball"], ["Ball Badminton", "tennis"], ["Badminton Singles (Men)", "badminton"], ["100 Metres (Men)", "sprint"], ["4 x 100 m Relay (Men)", "relay"], ["Triple Jump (Men)", "triplejump"], ["Long Jump (Men)", "longjump"], ["Shot Put (Men)", "shotput"], ["Discus Throw (Men)", "discus"], ["Power Lifting 59-64 kg (Men)", "lifting"], ["Hockey (Men)", "hockey"], ["Handball (Men)", "handball"], ["Karate (Women)", "karate"], ["Taekwondo (Men)", "taekwondo"], ["Yoga (Women)", "yoga"], ["Archery", "torch"]])("%s opens with %s", (title, want) => { expect(loaderFor(title, "sports")).toBe(want); expect(SPORTS).toContain(want); });
  it("leaves cultural events alone", () => expect(loaderFor("Battle of Bands", "cultural_prime")).toBeUndefined());
});
describe("keeping the 3D scene smooth", () => {
  it("leaves a fast device alone at every step", () => { for (const p of [0, 1, 2, 3] as const) for (const ms of [7, 16.7, 25]) expect(nextPace(p, ms)).toBe(p); });
  it("lightens a slow device one step at a time, and skips one when it is far too slow", () => { expect(nextPace(0, 40)).toBe(1); expect(nextPace(1, 40)).toBe(2); expect(nextPace(0, 200)).toBe(2); });
  it("drops the 3D only when the lightened scene still stutters", () => { expect(nextPace(2, 40)).toBe(2); expect(nextPace(2, 90)).toBe(3); expect(nextPace(3, 7)).toBe(3); });
  it("ignores a single long frame", () => expect(median([16, 16, 900, 17, 16])).toBe(16));
});
describe("words that stay whole on the home page", () => {
  it("keeps VIT-AP and a weight on one line and leaves links, tags and attributes alone", () => {
    expect(keepWhole('<p title="VIT-AP">At VIT-AP, <b>VIT-AP</b></p>')).toBe('<p title="VIT-AP">At <span class="vx-nb">VIT-AP</span>, <b><span class="vx-nb">VIT-AP</span></b></p>');
    expect(keepWhole("<li>Power Lifting 59-64 kg</li>")).toBe('<li>Power Lifting <span class="vx-nb">59-64 kg</span></li>'); expect(keepWhole('<a href="/x">VIT-AP University</a>')).toBe('<a href="/x">VIT-AP University</a>');
    expect(keepWhole('<a href="mailto:a@b.in">a@b.in</a>')).toBe('<a href="mailto:a@b.in">a@<wbr>b.in</a>');
  });
});
describe("Google sign-in", () => {
  it("accepts only the two campus domains, exactly", () => {
    for (const e of ["a@vitap.ac.in", "A.B@VITAPSTUDENT.ac.in "]) expect(isCampusEmail(e), e).toBe(true);
    for (const e of ["a@gmail.com", "a@vit.ac.in", "a@evilvitap.ac.in", "a@x.vitap.ac.in", "a@vitap.ac.in.evil.com", "a@evil.com@vitap.ac.in", "@vitap.ac.in", "", null, undefined]) expect(isCampusEmail(e), String(e)).toBe(false);
  });
});
describe("event cards", () => {
  it("puts the events of one name on one card", () => {
    for (const [title, name, which] of [["Cricket (Men)", "Cricket", "Men"], ["Badminton Doubles (Women)", "Badminton", "Doubles, Women"], ["Power Lifting over 85 kg (Men)", "Power Lifting", "Over 85 kg, Men"], ["Power Lifting 59-64 kg (Men)", "Power Lifting", "59-64 kg, Men"], ["4 x 100 m Relay (Men)", "4 x 100 m Relay", "Men"], ["100 Metres (Women)", "100 Metres", "Women"], ["Battle of Bands (Classic)", "Battle of Bands", "Classic"], ["Nukkad Natak", "Nukkad Natak", ""], ["Singles", "Singles", ""]]) expect(splitTitle(title!)).toEqual({ name, which });
    const e = (title: string, category_id = "a") => ({ title, category_id }) as Parameters<typeof toCards>[0][number], cards = toCards([e("Chess (Men)"), e("Kabaddi (Men)"), e("Chess (Women)"), e("Chess (Men)", "b")]);
    expect(cards.map((c) => [c.name, c.category, c.events.length])).toEqual([["Chess", "a", 2], ["Kabaddi", "a", 1], ["Chess", "b", 1]]); expect([shared([1, 1]), shared([1, 2])]).toEqual([1, undefined]);
  });
  it("draws every cultural event, and an empty stage for one it does not know", () => {
    expect(["Classical Dance Battle", "Western Dance Battle", "Classical Group Battle", "Western Group Battle", "Classical Rhythm Battle", "Western Rhythm Battle", "Battle of Bands", "A Cappella Battle Arena", "V-Glam Boys", "V-Glam Girls", "V-Glam Designers", "Stand-Up Comedy", "Nukkad Natak", "Treasure hunt"].map((t) => artFor(t, "cultural_prime"))).toEqual(["classicaldance", "westerndance", "classicalgroup", "westerngroup", "classicalmusic", "westernmusic", "band", "acappella", "glamboys", "glamgirls", "designers", "standup", "nukkad", "stage"]);
    expect(artFor("Battle of Bands", "sports")).toBe("torch");
  });
});
