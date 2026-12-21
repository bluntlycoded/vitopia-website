// Creates .env.local with random credentials for the local backend. Safe to re-run: it never overwrites.
import { existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

if (existsSync(".env.local")) {
  console.log(".env.local already exists. Leaving it alone.");
} else {
  writeFileSync(".env.local", [
    "VITOPIA_BACKEND=local",
    "NEXT_PUBLIC_SITE_URL=http://localhost:3000",
    "LOCAL_DATA_DIR=.data",
    `LOCAL_AUTH_SECRET=${randomBytes(32).toString("hex")}`,
    `LOCAL_ADMIN_PASSWORD=${randomBytes(9).toString("base64url")}`,
    "",
  ].join("\n"));
  console.log("Wrote .env.local. Sign in at /admin with super@vitopia.test and the LOCAL_ADMIN_PASSWORD in that file.");
}
