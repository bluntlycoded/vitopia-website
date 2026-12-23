/*
 * PostCSS plugin: gives phones whose browser is a few years old (iPhones on iOS 15.4 to 16.1, old Android browsers) something to use where
 * the styles ask for color-mix(), svh or overflow: clip. Those browsers skip what they do not know and used to be left with no colour,
 * no height, or a page that slides sideways. Newer browsers read the original, which always comes after the plain version.
 */
const split = (s) => { const out = []; let depth = 0, last = 0; for (let i = 0; i < s.length; i++) { if (s[i] === "(") depth++; else if (s[i] === ")") depth--; else if (s[i] === "," && !depth) { out.push(s.slice(last, i).trim()); last = i + 1; } } return [...out, s.slice(last).trim()]; };
/** The nearest plain colour: whichever side of the mix is the larger part. */
function plainColour(value) {
  for (let at; (at = value.lastIndexOf("color-mix(")) >= 0;) {
    let depth = 0, end = at + 9; do { if (value[end] === "(") depth++; else if (value[end] === ")") depth--; end++; } while (depth && end < value.length);
    const [, a = "transparent", b = "transparent"] = split(value.slice(at + 10, end - 1)), part = (c) => { const m = /\s+([\d.]+)%$/.exec(c); return [m ? c.slice(0, m.index) : c, m ? Number(m[1]) : null]; };
    const [ca, pa] = part(a), [cb, pb] = part(b), first = pa ?? (pb === null ? 50 : 100 - pb);
    value = value.slice(0, at) + (first >= 50 ? ca : cb) + value.slice(end);
  }
  return value;
}
const plain = (v) => plainColour(v).replace(/(\d)svh\b/g, "$1vh"), needs = (v) => v.includes("color-mix(") || /\dsvh\b/.test(v);

module.exports = () => ({
  postcssPlugin: "older-phones",
  OnceExit(root, { AtRule }) {
    const own = new Map(); // rules with values that need a plain version first
    root.walkDecls((d) => {
      for (let p = d.parent; p; p = p.parent) if (p.type === "atrule" && /^(supports|keyframes|-webkit-keyframes|property|font-face)$/.test(p.name)) return;
      if (/^overflow(-x|-y)?$/.test(d.prop) && d.value === "clip" && d.prop === "overflow") { d.cloneBefore({ value: "hidden" }); return; }
      if (!needs(d.value)) return;
      if (!d.prop.startsWith("--") && !d.value.includes("var(")) { d.cloneBefore({ value: plain(d.value) }); return; }
      // a custom property, or anything with var() in it, is only judged once the page is drawn, too late to fall back to the line before:
      // the modern value goes in a rule of its own that older browsers skip whole
      if (!own.has(d.parent)) own.set(d.parent, d.parent.clone()); // the whole rule: a later line in it may depend on this one
      d.value = plain(d.value);
    });
    for (const [rule, modern] of own) {
      const at = new AtRule({ name: "supports", params: "(color: color-mix(in srgb, red, red)) and (height: 1svh)" }); at.append(modern); rule.after(at);
    }
  },
});
module.exports.postcss = true;
