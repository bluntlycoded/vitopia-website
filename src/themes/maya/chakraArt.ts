/** One drawing for every chakra on the site: an open carved rim with spikes. The hero shows it as SVG and the 3D scene as a texture. */
export const RIM = 0.79; // radius of the rim's middle, as a share of half the drawing
const around = (n: number, id: string, offset = 0) => Array.from({ length: n }, (_, i) => `<use href="#${id}" transform="rotate(${(i * 360) / n + offset})"/>`).join("");
const beads = (r: number, n: number, size: number) => `<circle r="${r}" pathLength="${n}" fill="none" stroke="#f0cf8c" stroke-width="${size}" stroke-linecap="round" stroke-dasharray="0 1"/>`;
const stops = (...c: [number, string][]) => c.map(([o, s]) => `<stop offset="${o}" stop-color="${s}"/>`).join("");

export const CHAKRA_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-500 -500 1000 1000" width="1000" height="1000" focusable="false"><defs>
<linearGradient id="ck-lit" x1="0" y1="0" x2="1" y2="1">${stops([0, "#dcb873"], [0.45, "#976a29"], [1, "#43280f"])}</linearGradient>
<linearGradient id="ck-edge" x1="1" y1="1" x2="0" y2="0">${stops([0, "#c3974b"], [0.5, "#6e471a"], [1, "#341d0b"])}</linearGradient>
<linearGradient id="ck-spike">${stops([0, "#f0d294"], [0.49, "#c3974b"], [0.51, "#7a5020"], [1, "#4b2e0d"])}</linearGradient>
<radialGradient id="ck-boss" cx=".35" cy=".3">${stops([0, "#f0d294"], [0.5, "#9f702d"], [1, "#3a200c"])}</radialGradient>
<path id="ck-long" d="M0 -498 C7 -470 13 -456 21 -434 H-21 C-13 -456 -7 -470 0 -498Z" fill="url(#ck-spike)" stroke="#2c180a" stroke-width="2"/>
<path id="ck-short" d="M0 -468 L13 -434 H-13Z" fill="url(#ck-spike)" stroke="#2c180a" stroke-width="2"/>
<path id="ck-petal" d="M0 -414 C12 -405 12 -388 0 -376 C-12 -388 -12 -405 0 -414Z" fill="url(#ck-boss)"/></defs>
${around(32, "ck-short", 5.625)}${around(32, "ck-long")}
<circle r="395" fill="none" stroke="url(#ck-lit)" stroke-width="76"/><circle r="395" fill="none" stroke="#341d0b" stroke-width="44" opacity=".55"/><circle r="433" fill="none" stroke="url(#ck-edge)" stroke-width="12"/><circle r="357" fill="none" stroke="url(#ck-edge)" stroke-width="12"/>
${around(48, "ck-petal")}${beads(424, 96, 6)}${beads(366, 84, 6)}</svg>`;
