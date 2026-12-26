// An encrypted copy of the database. It holds personal data, so the file is worth nothing without BACKUP_PASSPHRASE (20 characters or more).
// Keep the passphrase in the university's password manager, not beside the file. Pictures are not in it: see INCIDENT_RESPONSE_PLAN.md.
// node --env-file=.env.supabase scripts/backup.mjs save    vitopia.backup
// node --env-file=.env.supabase scripts/backup.mjs look    vitopia.backup   what is in it, by count
// node --env-file=.env.restore  scripts/backup.mjs restore vitopia.backup   into an EMPTY project that has the same migrations
import { readFileSync, writeFileSync } from "node:fs";
import postgres from "postgres";
import { dump, restore, seal, unseal } from "./lib-backup.mjs";
const [what, file] = process.argv.slice(2), pass = process.env.BACKUP_PASSPHRASE;
if (!["save", "look", "restore"].includes(what) || !file) { console.error("save | look | restore, then a file"); process.exit(1); }
const list = (d) => { for (const [t, { rows }] of Object.entries(d.tables)) if (rows.length) console.log(`  ${t}: ${rows.length}`); };
if (what === "look") { const d = unseal(readFileSync(file), pass); console.log(`Made ${d.made}`); list(d); }
else {
  seal({}, pass); // says at once if the passphrase is too short
  const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 });
  try {
    if (what === "save") { const d = await sql.begin("isolation level repeatable read read only", (t) => dump((s, p = []) => t.unsafe(s, p))); writeFileSync(file, seal(d, pass), { flag: "wx" }); if (JSON.stringify(unseal(readFileSync(file), pass)) !== JSON.stringify(d)) throw new Error("The file does not read back"); console.log("Saved, and read back."); list(d); }
    else { const d = unseal(readFileSync(file), pass), n = await sql.begin((t) => restore((s, p = []) => t.unsafe(s, p), d)); const off = Object.keys(n).filter((t) => n[t] !== d.tables[t].rows.length); console.log(off.length ? `COUNTS DIFFER: ${off.join(", ")}` : "Restored. Every table has as many rows as the backup."); process.exitCode = off.length ? 1 : 0; }
  } finally { await sql.end(); }
}
