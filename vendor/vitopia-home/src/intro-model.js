// The drone and the flag, used by intro.js and by art-src/intro-film.html
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const TOW = 2.05, LEN = 7, TALL = 2.95, NU = 72, NV = 18;

const sheet = () => (typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas'));

export function flagTexture(img) { // the fly end, cut to a swallowtail, is on the left
  const c = sheet(), w = c.width = 2048, h = c.height = Math.round(w * TALL / LEN), x = c.getContext('2d'), tail = 190;
  x.beginPath(); x.moveTo(w, 0); x.lineTo(0, 0); x.lineTo(tail, h / 2); x.lineTo(0, h); x.lineTo(w, h); x.closePath(); x.clip();
  x.fillStyle = '#fff8ea'; x.fillRect(0, 0, w, h);
  [['#0f8f88', 0], ['#19b9a8', 22], ['#ffc240', 44]].forEach(([s, y]) => { x.fillStyle = s; x.fillRect(0, y, w, 22); x.fillRect(0, h - y - 22, w, 22); });
  x.fillStyle = '#0b1730'; x.fillRect(w - 40, 0, 40, h);
  const k = Math.min(1690 / img.width, (h - 190) / img.height), iw = img.width * k, ih = img.height * k; x.drawImage(img, 246 + (1690 - iw) / 2, (h - ih) / 2, iw, ih);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function glow(color) {
  const c = sheet(); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff'); g.addColorStop(.25, color); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false }));
}

export function buildDrone() { // nose towards +x
  const g = new THREE.Group(), props = [], M = (color, shininess, spec) => new THREE.MeshPhongMaterial({ color, shininess, specular: spec });
  const shell = M('#f7f1e6', 60, '#3a3540'), dark = M('#1b1926', 30, '#4a4560'), steel = M('#8d93a3', 90, '#c9cede'), hot = M('#16b8a6', 40, '#103a36'), glass = M('#0a1a33', 140, '#9fc4ff');
  const add = (geo, mat, x, y, z, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  add(new RoundedBoxGeometry(1.15, .3, .62, 5, .14), shell, 0, 0, 0); add(new RoundedBoxGeometry(.72, .16, .44, 4, .07), dark, -.06, .19, 0); add(new RoundedBoxGeometry(1, .1, .5, 3, .05), dark, 0, -.17, 0);
  for (const z of [-.316, .316]) add(new RoundedBoxGeometry(.66, .07, .02, 2, .01), hot, 0, .02, z);
  for (const z of [-.14, .14]) add(new THREE.SphereGeometry(.075, 16, 12), glass, .56, .03, z);
  const cam = new THREE.Group(); cam.position.set(.4, -.33, 0); g.add(cam); add(new THREE.SphereGeometry(.14, 20, 16), dark, 0, 0, 0, cam); add(new THREE.CylinderGeometry(.075, .085, .1, 20), glass, .13, 0, 0, cam).rotation.z = Math.PI / 2;
  const disc = new THREE.MeshBasicMaterial({ color: '#efe6ff', transparent: true, opacity: .17, side: THREE.DoubleSide, depthWrite: false });
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const ex = sx * .98, ez = sz * .86, from = new THREE.Vector3(sx * .4, .02, sz * .22), to = new THREE.Vector3(ex, .1, ez), arm = add(new THREE.CylinderGeometry(.045, .065, from.distanceTo(to), 10), dark, 0, 0, 0);
    arm.position.copy(from).add(to).multiplyScalar(.5); arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    add(new THREE.CylinderGeometry(.1, .115, .2, 18), steel, ex, .16, ez); add(new THREE.CylinderGeometry(.118, .118, .05, 18), hot, ex, .09, ez);
    const p = new THREE.Group(); p.position.set(ex, .29, ez); g.add(p); props.push([p, sx * sz]);
    for (const s of [1, -1]) add(new THREE.BoxGeometry(.6, .012, .075), dark, s * .3, 0, 0, p).rotation.x = s * .22;
    add(new THREE.SphereGeometry(.045, 10, 8), hot, 0, .02, 0, p); add(new THREE.CircleGeometry(.62, 40), disc, ex, .29, ez).rotation.x = -Math.PI / 2;
    const led = glow(sx > 0 ? '#57ff9a' : '#ff3b5f'); led.scale.setScalar(.34); led.position.set(ex, 0, ez); g.add(led);
  }
  for (const z of [-.36, .36]) { // skids
    add(new THREE.CapsuleGeometry(.028, .9, 4, 8), dark, 0, -.56, z).rotation.z = Math.PI / 2;
    for (const x of [-.3, .3]) add(new THREE.CylinderGeometry(.022, .022, .42, 8), dark, x, -.37, z * .86).rotation.x = z > 0 ? -.2 : .2;
  }
  return { g, props };
}
