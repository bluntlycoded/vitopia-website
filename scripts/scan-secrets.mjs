// Looks for passwords and keys in everything git keeps, and in the built browser files. Run by GitHub on every push. Never prints what it finds, only where.
// node scripts/scan-secrets.mjs            files as they are now
// node scripts/scan-secrets.mjs --history  every line ever added as well
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
const git = (...a) => execFileSync("git", a, { maxBuffer: 1 << 30 }).toString("utf8");
const RULES = {
  "Supabase secret key": /sb_secret_[A-Za-z0-9_-]{16,}/, "signed token (JWT)": /eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{20,}/, "Supabase access token": /sbp_[a-f0-9]{40}/,
  "Google client secret": /GOCSPX-[A-Za-z0-9_-]{20,}/, "Google API key": /AIza[0-9A-Za-z_-]{35}/, "AWS key": /\b(AKIA|ASIA)[0-9A-Z]{16}\b/, "GitHub token": /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})/,
  "private key": /-----BEGIN (RSA |EC |OPENSSH |PGP )?PRIVATE KEY/, "Slack token": /xox[abprs]-[A-Za-z0-9-]{20,}/, "Slack webhook": /hooks\.slack\.com\/services\/T[A-Z0-9]+\/B/, "Stripe key": /\b[sr]k_live_[A-Za-z0-9]{20,}/,
  "Turnstile secret": /\b0x4[A-Za-z0-9_-]{30,}/, "database address with a password": /postgres(ql)?:\/\/[^:\s"'`$<{]+:(?!(password|postgres|PASSWORD|YOUR|\[|\$|<))[^@\s"'`$<{]{6,}@/,
  "secret setting with a value": /^\s*(export\s+)?(SUPABASE_SECRET_KEY|DATABASE_URL|VOTE_SECRET|AUTH_SECRET|TURNSTILE_SECRET_KEY|DIGILOCKER_CLIENT_SECRET|LOCAL_AUTH_SECRET|LOCAL_ADMIN_PASSWORD)=(?!\s*(#|$|"|'|\$))\S{8,}/,
};
const found = [], look = (text, where) => text.split("\n").forEach((l, i) => { if (l.length < 20_000) for (const [what, r] of Object.entries(RULES)) if (r.test(l)) found.push(`${what}: ${where(i + 1)}`); });
/** The hosting service builds from a copy without git: then every file that is there, apart from packages and results. */
const all = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => { const p = d === "." ? e.name : `${d}/${e.name}`; return e.isDirectory() ? (/^(node_modules|\.git|\.next.*|\.data.*|\.vercel|\.amplify|test-results|proposals)$/.test(e.name) ? [] : all(p)) : e.isFile() && !/^\.env\.(local|supabase)$|^\.env$/.test(e.name) ? [p] : []; });
let files; try { files = execFileSync("git", ["ls-files", "-z"], { maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }).toString("utf8").split("\0").filter(Boolean); } catch { files = all("."); }
for (const f of files) {
  if (/(^|\/)\.env(\.|$)/.test(f) && !/\.env\.(example|production)$/.test(f)) found.push(`settings file in git: ${f}`);
  if (/\.(pem|p12|pfx|key|jks|keystore)$/i.test(f)) found.push(`key file in git: ${f}`);
  if (!existsSync(f) || f === "package-lock.json") continue; const b = readFileSync(f); if (!b.subarray(0, 4000).includes(0)) look(b.toString("utf8"), (n) => `${f}:${n}`);
}
// only these names may have a value in the file that is on GitHub
const PUBLIC = ["SITE_URL", "PORTAL_URL", "VOTE_URL", "VOTE_GOOGLE_CLIENT_ID", "TURNSTILE_SITE_KEY"];
for (const l of existsSync(".env.production") ? readFileSync(".env.production", "utf8").split("\n") : []) { const k = /^\s*([A-Z_0-9]+)=/.exec(l)?.[1]; if (k && !PUBLIC.includes(k)) found.push(`not an approved public setting: ${k} in .env.production`); }
let built = 0;
const walk = (d) => { for (const n of readdirSync(d)) { const p = `${d}/${n}`; if (statSync(p).isDirectory()) walk(p); else if (/\.(js|css|json|map|html)$/.test(n)) { built++; const t = readFileSync(p, "utf8"); for (const [what, r] of Object.entries(RULES)) if (r.test(t)) found.push(`${what}: ${p}`); if (/SUPABASE_SECRET_KEY|DATABASE_URL/.test(t)) found.push(`names a server setting: ${p}`); } } };
if (existsSync(".next/static")) walk(".next/static");
let lines = 0;
if (process.argv.includes("--history")) { let at = ""; for (const l of git("log", "--all", "-p", "--no-color", "--no-textconv", "--format=commit %H", "--", ".", ":!package-lock.json").split("\n")) { if (l.startsWith("commit ")) at = l.slice(7, 15); else if (l.startsWith("+") && !l.startsWith("+++")) { lines++; look(l.slice(1), () => `history, commit ${at}`); } } }
console.log(`${files.length} files, ${built} built browser files${lines ? `, ${lines} lines of history` : ""}: ${found.length ? "PROBLEMS" : "nothing found"}`);
for (const f of new Set(found)) console.log(` - ${f}`);
process.exitCode = found.length ? 1 : 0;
