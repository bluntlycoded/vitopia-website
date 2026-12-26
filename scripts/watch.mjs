// Looks for signs of trouble in the database and ends with an error when there are any, so that a scheduled run on GitHub sends its owner an email.
// Reads only, and prints counts, never names. node --env-file=.env.supabase scripts/watch.mjs [minutes to look back, 200 unless said]
import { connect } from "./connect.mjs";
import { look } from "./lib-watch.mjs";
const minutes = Math.min(Math.max(Number(process.argv[2]) || 200, 5), 10_080), sql = connect();
try {
  const found = await sql.begin("read only", (t) => look((q, p = []) => t.unsafe(q, p), minutes));
  for (const f of found) console.log(process.env.GITHUB_ACTIONS ? `::${f.alarm ? "error" : "notice"}::${f.says}` : `${f.alarm ? "ALARM " : "      "}${f.says}`);
  if (!found.length) console.log(`Nothing unusual in the last ${minutes} minutes.`); process.exitCode = found.some((f) => f.alarm) ? 1 : 0;
} finally { await sql.end(); }
