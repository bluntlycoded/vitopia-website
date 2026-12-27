// A controlled load test with made-up visitors. It refuses the live website: only this computer, or an address with test, staging or preview in it AND --i-may.
// node scripts/load-test.mjs http://localhost:3200 [visitors=50] [seconds=20]
const [base = "http://localhost:3200", people = "50", seconds = "20"] = process.argv.slice(2).filter((a) => !a.startsWith("--")), host = new URL(base).hostname;
const here = ["localhost", "127.0.0.1"].includes(host); if (!here && !(process.argv.includes("--i-may") && /(^|[.-])(staging|preview|loadtest)([.-]|$)/.test(host))) { console.error("Only on this computer or on a staging address of your own."); process.exit(1); }
const PATHS = ["/", "/vx-home", "/schedule", "/sports", "/culturals", "/pro-shows", "/merchvoting", "/merchvoting/board.json", "/merchvoting/me", "/robots.txt"], end = Date.now() + Number(seconds) * 1000, took = Object.fromEntries(PATHS.map((p) => [p, []])), codes = {};
let i = 0;
await Promise.all(Array.from({ length: Number(people) }, async () => { while (Date.now() < end) { const p = PATHS[i++ % PATHS.length], t = performance.now(); try { const r = await fetch(base + p, { signal: AbortSignal.timeout(30_000) }); await r.arrayBuffer(); codes[r.status] = (codes[r.status] ?? 0) + 1; took[p].push(performance.now() - t); } catch { codes.failed = (codes.failed ?? 0) + 1; } } }));
const at = (l, q) => { const s = [...l].sort((a, b) => a - b); return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0); }, every = Object.values(took).flat();
console.log(`${people} visitors at once for ${seconds} s on ${host}: ${every.length} answers, ${Math.round(every.length / Number(seconds))} a second. Codes ${JSON.stringify(codes)}. Middle ${at(every, .5)} ms, 95% within ${at(every, .95)} ms, 99% within ${at(every, .99)} ms`);
for (const p of PATHS) console.log(`  ${p}: ${took[p].length}, middle ${at(took[p], .5)} ms, 95% ${at(took[p], .95)} ms`);
