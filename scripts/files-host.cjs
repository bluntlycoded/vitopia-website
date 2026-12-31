/* Puts the address in src/lib/files.json (see src/lib/files.ts) in front of the pictures in the home page's own code (scripts/build-home.mjs). The style sheets of the other pages keep theirs here: a background that cannot be reached has no second try. */
/* eslint-disable @typescript-eslint/no-require-imports -- the build reads it this way */
const fs = require("node:fs"), path = require("node:path");
const settings = () => JSON.parse(fs.readFileSync(path.join(process.cwd(), "src/lib/files.json"), "utf8"));
/** Only where a text, an address or a list starts with one of the folders. */
const withHost = (code) => { const { host: h, waiting } = settings(); return h ? code.replace(/(["'`(=,]\s*|, )\/(art|campus3d)\/(?![^"'`)\s,]*\.mp4)/g, (all, before, dir, at, text) => (waiting.some((n) => text.startsWith(n, at + all.length)) ? all : `${before}${h}/${dir}/`)) : code; };
module.exports.withHost = withHost;
