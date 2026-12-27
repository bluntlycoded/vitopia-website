/* How high the ground is at a spot. Roads, paths, courts and steps lie some centimetres above the grass, so anyone standing at one
   height everywhere would be up to the ankles in them. Every flat, low face of the model is kept in 4 m squares to be asked about. */
export function makeFloor(scene) {
  const C = 4, cells = new Map(), key = (i, k) => i * 4096 + k;
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position || /water|haze|sky/.test(o.material.name || '')) return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, e = o.matrixWorld.elements; if (n > 3e6) return;
    const X = v => { const i = ix ? ix.getX(v) : v, x = p.getX(i), y = p.getY(i), z = p.getZ(i); return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; };
    for (let v = 0; v < n; v += 3) { const y0 = p.getY(ix ? ix.getX(v) : v) * e[5] + e[13]; if (y0 > .95 || y0 < .015) continue; const a = X(v), b = X(v + 1), c = X(v + 2); if (Math.max(Math.abs(a[1] - b[1]), Math.abs(a[1] - c[1])) > .02) continue;
      const d = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]); if (d > -1e-5) continue;   // faces that look up
      const t = [a[0], a[2], b[0], b[2], c[0], c[2], a[1]], i0 = Math.floor(Math.min(a[0], b[0], c[0]) / C), i1 = Math.floor(Math.max(a[0], b[0], c[0]) / C), k0 = Math.floor(Math.min(a[2], b[2], c[2]) / C), k1 = Math.floor(Math.max(a[2], b[2], c[2]) / C); if ((i1 - i0) * (k1 - k0) > 6e4) continue;
      for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) { const q = key(i, k); if (!cells.has(q)) cells.set(q, []); cells.get(q).push(t); } }
  });
  return (x, z) => { let h = 0; for (const t of cells.get(key(Math.floor(x / C), Math.floor(z / C))) || []) { if (t[6] <= h) continue; const a = (t[2] - t[0]) * (z - t[1]) - (t[3] - t[1]) * (x - t[0]), b = (t[4] - t[2]) * (z - t[3]) - (t[5] - t[3]) * (x - t[2]), c = (t[0] - t[4]) * (z - t[5]) - (t[1] - t[5]) * (x - t[4]); if ((a <= 0 && b <= 0 && c <= 0) || (a >= 0 && b >= 0 && c >= 0)) h = t[6]; } return h; };
}
