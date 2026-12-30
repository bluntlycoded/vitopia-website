import { describe, expect, it } from "vitest";
import { MENU_FIELDS } from "@/lib/admin/resources";
import { menuSchema, SETTINGS } from "@/lib/content/settings";
import { MENU_PAGES, menus, NAV_MAIN, NAV_MENU, NAV_MORE } from "@/lib/navigation";

describe("the menus and their switches", () => {
  it("has one switch for each page, all of them on to begin with", () => {
    expect(new Set(MENU_PAGES.map((p) => p.href)).size).toBe(MENU_PAGES.length);
    expect(MENU_FIELDS.map((f) => f.name)).toEqual(MENU_PAGES.map((p) => p.key));
    expect(Object.values(menuSchema.parse({})).every(Boolean)).toBe(true);
    expect(SETTINGS.menu.safeParse({ gallery: "no" }).success).toBe(false);
    expect(menuSchema.parse({ gallery: false, "/evil": false })).not.toHaveProperty("/evil");
  });
  it("changes nothing while all are on", () => { const m = menus([]); expect([m.main, m.menu, m.more]).toEqual([NAV_MAIN, NAV_MENU, NAV_MORE]); });
  it("leaves a page out of every menu, and a heading with nothing under it too", () => {
    const m = menus(["/team", "/sports", "/accommodation", "/transportation", "/campus-map"]), all = [...m.main, ...m.menu, ...m.more.flatMap((g) => g.items)].map((n) => n.href);
    for (const h of ["/team", "/sports", "/accommodation"]) expect(all).not.toContain(h);
    expect(m.more.map((g) => g.title)).toEqual(["Take part", "VITopia"]); expect(all).toContain("/culturals"); expect(m.on({ href: "/registration" })).toBe(true);
  });
});
