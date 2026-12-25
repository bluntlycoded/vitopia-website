// Bakes the gold 2 and 7 that stand beside the turning ring, and a still of the ring itself that stands in until it has loaded, in the big "2027" on the home page.
//   node scripts/bake-2027.mjs
// They are rendered with the ring's own metal, lights, camera and tube width (vendor/vitopia-home/src/emblem.js), so if those change,
// change them here too and run this again. Writes public/art/gold_0.webp, gold_2.webp and gold_7.webp.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const page = `<!doctype html><script type="importmap">{"imports":{"three":"/build/three.module.js","three/addons/":"/examples/jsm/"}}</script><script type="module">
import * as THREE from "three"; import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
const H = 1320, W = 800, TUBE = 15, V = (x, y) => new THREE.Vector3(x, y, 0);
// centre lines, on the ring's scale: the ring's own centre line runs 130 from the middle
const line = (a, b) => Array.from({ length: 60 }, (_, i) => a.clone().lerp(b, i / 59));
const bend = (a, k, b) => new THREE.QuadraticBezierCurve3(a, k, b).getPoints(40);
const toward = (from, to, d) => from.clone().add(to.clone().sub(from).normalize().multiplyScalar(d));
function two() {
  const r = 73, c = V(0, 57), foot = V(-73, -130), end = V(75, -130), arc = [];
  // the straight leaves the bowl where it touches it, so there is no kink
  const to = foot.clone().sub(c), leave = Math.atan2(to.y, to.x) + Math.acos(r / to.length());
  for (let i = 0; i <= 160; i++) { const a = Math.PI * .93 + (leave - Math.PI * .93) * i / 160; arc.push(V(c.x + r * Math.cos(a), c.y + r * Math.sin(a))); }
  const p = arc.at(-1), k1 = toward(foot, p, 16), k2 = toward(foot, end, 16);
  return [...arc, ...line(p, k1), ...bend(k1, foot, k2), ...line(k2, end)];
}
function seven() { const a = V(-75, 130), k = V(75, 130), b = V(-28, -130), k1 = toward(k, a, 18), k2 = toward(k, b, 18); return [...line(a, k1), ...bend(k1, k, k2), ...line(k2, b)]; }
class Path extends THREE.Curve { constructor(p) { super(); this.p = p.filter((v, i) => !i || v.distanceTo(p[i - 1]) > .01); this.d = [0]; for (let i = 1; i < this.p.length; i++) this.d.push(this.d[i - 1] + this.p[i].distanceTo(this.p[i - 1])); }
  getPoint(t) { const s = t * this.d.at(-1); let i = this.d.findIndex((d) => d >= s); if (i < 1) i = i === 0 ? 1 : this.p.length - 1; return this.p[i - 1].clone().lerp(this.p[i], (s - this.d[i - 1]) / (this.d[i] - this.d[i - 1])); } }
window.bake = (n) => {
  const W = n ? 800 : H;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); renderer.setSize(W, H, false); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  const warm = new THREE.DirectionalLight(0xffb35c, 2.2); warm.position.set(-2, 2, 3); const pink = new THREE.DirectionalLight(0xff4f9a, 2.4); pink.position.set(3, -1, 2); scene.add(warm, pink);
  const cam = new THREE.PerspectiveCamera(28, W / H, 1, 4000); cam.position.z = 330 / 2 / Math.tan(14 * Math.PI / 180);
  const gold = new THREE.MeshStandardMaterial({ color: 0xf0c978, metalness: 1, roughness: .2 }), deep = new THREE.MeshStandardMaterial({ color: 0xd9ae5a, metalness: 1, roughness: .28 }), pts = n === 2 ? two() : seven();
  if (!n) { // the ring as emblem.js builds it, before it starts to turn
    const torus = (r, t, m) => new THREE.Mesh(new THREE.TorusGeometry(r, t, 28, 180), m), ball = (r, x, y, to) => { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), gold); k.position.set(x, y, 0); to.add(k); };
    const meridian = new THREE.Group(), second = new THREE.Group(), tilt = new THREE.Group(), ecl = torus(62, 4.6, gold), eq = torus(50, 4, deep); scene.add(torus(130, 15, gold), meridian); meridian.add(torus(102, 5.5, gold), second);
    for (const y of [102, -102]) ball(6, 0, y, meridian); for (const x of [93, -93]) ball(5, x, 0, meridian);
    second.rotation.x = 1.1; second.add(torus(85, 4.6, deep), tilt); tilt.rotation.z = -.7; tilt.add(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 154, 20), gold), ecl, eq); ecl.rotation.x = Math.PI / 2 - .41; eq.rotation.set(Math.PI / 2 + .38, .5, 0); ball(21, 0, 0, tilt);
    renderer.render(scene, cam); return renderer.domElement.toDataURL("image/png");
  }
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new Path(pts), 700, TUBE, 48), gold));
  for (const p of [pts[0], pts.at(-1)]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(TUBE, 64, 48), gold); cap.position.copy(p); scene.add(cap); }
  renderer.render(scene, cam); return renderer.domElement.toDataURL("image/png");
};
</script>`;
const browser = await chromium.launch({ channel: "msedge" }), tab = await browser.newPage();
await tab.route("http://bake.test/**", (r) => { const p = new URL(r.request().url()).pathname; return p === "/" ? r.fulfill({ contentType: "text/html", body: page }) : r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join("node_modules/three", p)) }); });
await tab.goto("http://bake.test/"); await tab.waitForFunction("window.bake");
for (const n of [0, 2, 7]) { const png = Buffer.from((await tab.evaluate((k) => window.bake(k), n)).split(",")[1], "base64"), out = `public/art/gold_${n}.webp`; await sharp(png).resize({ height: 660 }).webp({ quality: 88 }).toFile(out); console.log(out, Math.round(fs.statSync(out).size / 1024) + " KB"); }
await browser.close();
