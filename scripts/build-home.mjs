// Builds the home page kept in vendor/vitopia-home into files the website serves.
//   node scripts/build-home.mjs
// Writes public/vx/assets/* (its script, styles and fonts), src/themes/vx/markup.json (the parts around its <main>)
// and src/themes/vx/server/pages.mjs (its page builder, which the server runs with the dashboard's data). Run it again after changing anything in vendor/vitopia-home.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { build } from "vite";
import olderPhones from "./older-phones.cjs";
import filesHost from "./files-host.cjs";

const ROOT = path.resolve("vendor/vitopia-home"), OUT = fs.mkdtempSync(path.join(os.tmpdir(), "vx-")), PUB = path.resolve("public/vx");

// pictures come from the address in src/lib/files.json, when there is one
const files = () => ({ name: "files-host", enforce: "pre", transform: (code, id) => (id.replaceAll("\\", "/").includes("/vitopia-home/src/") && /\.(js|css)$/.test(id.split("?")[0]) ? { code: filesHost.withHost(code), map: null } : null), transformIndexHtml: { order: "pre", handler: (html) => filesHost.withHost(html) } });

// 1. the script and styles
await build({ root: ROOT, base: "/vx/", worker: { format: "es", plugins: () => [files()] }, plugins: [files()], logLevel: "warn", configFile: false, css: { postcss: { plugins: [olderPhones()] } }, build: { target: ["chrome99", "edge99", "firefox104", "safari15.4"], outDir: OUT, emptyOutDir: true, chunkSizeWarningLimit: 900 } });
fs.rmSync(PUB, { recursive: true, force: true });
fs.mkdirSync(PUB, { recursive: true });
fs.cpSync(path.join(OUT, "assets"), path.join(PUB, "assets"), { recursive: true });
const html = fs.readFileSync(path.join(OUT, "index.html"), "utf8");
const pick = (re) => { const m = re.exec(html); if (!m) throw new Error(`build-home: cannot find ${re}`); return m[1]; };
const js = pick(/<script type="module" crossorigin src="([^"]+)"/), css = pick(/<link rel="stylesheet" crossorigin href="([^"]+)"/);
const intro = fs.readdirSync(path.join(PUB, "assets")).find((f) => /^intro-.*\.js$/.test(f)); if (!intro) throw new Error("build-home: the drone show has no script of its own");
const body = pick(/<body>([\s\S]*)<\/body>/), MAIN = '<main id="page" tabindex="-1"></main>';
if (!body.includes(MAIN)) throw new Error("build-home: the page has no <main>");
// that site's pages which this website names differently (the same list as OURS in its main.js)
const OURS = { "/stage": "/culturals", "/vasudaikam": "/culturals", "/campus": "/campus-map", "/passes": "/registration", "/travel": "/transportation" };
const relink = (s) => s.replace(/href="(\/[a-z-]*)([?#][^"]*)?"/g, (all, p, rest = "") => (OURS[p] ? `href="${OURS[p]}${rest}"` : all));
const [before, after] = body.split(MAIN).map((s) => relink(s.trim()));

// 2. the page builder for the server (its pages are built per request, from the dashboard's data)
await build({ root: ROOT, configFile: false, plugins: [files()], logLevel: "warn", build: { ssr: "src/server.js", outDir: OUT + "-ssr", emptyOutDir: true, rollupOptions: { output: { entryFileNames: "pages.mjs", codeSplitting: false } } } });
fs.mkdirSync("src/themes/vx/server", { recursive: true });
fs.copyFileSync(path.join(OUT + "-ssr", "pages.mjs"), "src/themes/vx/server/pages.mjs");
// it must run without a browser
const { PAGES } = await import(new URL("file:///" + path.resolve("src/themes/vx/server/pages.mjs").replace(/\\/g, "/")).href + "?" + Date.now());
if (!PAGES.home().includes('class="guest')) throw new Error("build-home: the home page has no guest section");

fs.mkdirSync("src/themes/vx", { recursive: true });
fs.writeFileSync("src/themes/vx/markup.json", JSON.stringify({ js, css, intro: `/vx/assets/${intro}`, before, after }, null, 1) + "\n");
fs.rmSync(OUT, { recursive: true, force: true }); fs.rmSync(OUT + "-ssr", { recursive: true, force: true });
console.log(`home page built: ${js}, ${css}, server builder in src/themes/vx/server/pages.mjs`);
