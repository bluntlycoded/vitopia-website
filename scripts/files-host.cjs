/* Puts the address in src/lib/files.json (see src/lib/files.ts) in front of the pictures in the home page's own code (scripts/build-home.mjs). The style sheets of the other pages keep theirs here: a background that cannot be reached has no second try. */
/* eslint-disable @typescript-eslint/no-require-imports -- the build reads it this way */
const fs = require("node:fs"), path = require("node:path");
const host = () => JSON.parse(fs.readFileSync(path.join(process.cwd(), "src/lib/files.json"), "utf8")).host;
/** Only where a text, an address or a list starts with one of the folders. */
const withHost = (code) => { const h = host(); return h ? code.replace(/(["'`(=,]\s*|, )\/(art|campus3d)\/(?![^"'`)\s,]*\.mp4)/g, (_all, before, dir) => `${before}${h}/${dir}/`) : code; };
module.exports.withHost = withHost;
