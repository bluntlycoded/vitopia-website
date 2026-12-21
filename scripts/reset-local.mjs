// Deletes the local PGlite database. It is rebuilt from migrations and seed on the next start.
import { rmSync, existsSync } from "node:fs";
import { resolve, sep } from "node:path";
const dir = resolve(process.env.LOCAL_DATA_DIR ?? ".data");
if (!dir.startsWith(process.cwd() + sep)) throw new Error("LOCAL_DATA_DIR must be inside the project");
if (existsSync(dir)) rmSync(dir, { recursive: true });
console.log("Local database removed. Start the app to rebuild it.");
