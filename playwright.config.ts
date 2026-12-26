import { defineConfig } from "@playwright/test";
const port = 3100;
// Tests run against the production build with their own throwaway database, never the one in .data.
export default defineConfig({
  testDir: "tests/e2e", timeout: 60_000, workers: 4, fullyParallel: true, reporter: [["list"]],
  use: { actionTimeout: 15_000, baseURL: `http://localhost:${port}`, channel: process.env.PW_CHANNEL ?? "msedge", trace: "retain-on-failure", ...(process.env.PW_NO_GPU && { launchOptions: { args: ["--disable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } }) },
  projects: [
    { name: "setup", testMatch: "setup.ts" },
    { name: "public", testMatch: "public.spec.ts", dependencies: ["setup"] },
    { name: "live", testMatch: "live.spec.ts", dependencies: ["setup"], fullyParallel: false },
    // Runs last: it adds 2027 sports, which changes what the other tests expect to see.
    { name: "sports", testMatch: "sports.spec.ts", dependencies: ["public", "live"], fullyParallel: false },
    { name: "vote", testMatch: "vote.spec.ts", dependencies: ["sports"], fullyParallel: false },
    { name: "security", testMatch: "security.spec.ts", dependencies: process.env.ONLY_SECURITY ? ["setup"] : ["vote"], fullyParallel: false }, // adds designs and a vote of its own
  ],
  webServer: { command: "node scripts/e2e-server.mjs", port, reuseExistingServer: false, timeout: 60_000 },
});
