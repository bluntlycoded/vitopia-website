import { defineConfig } from "@playwright/test";
const port = 3100, slow = !!process.env.CI; // GitHub's machines have few processors and no graphics card: fewer tests at once there, and more patience. What is expected stays the same
// Tests run against the production build with their own throwaway database, never the one in .data.
export default defineConfig({
  testDir: "tests/e2e", timeout: slow ? 120_000 : 60_000, expect: { timeout: slow ? 15_000 : 5_000 }, workers: slow ? 2 : 4, retries: slow ? 2 : 0, /* a test that slips there gets two more tries and is listed as "flaky"; a real fault fails all three */ fullyParallel: true, reporter: [["list"]],
  use: { actionTimeout: slow ? 30_000 : 15_000, baseURL: `http://localhost:${port}`, channel: process.env.PW_CHANNEL ?? "msedge", trace: "retain-on-failure", ...(process.env.PW_NO_GPU && { launchOptions: { args: ["--disable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } }) },
  projects: [
    { name: "setup", testMatch: "setup.ts" },
    ...(process.env.ENGINES ? [{ name: "engines", testMatch: "engines.spec.ts", dependencies: ["setup"], fullyParallel: false }] : []),
    { name: "public", testMatch: "public.spec.ts", dependencies: ["setup"] },
    { name: "live", testMatch: "live.spec.ts", dependencies: ["setup"], fullyParallel: false },
    // Runs last: it adds 2027 sports, which changes what the other tests expect to see.
    { name: "sports", testMatch: "sports.spec.ts", dependencies: ["public", "live"], fullyParallel: false },
    { name: "vote", testMatch: "vote.spec.ts", dependencies: ["sports"], fullyParallel: false },
    { name: "security", testMatch: "security.spec.ts", dependencies: process.env.ONLY_SECURITY ? ["setup"] : ["vote"], fullyParallel: false }, // adds designs and a vote of its own
  ],
  webServer: { command: "node scripts/e2e-server.mjs", port, reuseExistingServer: false, timeout: 60_000 },
});
