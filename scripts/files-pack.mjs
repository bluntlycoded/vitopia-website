// Packs the website's pictures and 3D parts for the Cloudflare Pages project that serves them (src/lib/files.ts).
//   node scripts/files-pack.mjs <empty folder>
// Upload that folder, or a zip of it, in Cloudflare: Workers & Pages, the project, Create deployment. Only files from public/ go in, which anyone can see already.
import fs from "node:fs";
import path from "node:path";

const out = process.argv[2]; if (!out) { console.error("Name an empty folder to pack into."); process.exit(1); }
if (fs.existsSync(out) && fs.readdirSync(out).length) { console.error("That folder is not empty."); process.exit(1); }
for (const dir of ["art", "campus3d"]) fs.cpSync(path.join("public", dir), path.join(out, dir), { recursive: true });
// anyone's page may show them (the 3D and the shirts read them as data); phones keep them; search engines leave them out, as they do the website
fs.writeFileSync(path.join(out, "_headers"), `/*
  Access-Control-Allow-Origin: *
  Cross-Origin-Resource-Policy: cross-origin
  X-Content-Type-Options: nosniff
  X-Robots-Tag: noindex, nofollow
  Cache-Control: public, max-age=604800, stale-while-revalidate=2592000
`);
fs.writeFileSync(path.join(out, "robots.txt"), "User-agent: *\nDisallow: /\n");
const all = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => fs.statSync(path.join(f.parentPath, f.name)).size);
if (Math.max(...all) > 25 * 1024 * 1024) { console.error("Cloudflare takes files up to 25 MB."); process.exit(1); }
console.log(`${all.length} files, ${(all.reduce((a, b) => a + b, 0) / 1048576).toFixed(1)} MB in ${out}`);
