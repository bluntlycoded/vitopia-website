import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* Static geometry is collected per material and merged, and many small repeats (windows, mullions,
   railings) become instances, so a detailed campus stays a handful of draw calls. Shared by details.js
   and festival.js. Shapes given to ext() are in map metres (x east, y north) and land in place. */
export function makeKit() {
  const bins = new Map(), insts = new Map(), noShadow = new Set(), base = new THREE.Matrix4(), mm = new THREE.Matrix4(), eu = new THREE.Euler(), qq = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const put = (g, m, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => { g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); mm.compose(new THREE.Vector3(x, y, z), qq.setFromEuler(eu.set(rx, ry, rz)), one).premultiply(base); g.applyMatrix4(mm); if (!bins.has(m)) bins.set(m, []); bins.get(m).push(g); };
  const within = (x, y, z, ry, fn) => { const keep = base.clone(); base.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), one)); fn(); base.copy(keep); };
  // a part first drawn for the earlier model, whose avenue pointed the other way: half a turn, then moved into place
  const region = (tx, tz, fn) => { const keep = base.clone(); base.makeTranslation(tx, 0, tz).multiply(new THREE.Matrix4().makeRotationY(Math.PI)); fn(); base.copy(keep); };
  const boxGeo = (w, h, d) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) uv.setXY(i, uv.getX(i) * dim[i >> 2][0], uv.getY(i) * dim[i >> 2][1]); return g; };
  const cube = (w, h, d, m, x, y, z, ry = 0) => put(boxGeo(w, h, d), m, x, y + h / 2, z, ry);
  const ground = (shape, m, y) => { noShadow.add(m); put(new THREE.ShapeGeometry(shape, 64).rotateX(-Math.PI / 2), m, 0, y, 0); };
  const ext = (shape, h, seg = 64) => new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: seg }).rotateX(-Math.PI / 2);
  const bit = (m, w, h, d, x, y, z, ry = 0, color) => { mm.compose(new THREE.Vector3(x, y, z), qq.setFromEuler(eu.set(0, ry, 0)), new THREE.Vector3(w, h, d)).premultiply(base); if (!insts.has(m)) insts.set(m, []); insts.get(m).push([mm.clone(), color]); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const bar = (a, b, r, m) => { const v = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r, r, v.length(), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), v.clone().normalize())); const c = a.clone().add(b).multiplyScalar(.5); put(g, m, c.x, c.y, c.z); };
  const unit = boxGeo(1, 1, 1), white = new THREE.Color(1, 1, 1);
  // flush: whether a set is tinted is asked once per set (asking per piece was n² over tens of thousands of pieces)
  const flush = scene => {
    const out = [];
    for (const [m, l] of bins) { const o = new THREE.Mesh(mergeGeometries(l), m); o.receiveShadow = true; o.castShadow = !noShadow.has(m); scene.add(o); out.push(o); l.forEach(g => g.dispose()); }
    for (const [m, l] of insts) { const o = new THREE.InstancedMesh(unit, m, l.length); const tint = l.some(e => e[1]); l.forEach(([x, c], i) => { o.setMatrixAt(i, x); if (tint) o.setColorAt(i, c || white); }); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); scene.add(o); out.push(o); }
    bins.clear(); insts.clear(); return out;
  };
  return { put, within, region, boxGeo, cube, ground, ext, bit, bar, V, noShadow, flush };
}
