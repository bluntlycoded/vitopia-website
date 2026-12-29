// Loads the data of the Supabase website, from an encrypted file, into the AWS database that scripts/aws-database.mjs has prepared. All of it goes in, or nothing.
//   node --env-file=.env.aws-admin scripts/aws-load.mjs FILE            asks for the file's passphrase
//   node --env-file=.env.aws-admin scripts/aws-load.mjs FILE --try      the same, and takes everything back at the end
// A file with people's data in it also needs --database-is-closed: first take the database off the internet (DEPLOYMENT.md, "The test copy on Amplify").
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { connect } from "./connect.mjs";
import { holdsPeople, load } from "./lib-aws-load.mjs";
import { unseal } from "./lib-backup.mjs";
const [file, ...flags] = process.argv.slice(2), admin = process.env.DATABASE_ADMIN_URL;
if (!file || !admin) throw new Error("Usage: aws-load.mjs FILE [--try] [--database-is-closed] with DATABASE_ADMIN_URL set");
let pass = process.env.LOAD_PASSPHRASE; if (!pass) { const ask = createInterface({ input: process.stdin, output: process.stdout }); pass = (await ask.question("Passphrase of the file: ")).trim(); ask.close(); }
let data; try { data = unseal(readFileSync(file), pass); } catch (e) { console.error("The file could not be opened. Is the passphrase right?", e.message); process.exit(1); }
if (holdsPeople(data) && !flags.includes("--database-is-closed")) { console.error("This file holds students' and staff members' personal data. Close the database to the internet first (DEPLOYMENT.md), then add --database-is-closed. Nothing was changed."); process.exit(1); }
const sql = connect(admin, { onnotice: () => {} }), undo = new Error("undo"); let done;
try { await sql.begin(async (t) => { done = await load((s, p = []) => t.unsafe(s, p), data); if (flags.includes("--try")) throw undo; }); } catch (e) { if (e !== undo) { console.error("Nothing was changed:", e.message); process.exitCode = 1; done = null; } } finally { await sql.end(); }
if (done) { for (const [t, n] of Object.entries(done.tables)) if (n) console.log(String(n).padStart(6), t); console.log(flags.includes("--try") ? "It fits. Everything was taken back." : "Loaded."); if (done.tables["auth.users"]) console.log("People came without passwords and roles: a Super Admin gives them access again under Users."); }
