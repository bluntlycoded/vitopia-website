// Starts the production build on port 3100 with an empty throwaway database in .data-e2e.
import { existsSync, rmSync } from "node:fs";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
if (!existsSync(".next/BUILD_ID")) { console.error("Run npm run build first."); process.exit(1); }
rmSync(resolve(".data-e2e"), { recursive: true, force: true });
const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3100"], { stdio: "inherit", env: { ...process.env, VITOPIA_BACKEND: "local", LOCAL_DATA_DIR: ".data-e2e", SITE_URL: "http://localhost:3100", PORTAL_URL: "", VOTE_URL: "", TEST_SIGN_IN: "1", VOTE_SECRET: "", AUTH_SECRET: "", VOTE_GOOGLE_CLIENT_ID: "tests.apps.googleusercontent.com" } });
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => child.kill(s));
child.on("exit", (c) => process.exit(c ?? 0));
