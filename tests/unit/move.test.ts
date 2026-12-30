import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { clientIp } from "@/lib/auth/rate-limit";
import { testAddress } from "@/lib/csp";
import { olderSite } from "@/lib/env";
import { insidePortal, portalUrl } from "@/lib/portal";
import { insideVote, voteUrl } from "@/lib/vote/address";
beforeEach(() => { for (const k of ["VERCEL", "TRUSTED_PROXIES", "VERCEL_PROJECT_PRODUCTION_URL"]) vi.stubEnv(k, ""); vi.stubEnv("VITOPIA_BACKEND", "supabase"); vi.stubEnv("PORTAL_URL", "/private-name"); vi.stubEnv("VOTE_URL", "/merchvoting"); });
afterEach(() => vi.unstubAllEnvs());
it("one setting moves the website with its portal and its vote", () => {
  for (const host of ["vitopia.vitap.ac.in", "main.d1abc.amplifyapp.com"]) {
    vi.stubEnv("SITE_URL", `https://${host}/`); expect([portalUrl(), voteUrl()]).toEqual([`https://${host}/private-name`, `https://${host}/merchvoting`]);
    expect([insidePortal(host, "/private-name/me"), insideVote(host, "/merchvoting")]).toEqual(["/me", "/"]); expect([insidePortal("other.test", "/private-name"), insideVote("other.test", "/merchvoting")]).toEqual([null, null]);
  }
  vi.stubEnv("SITE_URL", ""); expect([portalUrl(), voteUrl()]).toEqual([null, null]); vi.stubEnv("SITE_URL", "https://fest.test"); vi.stubEnv("VOTE_URL", "//evil.test/x"); expect(voteUrl()).toBeNull();
});
it("keeps a trial address out of search engines, and the real one until it may be found", () => {
  expect(["main.d1abc.amplifyapp.com", "x.vercel.app", "vitopia27webtest.protryx.com", "vitopia-test.amplify.app", "vitopia.vitap.ac.in", "VITopia.vitap.ac.in:443"].map(testAddress)).toEqual([true, true, true, true, true, true]); expect(["events.vitap.ac.in", "vitap.ac.in"].map(testAddress)).toEqual([false, false]); // on launch day: vitopia.vitap.ac.in moves to this line
});
it("reads the visitor's address from the end of the list, never from the part a visitor can make up", () => {
  const h = new Headers({ "x-forwarded-for": "6.6.6.6, 203.0.113.9, 10.0.0.1" }); expect(clientIp(h)).toBe("10.0.0.1");
  vi.stubEnv("TRUSTED_PROXIES", "2"); expect(clientIp(h)).toBe("203.0.113.9"); expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.9" }))).toBe("unknown");
  for (const bad of ["0", "-3", "x"]) { vi.stubEnv("TRUSTED_PROXIES", bad); expect(clientIp(h)).toBe("10.0.0.1"); }
});
it("links to an older festival's website only while it has an address of its own", () => {
  vi.stubEnv("SITE_URL", "https://vitopia.vitap.ac.in"); expect([olderSite("https://vitopia.vitap.ac.in/"), olderSite("https://vitopia-2023.pages.dev/"), olderSite(""), olderSite("nonsense")]).toEqual(["", "https://vitopia-2023.pages.dev/", "", ""]);
  vi.stubEnv("SITE_URL", "https://vitopia27webtest.protryx.com"); expect([olderSite("https://vitopia.vitap.ac.in/"), olderSite("https://vitopia-2023.pages.dev/")]).toEqual(["", "https://vitopia-2023.pages.dev/"]);
});
