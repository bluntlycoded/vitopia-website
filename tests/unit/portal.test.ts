import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { at, insidePortal, isPortalOnly, portalPath, portalUrl } from "@/lib/portal";
beforeEach(() => { vi.stubEnv("VITOPIA_BACKEND", "supabase"); vi.stubEnv("SITE_URL", "https://fest.test"); vi.stubEnv("PORTAL_URL", ""); });
afterEach(() => vi.unstubAllEnvs());
it("does not exist in production until it has an address", () => {
  expect(portalUrl()).toBeNull(); expect(insidePortal("fest.test", "/")).toBeNull(); expect(insidePortal("fest.test", "/portal")).toBeNull();
  for (const bad of ["not a url", "javascript:alert(1)", "https://fest.test/a b", "https://fest.test/a.b"]) { vi.stubEnv("PORTAL_URL", bad); expect(portalUrl()).toBeNull(); }
});
it("can have a domain of its own", () => {
  vi.stubEnv("PORTAL_URL", "https://sports.fest.test/"); expect(portalUrl()).toBe("https://sports.fest.test"); expect([at("/"), at("/me")]).toEqual(["/", "/me"]);
  expect([insidePortal("SPORTS.fest.test", "/"), insidePortal("sports.fest.test", "/staff/scan")]).toEqual(["/", "/staff/scan"]);
  for (const h of ["fest.test", "evil-sports.fest.test", "sports.fest.test.evil.test", "", null]) expect(insidePortal(h, "/me")).toBeNull();
});
it("can be a page address on the main website", () => {
  vi.stubEnv("PORTAL_URL", "https://fest.test/private-name/"); expect(portalUrl()).toBe("https://fest.test/private-name"); expect([at("/"), at("/me"), at("/staff/login?scan")]).toEqual(["/private-name", "/private-name/me", "/private-name/staff/login?scan"]);
  expect([insidePortal("fest.test", "/private-name"), insidePortal("fest.test", "/private-name/me")]).toEqual(["/", "/me"]);
  for (const p of ["/", "/me", "/staff", "/private-names", "/x/private-name", "/vitapadmins"]) expect(insidePortal("fest.test", p)).toBeNull();
  expect(insidePortal("other.test", "/private-name")).toBeNull();
});
it("has a default address on a developer's computer", () => { vi.stubEnv("VITOPIA_BACKEND", "local"); vi.stubEnv("SITE_URL", "http://localhost:3200"); expect(portalUrl()).toBe("http://localhost:3200/sportsportal"); });
it("maps its addresses and nothing else", () => { expect([portalPath("/"), portalPath("/me"), portalPath("/vitapadmins"), portalPath("/api/digilocker/start"), portalPath("/api/view")]).toEqual(["/portal", "/portal/me", "/portal/vitapadmins", "/api/digilocker/start", "/portal/api/view"]); expect([isPortalOnly("/portal"), isPortalOnly("/portal/staff"), isPortalOnly("/api/digilocker/callback"), isPortalOnly("/portals"), isPortalOnly("/sports")]).toEqual([true, true, true, false, false]); });
