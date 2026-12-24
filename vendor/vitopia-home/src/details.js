import * as THREE from 'three';

/* The close-up detail of the earlier campus models, now on the real footprints from OpenStreetMap.
   - Central Block: glass between white floor bands, mullions on both curves, framed panels on the wing
     ends, a cornice, a terracotta canopy on the roof and the lens-shaped canopy over the entrance. The
     building is a half ring opening north (map and Google Earth), so all of it follows that ring.
   - Hostels: a white podium, every window with its frame and curtain, sunshades, balconies with
     railings, air conditioners, rose fins every fourth bay, stair towers and water tanks on the roof.
   - Academic blocks: tall white piers between full-height glass, bands, frames and a deep cornice.
   The Blender model gives the walls; this adds what stands out from them. Rings are in map metres. */
export function buildDetails(kit, blocks, { lite, rand, M }) {
  const { put, within, bit, cube, ext } = kit, pick = a => a[Math.floor(rand() * a.length)];
  const T = (x, y) => [x, -y];                                    // map metres -> scene x, z
  const area = r => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  // walk every wall: fn(length, height) runs with local x along the wall and local +z pointing out of the building
  const walls = (ring, fn, minLen = 2.5) => { const s = Math.sign(area(ring)); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < minLen) return; const nx = s * dy / L, ny = -s * dx / L, [x, z] = T((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); within(x, 0, z, Math.atan2(nx, -ny), () => fn(L)); }); };
  const inside = (ring, x, y) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const CUR = [0x1c2933, 0x1c2933, 0x24323c, 0x8f8a7c, 0x5a6670, 0xb7a98f].map(c => new THREE.Color(c)), pane = [0x0d0e10, 0x0d0e10, 0x4a4d52, 0x77746c, 0x33383f].map(c => new THREE.Color(c));

  for (const b of blocks) {
    const fl = (b.h - 1.2) / b.levels, h = b.h;
    if (b.kind === 'hostel') {
      walls(b.ring, len => {
        bit(M.white, len + .8, 4.2, .8, 0, 2.1, .4); bit(M.white, len + .8, .5, .8, 0, h - .2, .4);
        const n = Math.max(1, Math.round(len / 3.7)), s = len / n; if (len < 5) return;
        for (let i = 0; i < n; i++) { const px = -len / 2 + (i + .5) * s, bal = i % 4 === 1 || i % 4 === 2, fin = i % 4 === 3; if (fin) bit(M.rose, s * .9, h - 4, .7, px, h / 2 + 2, .2);
          for (let f = 1; f < b.levels; f++) { const y = f * fl + 2.3, o = fin ? .57 : 0;
            if (bal) { bit(M.win, 1.9, 2.2, .12, px, y, o + .04, 0, lite ? null : pick(CUR)); bit(M.white, s, .2, 1.5, px, y - 1.35, o + .7); bit(M.white, s, .85, .1, px, y - .85, o + 1.4); }
            else { bit(M.white, 2, 1.75, .14, px, y, o + .03); bit(M.win, 1.7, 1.45, .2, px, y, o + .04, 0, lite ? null : pick(CUR)); bit(M.white, 2.3, .12, .75, px, y + 1, o + .35); if (!lite && rand() > .62) bit(M.kerb, .9, .62, .42, px + .9, y - 1.25, o + .25); }
            if (!lite) bit(M.frame, .06, 1.45, .24, px, y, o + .05); } }
      });
      // roof: two stair towers and a row of water tanks, inside the outline
      const xs = b.ring.map(p => p[0]), ys = b.ring.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      let k = 0; for (let t = 0; t < 40 && k < 9; t++) { const x = cx + (rand() - .5) * (Math.max(...xs) - Math.min(...xs)) * .7, y = cy + (rand() - .5) * (Math.max(...ys) - Math.min(...ys)) * .7; if (!inside(b.ring, x, y) || !inside(b.ring, x + 4, y + 4) || !inside(b.ring, x - 4, y - 4)) continue; const [X, Z] = T(x, y); if (k < 2) { cube(7, 4.5 + k * 1.5, 5, M.cream, X, h - .2, Z); cube(7.6, .3, 5.6, M.white, X, h + 4.3 + k * 1.5, Z); } else put(new THREE.CylinderGeometry(.9, .9, 1.9, 14), M.dark, X, h + .95, Z); k++; }
    } else if (b.kind === 'academic') {
      walls(b.ring, len => {
        const n = Math.max(2, Math.round(len / 4.6)), s = len / n, top = h - 5; bit(M.conc, len, 1.1, 1.4, 0, .55, 0);
        for (let i = 0; i <= n; i++) { const e = i === 0 || i === n, px = -len / 2 + i * s, x = e ? px + (i ? -.8 : .8) : px; bit(M.white, e ? 1.6 : 2.5, top, 1.5, x, top / 2, .2); bit(M.white, e ? 1.6 : 2.5, 2.4, 1.2, x, h - 2.9, .1); }
        bit(M.white, len, 1.3, 1.4, 0, top + .3, .15); bit(M.white, len, 1.9, 1.5, 0, h - .9, .2); bit(M.cornice, len + .7, .5, 2.2, 0, h + .05, .3);
        for (let i = 0; i < n; i++) for (let y = 3.6; y < top; y += 3.3) { bit(M.frame, s - 1.6, .14, .2, -len / 2 + (i + .5) * s, y, .04); if (!lite) bit(M.conc, s - 2.4, .75, .12, -len / 2 + (i + .5) * s, y - .5, .02); }
      }, 4);
    } else if (b.kind === 'cb') centralBlock(b);
  }

  function centralBlock(b) {
    // fit the half ring: centre on the front line, outer and inner radius
    const r = b.ring, fy = Math.max(...r.map(p => p[1])), xs = r.map(p => p[0]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = fy - .8;
    const RO = Math.max(...r.map(p => Math.hypot(p[0] - cx, p[1] - cy))) - .3, RI = Math.min(...r.filter(p => p[1] < cy - 8).map(p => Math.hypot(p[0] - cx, p[1] - cy))) + .2;
    const FH = (b.h - 1.2) / b.levels, TOP = b.h - .3;
    // the two wing ends do not stand on one line (the east face is ~1.4 m ahead of the west), so the floor plates
    // run straight on from the half ring up to each face, or the east one hides its bands inside the wall
    const yW = Math.max(...r.filter(p => p[0] < cx - RI).map(p => p[1])) + .3, yE = Math.max(...r.filter(p => p[0] > cx + RI).map(p => p[1])) + .3;
    // each arc starts where it meets that front line: the west face stands behind the centre of the ring, and an arc begun level
    // with the centre overshot the face and doubled back, which left a small step in every band
    const from = R => Math.PI + Math.asin(Math.max(0, (cy - yW) / R));
    const plan = e => { const s = new THREE.Shape(); s.moveTo(cx - RO - e, yW); s.absarc(cx, cy, RO + e, from(RO + e), Math.PI * 2, false); s.lineTo(cx + RO + e, yE); s.lineTo(cx + RI - e, yE); s.absarc(cx, cy, RI - e, Math.PI * 2, from(RI - e), true); s.lineTo(cx - RI + e, yW); s.closePath(); return s; };
    const seg = (r0, r1, a0, a1) => { const p = new THREE.Shape(); p.absarc(cx, cy, r1, Math.PI + a0, Math.PI + a1, false); p.absarc(cx, cy, r0, Math.PI + a1, Math.PI + a0, true); return p; };
    const P = (rad, a) => [cx + Math.cos(Math.PI + a) * rad, -(cy + Math.sin(Math.PI + a) * rad)];    // a from 0 (west tip) to PI (east tip)
    put(ext(plan(.7), .95), M.white, 0, 0, 0);
    for (let f = 0; f < b.levels - 1; f++) { const y = .9 + f * FH + 1.95; put(ext(plan(.67), 1.5), M.white, 0, y + .2, 0); put(ext(plan(.85), .24), M.white, 0, y, 0); }
    for (const [e, y, hh] of [[.75, 0, .5], [1.1, .5, .35], [1.5, .85, .3], [1.9, 1.15, .5]]) put(ext(plan(e), hh), M.cornice, 0, TOP - 1.71 + y, 0);
    // mullions on both curves and across the two wing ends, with a scatter of open panes and drawn blinds
    for (let f = 0; f < b.levels; f++) { const y = .9 + f * FH + .97, win = (x, z, ry) => { if (!lite && rand() < .17) bit(M.win, 1.25, 1.75, .1, x, y, z, ry, pick(pane)); };
      for (let a = .05; a < Math.PI - .04; a += 1.9 / RI) { const [x, z] = P(RI - .05, a), [wx, wz] = P(RI - .06, a + .95 / RI); bit(M.frame, .16, 1.95, .09, x, y, z, a); win(wx, wz, a - Math.PI / 2); }
      for (let a = .03; a < Math.PI - .02; a += 2.1 / RO) { const [x, z] = P(RO + .05, a); bit(M.frame, .16, 1.95, .09, x, y, z, a); }
      for (const s of [-1, 1]) { const wy = s < 0 ? Math.max(...r.filter(p => p[0] < cx - RI).map(p => p[1])) : fy; for (let d = RI + 1; d < RO - .5; d += 1.9) { bit(M.frame, .09, 1.95, .16, cx + s * d, y, -wy - .05); win(cx + s * (d + .95), -wy - .06, 0); } } }
    // framed panels on the wing ends: glass, strips and frame all stand in front of the floor bands (0.3 m proud of the wall)
    for (const s of [-1, 1]) { const wy = s < 0 ? Math.max(...r.filter(p => p[0] < cx - RI).map(p => p[1])) : fy, X = cx + s * (RI + RO) / 2, y0 = 7.6, y1 = 34.2 * TOP / 41.2, Z = -wy;
      for (let k = 0; k < 4; k++) { const w = 14.2 - k, t = .5, o = 1.25 - k * .2, a = y0 + k * .45, bb = y1 - k * .45; for (const q of [-1, 1]) bit(M.white, t, bb - a, o, X + q * (w - t) / 2, (a + bb) / 2, Z - o / 2 - .1); bit(M.white, w, .45, o, X, bb - .22, Z - o / 2 - .1); bit(M.white, w, .45, o, X, a + .22, Z - o / 2 - .1); }
      const a = y0 + 1.8, n = 13, u = (y1 - y0 - 3.6) / n; cube(10.2, y1 - y0 - 3.6, .4, M.cbGlass, X, a, Z - .3); for (let i = 0; i < n; i += 2) bit(M.taupe, 10.2, u, .5, X, a + (i + .5) * u, Z - .45); if (!lite) for (let i = 1; i < n; i += 2) for (let j = 0; j < 6; j++) bit(M.frame, .09, u, .2, X - 4.25 + j * 1.7, a + (i + .5) * u, Z - .5); }
    // rooftop: curved terrace under a terracotta canopy, and a stair block at either end
    put(ext(seg(RI + 5, RI + 12, .82, Math.PI - .82), .35), M.terr, 0, TOP + 3.2, 0); for (const rr of [RI + 5, RI + 12]) put(ext(seg(rr - .25, rr + .25, .8, Math.PI - .8), .75), M.white, 0, TOP + 2.9, 0);
    for (let i = 0; i < 17; i++) { const a = .84 + i * .0914; for (const rr of [RI + 5, RI + 12]) { const [x, z] = P(rr, a); bit(M.white, .55, 3, .55, x, TOP + 1.5, z, a); } }
    for (const [a, c] of [[.5, .8], [Math.PI - .8, Math.PI - .5]]) { put(ext(seg(RI + 6, RI + 13, a, c), 3), M.white, 0, TOP, 0); put(ext(seg(RI + 5.4, RI + 13.6, a - .015, c + .015), .35), M.conc, 0, TOP + 3, 0); }
    // the lens-shaped canopy over the entrance: two glazed floors on tall piers, out into the court
    const ly = cy - RI + 6.5, at = f => .9 + f * FH + 1.95, lens = e => { const p = new THREE.Shape(); p.moveTo(cx - 20 - e, ly); p.absellipse(cx, ly, 20 + e, 12 + e, Math.PI, 0, true); p.lineTo(cx + 10, ly - 8.5); p.lineTo(cx - 10, ly - 8.5); p.closePath(); return p; };
    for (const f of [2, 3, 4]) { put(ext(lens(0), 1.5), M.white, 0, at(f) + .2, 0); put(ext(lens(.18), .24), M.white, 0, at(f), 0); } put(ext(lens(-.6), at(4) - at(2)), M.cbGlass, 0, at(2) + .3, 0); put(ext(lens(-.7), .08), M.conc, 0, at(4) + 1.72, 0);
    for (let i = 0; i < 26; i++) { const t = .1 + i * .1177, x = cx + Math.cos(t) * 19.45, z = -(ly + Math.sin(t) * 11.45); for (const f of [3, 4]) bit(M.frame, .09, 1.95, .16, x, .9 + f * FH + .97, z, Math.atan2(Math.cos(t) / 20, -Math.sin(t) / 12)); }
    for (let i = 0; i < 8; i++) { const t = .2 + i * .392; cube(1.15, at(2), 1.15, M.white, cx + Math.cos(t) * 18, 0, -(ly + Math.sin(t) * 10)); } for (const x of [-9, -3, 3, 9]) cube(.9, at(2), .9, M.white, cx + x, 0, -(ly - 1.5));
    put(ext(seg(RI - 1.05, RI + .45, 1.02, Math.PI - 1.02), at(2)), M.cbGlass, 0, 0, 0); for (let a = 1.04; a < Math.PI - 1.02; a += .05) { const [x, z] = P(RI - 1.1, a); bit(M.steel, .2, at(2), .12, x, at(2) / 2, z, a); } for (const y of [3.2, 6.6]) put(ext(seg(RI - 1.25, RI - .55, 1.02, Math.PI - 1.02), .25), M.steel, 0, y, 0);
    for (let i = 0; i < 4; i++) put(ext(lens(1.6 - i * .5), .16), M.conc, 0, .12 + i * .15, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) bit(M.steel, 1.8, 1.5, 1.8, cx + s * (RO - 16 + (i % 3) * 2.6), TOP + .7, -(cy - 7 - Math.floor(i / 3) * 3));
  }
}
