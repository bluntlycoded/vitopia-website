// Run by the owner: node --env-file=.env.supabase scripts/backup-secrets.mjs
// Makes the read-only sign-in of supabase/backup_reader.sql with a new random password, tries it, and puts the two values for GitHub on the
// clipboard one after the other. Shows and saves neither. Running it again gives the sign-in a new password: then replace the secret as well.
import { createHash, createHmac, pbkdf2Sync, randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { connect } from "./connect.mjs";
import { databaseAddress } from "./db-tls.mjs";

/** What Postgres itself would keep for a password. Sending this instead means the password is in no database log. */
export function scram(password, salt = randomBytes(16), rounds = 4096) {
  const salted = pbkdf2Sync(password, salt, rounds, 32, "sha256"), mac = (t) => createHmac("sha256", salted).update(t).digest();
  return `SCRAM-SHA-256$${rounds}:${salt.toString("base64")}$${createHash("sha256").update(mac("Client Key")).digest("base64")}:${mac("Server Key").toString("base64")}`;
}
export function statements(hash, exists) {
  const all = readFileSync(new URL("../supabase/backup_reader.sql", import.meta.url), "utf8").replace(/^--.*$/gm, "").replace("PUT-A-NEW-RANDOM-PASSWORD-HERE", () => hash);
  return exists ? all.replace("create role backup_reader", "alter role backup_reader") : all;
}
const copy = (text) => { if (spawnSync("clip", { input: text }).status !== 0) throw new Error("The clipboard did not take it"); };

if (process.argv[1]?.endsWith("backup-secrets.mjs")) {
  const pass = process.env.BACKUP_PASSPHRASE; if (!pass || pass.length < 20) throw new Error("BACKUP_PASSPHRASE is missing in .env.supabase");
  const password = randomBytes(24).toString("hex"), at = new URL(databaseAddress(process.env.DATABASE_URL));
  const owner = connect();
  try {
    const [{ there }] = await owner.unsafe("select exists (select from pg_roles where rolname = 'backup_reader') as there");
    await owner.begin((t) => t.unsafe(statements(scram(password), there)));
  } finally { await owner.end(); }
  at.username = at.username.replace(/^[^.]+/, "backup_reader"); at.password = password;
  console.log("1. The read-only sign-in is made. Trying it...");
  for (let i = 1; ; i++) {
    const reader = connect(at.href);
    try { await reader.unsafe("select count(*) from app.audit_trail"); break; }
    catch (e) { if (i === 6) throw new Error(`The new sign-in does not work yet: ${e.message}`, { cause: e }); await new Promise((r) => setTimeout(r, 5000)); }
    finally { await reader.end({ timeout: 2 }); }
  }
  console.log("   It works.\n");
  const ask = createInterface({ input: process.stdin, output: process.stdout });
  copy(at.href);
  console.log("2. The FIRST value is copied. On GitHub:\n   Name:   BACKUP_DATABASE_URL\n   Secret: click in the box and press Ctrl+V\n   Then press Add secret.");
  await ask.question("   When it is saved, press Enter here. ");
  copy(pass);
  console.log("\n3. The SECOND value is copied. On GitHub press New repository secret again:\n   Name:   BACKUP_PASSPHRASE\n   Secret: click in the box and press Ctrl+V\n   Then press Add secret. Save the same value in your password manager too.");
  await ask.question("   When it is saved, press Enter here. ");
  copy(" "); ask.close(); console.log("\nDone. The clipboard is empty again.");
}
