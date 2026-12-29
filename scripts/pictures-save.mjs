// Saves every uploaded picture of a Supabase project in one encrypted file. Only reads. Takes the project's secret key from the clipboard, or typed in, without showing it, and keeps it nowhere.
//   node --env-file=.env.supabase scripts/pictures-save.mjs FILE PASSPHRASE_FILE
import { spawnSync } from "node:child_process";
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
const ask = (text) => new Promise((ok) => { // a key that was copied over two lines arrives in pieces, so this waits a moment for the rest
  const rl = createInterface({ input: process.stdin, output: new Writable({ write: (_c, _e, done) => done() }), terminal: Boolean(process.stdin.isTTY) }), parts = []; let t;
  const end = () => { clearTimeout(t); rl.removeAllListeners("close"); const rest = rl.line ?? ""; rl.close(); console.log(); ok([...parts, rest].join("").replace(/\s+/g, "")); };
  process.stdout.write(text); rl.on("line", (v) => { parts.push(v); clearTimeout(t); t = setTimeout(end, 700); }); rl.on("close", end);
});
/** What was last copied on Windows. */
const copied = () => (process.platform === "win32" ? spawnSync("powershell.exe", ["-NoProfile", "-Command", "Get-Clipboard -Raw"], { encoding: "utf8" }).stdout ?? "" : "").replace(/\s+/g, "");
const open = (key) => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }).storage;
/** What is wrong with a key, in words, without ever showing it. Null when it opens the picture folders. */
async function wrong(key) {
  if (!key) return "Nothing arrived. Copy the key again.";
  if (key.startsWith("sb_publishable_")) return "That is the PUBLISHABLE key. The one needed is further down, under Secret keys.";
  if (/[^\x21-\x7e]|\*{3}|\.{3}/.test(key)) return "That is the hidden version of the key, with dots in it. Click the eye, then the copy button.";
  if (!/^(sb_secret_|eyJ)/.test(key)) return "That is not the secret key: it starts with sb_secret_.";
  const { data, error } = await open(key).listBuckets();
  return !error && data.some((b) => b.name === "vault") ? null : `Supabase does not know this key (${key.length} characters arrived). It is cut short, or from another project. This project is ${new URL(url).hostname.split(".")[0]}.`;
}
let key, no; for (let i = 0; i < 5; i++) { key = (await ask("Copy the Supabase SECRET key on its page. Then click here and only press ENTER: ")) || copied(); no = await wrong(key); if (!no) break; console.log(no); }
if (no) { console.error("Nothing was saved."); process.exit(1); }
console.log("The key works. Reading the pictures...");
const sql = connect(); let list;
try { list = await sql.begin("read only", (t) => t`select name, (metadata->>'size')::int as bytes, bucket_id as bucket from storage.objects where bucket_id in ('vault','media') order by name`); } finally { await sql.end(); }
const store = open(key), where = new Map(list.map((f) => [f.name, f.bucket]));
try {
  const found = await collect(list, async (name) => { const { data, error } = await store.from(where.get(name)).download(name); if (error) throw new Error(`Supabase did not hand a picture out: ${error.message}`); return Buffer.from(await data.arrayBuffer()); });
  writeFileSync(file, seal(found, pass)); if (unseal(readFileSync(file), pass).pictures.length !== list.length) throw new Error("The file could not be read back");
  console.log(`Saved: ${list.length} pictures, all whole. The key was not kept.`);
} catch (e) { console.error("Not saved.", e.message); process.exitCode = 1; }
