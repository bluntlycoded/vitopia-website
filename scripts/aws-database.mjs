// Prepares an EMPTY PostgreSQL database on AWS (RDS or Aurora), and brings it up to date later. Doing it again does no harm.
// DATABASE_ADMIN_URL is the address with the database's own master user. Keep it off the website: the website gets a login of its own that can do far less.
//   node --env-file=.env.aws-admin scripts/aws-database.mjs [--seed]       tables, rules and accounts; --seed also loads the past editions
//   node --env-file=.env.aws-admin scripts/aws-database.mjs --password     gives the website's login a new password and writes its address to .env.aws
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { connect } from "./connect.mjs";
import { databaseAddress } from "./db-tls.mjs";
const admin = process.env.DATABASE_ADMIN_URL;
if (!admin) throw new Error("Set DATABASE_ADMIN_URL first");
const run = async (file) => { const sql = connect(admin, { onnotice: () => {} }); try { await sql.begin((t) => t.unsafe(readFileSync(`supabase/aws/${file}`, "utf8"))); console.log("done ", file); } finally { await sql.end(); } };
if (process.argv.includes("--password")) {
  const password = randomBytes(30).toString("base64url"), sql = connect(admin); // letters, digits, - and _ only, so it is safe inside the statement and the address
  try { await sql.unsafe(`alter role website password '${password}'`); } finally { await sql.end(); }
  const url = new URL(databaseAddress(admin)); url.username = "website"; url.password = password;
  writeFileSync(".env.aws", `VITOPIA_BACKEND=aws\nDATABASE_URL=${url.href}\n`, { mode: 0o600 });
  console.log("Written to .env.aws, which git ignores. The website needs this DATABASE_URL; the old password no longer works.");
} else {
  await run("00_base.sql");
  const r = spawnSync(process.execPath, ["scripts/migrate.mjs", ...process.argv.slice(2).filter((a) => a === "--seed")], { stdio: "inherit", env: { ...process.env, DATABASE_URL: admin } });
  if (r.status) process.exit(r.status);
  await run("90_accounts.sql");
}
