// Saves every uploaded picture of a Supabase project in one encrypted file. Only reads. Asks for the project's secret key without showing it, and keeps it nowhere.
//   node --env-file=.env.supabase scripts/pictures-save.mjs FILE PASSPHRASE_FILE
import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { createClient } from "@supabase/supabase-js";
import { connect } from "./connect.mjs";
import { seal, unseal } from "./lib-backup.mjs";
import { collect } from "./lib-pictures.mjs";
const [file, passFile] = process.argv.slice(2), url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!file || !passFile || !url) throw new Error("Usage: pictures-save.mjs FILE PASSPHRASE_FILE with NEXT_PUBLIC_SUPABASE_URL and DATABASE_URL set");
const pass = readFileSync(passFile, "utf8").trim();
const rl = createInterface({ input: process.stdin, output: new Writable({ write: (_c, _e, done) => done() }), terminal: Boolean(process.stdin.isTTY) });
process.stdout.write("Paste the Supabase SECRET key (it stays hidden), then press Enter: ");
const key = (await new Promise((ok) => rl.question("", ok))).trim(); rl.close(); console.log();
if (!/^(sb_secret_|eyJ)/.test(key)) { console.error("That is not a secret key: it starts with sb_secret_. Nothing was done."); process.exit(1); }
const sql = connect(); let list;
try { list = await sql.begin("read only", (t) => t`select name, (metadata->>'size')::int as bytes, bucket_id as bucket from storage.objects where bucket_id in ('vault','media') order by name`); } finally { await sql.end(); }
const store = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).storage, where = new Map(list.map((f) => [f.name, f.bucket]));
try {
  const found = await collect(list, async (name) => { const { data, error } = await store.from(where.get(name)).download(name); if (error) throw new Error(`Supabase did not hand a picture out: ${error.message}`); return Buffer.from(await data.arrayBuffer()); });
  writeFileSync(file, seal(found, pass)); if (unseal(readFileSync(file), pass).pictures.length !== list.length) throw new Error("The file could not be read back");
  console.log(`Saved: ${list.length} pictures, all whole. The key was not kept.`);
} catch (e) { console.error("Not saved.", e.message); process.exitCode = 1; }
