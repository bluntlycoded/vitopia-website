// Asks for the Supabase database password without showing it, saves it in .env.supabase and tests the connection.
// Usage: node scripts/set-db-password.mjs [.env.trial]
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { connect } from "./connect.mjs";
const file = process.argv[2] === ".env.trial" ? ".env.trial" : ".env.supabase", line = /^(DATABASE_URL=postgresql:\/\/[^:\s]+:)(.*)(@[^@\s]+)$/m;
const text = readFileSync(file, "utf8");
if (!line.test(text)) throw new Error(`No DATABASE_URL line found in ${file}`);
const rl = createInterface({ input: process.stdin, output: new Writable({ write: (_c, _e, done) => done() }), terminal: Boolean(process.stdin.isTTY) });
process.stdout.write("Paste the Supabase database password (it stays hidden), then press Enter: ");
const password = (await new Promise((ok) => rl.question("", ok))).trim();
rl.close(); console.log();
if (!password) { console.error("Nothing was entered, so nothing was changed."); process.exit(1); }
const next = text.replace(line, (_, a, _old, c) => a + encodeURIComponent(password) + c);
const sql = connect(next.match(/^DATABASE_URL=(.*)$/m)[1].trim());
try { await sql`select 1`; writeFileSync(file, next); console.log("Connected. The password is saved in", file); }
catch (e) { console.error("Not saved. Supabase answered:", e.message); process.exitCode = 1; }
finally { await sql.end(); }
