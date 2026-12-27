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
  const { put, within, bit, cube, ext, boxGeo } = kit, pick = a => a[Math.floor(rand() * a.length)];
  const T = (x, y) => [x, -y];                                    // map metres -> scene x, z
  const area = r => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  // walk every wall: fn(length, height) runs with local x along the wall and local +z pointing out of the building
  const walls = (ring, fn, minLen = 2.5) => { const s = Math.sign(area(ring)); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < minLen) return; const nx = s * dy / L, ny = -s * dx / L, [x, z] = T((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); within(x, 0, z, Math.atan2(nx, -ny), () => fn(L)); }); };
  const inside = (ring, x, y) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const CUR = [0x1c2933, 0x1c2933, 0x24323c, 0x8f8a7c, 0x5a6670, 0xb7a98f].map(c => new THREE.Color(c)), pane = [0x0d0e10, 0x0d0e10, 0x4a4d52, 0x77746c, 0x33383f].map(c => new THREE.Color(c));

  // the lit room behind a window, seen only in the evening (lamps.js). It has its own dice, so the day looks as it always did
  let dice = 11; const luck = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
  const lamp = (kind, w, h, x, y, z, ry = 0, bright = 1) => bit(M.lamp, w, h, .006, x, y, z, ry, new THREE.Color(luck(), kind / 4, bright * (.75 + .25 * luck())));

  for (const b of blocks) {
    const fl = (b.h - 1.2) / b.levels, h = b.h;
    if (b.kind === 'hostel') {
      // tall cream towers: strips of brick-coloured tile with one window a floor between plain strips, a two-storey base standing out, and an open frame along the roof's edge
      let long = 0; walls(b.ring, len => { long = Math.max(long, len); });
      walls(b.ring, len => {
        bit(M.white, len + 1.6, 5.4, 1.6, 0, 2.7, .1); bit(M.pale, len + 1.9, .3, 2, 0, 5.5, .1); bit(M.white, len + .7, .7, .7, 0, h, .1); if (len < 4.4) return;
        const n = Math.max(1, Math.round(len / 3.4)), s = len / n, kind = i => n < 4 ? (n === 1 || i % 2 ? 1 : 0) : [0, 1, 2, 1, 0][i % 5];   // 0 plain, 1 tiled with windows, 2 cream with windows
        for (let i = 0; i < n; i++) { const px = -len / 2 + (i + .5) * s, k = kind(i), o = k === 1 ? .3 : .02;
          if (k === 1) put(boxGeo(s * .94, h - 7.4, .3), M.brick, px, (h - 7.4) / 2 + 5.7, .15); else if (!k && !lite) bit(M.white, s * .9, h - 7.2, .16, px, (h - 7.2) / 2 + 5.7, .06);
          bit(M.win, 1.3, .95, .1, px, 3.9, .9, 0, lite ? null : pick(CUR)); if (!k) continue;
          for (let f = 2; f < b.levels; f++) { const y = f * fl + 1.9; bit(M.white, 1.66, 1.5, .1, px, y, o + .03); bit(M.win, 1.42, 1.26, .12, px, y, o + .05, 0, lite ? null : pick(CUR)); if (!lite) { bit(M.white, 1.8, .1, .42, px, y + .84, o + .2); bit(M.frame, .05, 1.26, .14, px, y, o + .06); } else bit(M.white, 1.8, .1, .42, px, y + .84, o + .2); if (k === 2) bit(M.white, s * .96, .32, .12, px, y - 1.3, .06); if (luck() < .56) lamp(0, 1.36, 1.2, px, y, o + .13); } }
        if (len > 9) { bit(M.cornice, len + .6, .45, .5, 0, h + 3.1, -.3); bit(M.cornice, len - 3, .3, .35, 0, h + 3.1, -2.6); const m = Math.round(len / 5); for (let i = 0; i <= m; i++) { const px = -len / 2 + .4 + i * (len - .8) / m; bit(M.cornice, .42, 3, .42, px, h + 1.5, -.3); bit(M.cornice, .22, .25, 2.6, px, h + 3.2, -1.4); } }
        if (len === long) { long = -1; cube(13, .8, 6.5, M.white, 0, 5, 3.6); for (const x of [-5.8, -2, 2, 5.8]) cube(.75, 5, .75, M.white, x, 0, 6.2); }   // the porch
      });
      // roof: two stair towers and a row of water tanks, inside the outline
      const xs = b.ring.map(p => p[0]), ys = b.ring.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      let k = 0; for (let t = 0; t < 40 && k < 9; t++) { const x = cx + (rand() - .5) * (Math.max(...xs) - Math.min(...xs)) * .7, y = cy + (rand() - .5) * (Math.max(...ys) - Math.min(...ys)) * .7; if (!inside(b.ring, x, y) || !inside(b.ring, x + 4, y + 4) || !inside(b.ring, x - 4, y - 4)) continue; const [X, Z] = T(x, y); if (k < 2) { cube(7, 4.5 + k * 1.5, 5, M.cream, X, h - .2, Z); cube(7.6, .3, 5.6, M.white, X, h + 4.3 + k * 1.5, Z); } else put(new THREE.CylinderGeometry(.9, .9, 1.9, 14), M.dark, X, h + .95, Z); k++; }
    } else if (b.kind === 'academic') {
      // the rounded corner: two glazed storeys, then white storeys with narrow windows, peach lines between them
      walls(b.ring, len => { if (len >= 8) return; const l = len + .5; bit(M.white, l, .9, .7, 0, .45, 0); bit(M.white, l, 1.9, .9, 0, 7.9, 0); bit(M.clay, l + .2, .35, 1.3, 0, 8.9, 0); bit(M.white, l, h - 11.6, .8, 0, (h + 11.6) / 2, 0); bit(M.clay, l + .2, .35, 1.3, 0, 12.6, 0); bit(M.cornice, l + .5, .6, 2, 0, h + .05, .2); for (const q of [-1, 1]) bit(M.white, .55, h - 1, .8, q * len / 2, h / 2, 0); if (len > 2.2) for (const y of [14.7, 17.9]) bit(M.win, 1.05, 1.8, .1, 0, y, .42, 0, pane[0]); bit(M.frame, .1, 6, .2, 0, 3.9, .04); }, 1.2);
      walls(b.ring, len => {
        const n = Math.max(2, Math.round(len / 3.9)), s = len / n, top = h - 5; bit(M.conc, len, 1.1, 1.4, 0, .55, 0);
        for (let i = 0; i <= n; i++) { const e = i === 0 || i === n, px = -len / 2 + i * s, x = e ? px + (i ? -.8 : .8) : px; bit(M.white, e ? 1.6 : 2.1, top, 1.5, x, top / 2, .2); bit(M.white, e ? 1.6 : 2.5, 2.4, 1.2, x, h - 2.9, .1); }
        bit(M.white, len, 1.3, 1.4, 0, top + .3, .15); bit(M.white, len, 1.9, 1.5, 0, h - .9, .2); bit(M.clay, len + .7, .55, 2.3, 0, h + .05, .3); bit(M.clay, len + .4, .28, 1.9, 0, h - 5.05, .2);
        for (let i = 0; i < n; i++) for (let y = 3.6; y < top; y += 3.3) { bit(M.frame, s - 1.6, .14, .2, -len / 2 + (i + .5) * s, y, .04); if (!lite) bit(M.conc, s - 2.4, .75, .12, -len / 2 + (i + .5) * s, y - .5, .02); }
        // classrooms: mostly whole rows of one to three bays, lit or dark together
        for (let y0 = 1.12, y = 3.6; y0 < top - 1; y0 = y + .08, y += 3.3) { const y1 = Math.min(y - .9, top - .38); if (y1 - y0 < .8) break; let run = 0, on = false; for (let i = 0; i < n; i++) { if (!run--) { run = Math.floor(luck() * 3); on = luck() < .6; } const e0 = i === 0 ? 1.65 : 1.28, e1 = i === n - 1 ? 1.65 : 1.28, w = s - e0 - e1; if (on && w > .6) lamp(1, w, y1 - y0, -len / 2 + (i + .5) * s + (e0 - e1) / 2, (y0 + y1) / 2, .055); } }
      }, 8);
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
    // rooms of two to five windows, lit or dark together, on both curves and the wing ends
    for (let f = 0; f < b.levels; f++) { const y = .9 + f * FH + .97, busy = [.5, .72, .42, .6][f % 4]; let run = 0, on = false, br = 1; const room = () => { if (!run--) { run = 1 + Math.floor(luck() * 4); on = luck() < busy; br = .7 + .3 * luck(); } return on; };
      for (let a = .05; a < Math.PI - .04; a += 1.9 / RI) { if (!room()) continue; const m = a + .95 / RI, [x, z] = P(RI - .125, m); lamp(1, 1.72, 1.9, x, y, z, m - Math.PI / 2, br); }
      for (let a = .03; a < Math.PI - .02; a += 2.1 / RO) { if (!room()) continue; const m = a + 1.05 / RO, [x, z] = P(RO + .12, m); lamp(1, 1.92, 1.9, x, y, z, m + Math.PI / 2, br); }
      for (const s of [-1, 1]) { const wy = s < 0 ? Math.max(...r.filter(p => p[0] < cx - RI).map(p => p[1])) : fy; for (let d = RI + 1; d < RO - 1.9; d += 1.9) if (room()) lamp(1, 1.78, 1.9, cx + s * (d + .95), y, -wy - .13, 0, br); } }
    // framed panels on the wing ends: glass, strips and frame all stand in front of the floor bands (0.3 m proud of the wall)
    for (const s of [-1, 1]) { const wy = s < 0 ? Math.max(...r.filter(p => p[0] < cx - RI).map(p => p[1])) : fy, X = cx + s * (RI + RO) / 2, y0 = 7.6, y1 = 34.2 * TOP / 41.2, Z = -wy;
      for (let k = 0; k < 4; k++) { const w = 14.2 - k, t = .5, o = 1.25 - k * .2, a = y0 + k * .45, bb = y1 - k * .45; for (const q of [-1, 1]) bit(M.pale, t, bb - a, o, X + q * (w - t) / 2, (a + bb) / 2, Z - o / 2 - .1); bit(M.pale, w, .45, o, X, bb - .22, Z - o / 2 - .1); bit(M.pale, w, .45, o, X, a + .22, Z - o / 2 - .1); }
      const a = y0 + 1.8, n = 13, u = (y1 - y0 - 3.6) / n; cube(10.2, y1 - y0 - 3.6, .4, M.cbGlass, X, a, Z - .3); for (let i = 0; i < n; i += 2) bit(M.taupe, 10.2, u, .5, X, a + (i + .5) * u, Z - .45); if (!lite) for (let i = 1; i < n; i += 2) for (let j = 0; j < 6; j++) bit(M.frame, .09, u, .2, X - 4.25 + j * 1.7, a + (i + .5) * u, Z - .5); }
    // rooftop: curved terrace under a terracotta canopy, and a stair block at either end
    put(ext(seg(RI + 5, RI + 12, .82, Math.PI - .82), .35), M.cornice, 0, TOP + 3.2, 0); for (const rr of [RI + 5, RI + 12]) put(ext(seg(rr - .25, rr + .25, .8, Math.PI - .8), .75), M.white, 0, TOP + 2.9, 0);
    for (let i = 0; i < 17; i++) { const a = .84 + i * .0914; for (const rr of [RI + 5, RI + 12]) { const [x, z] = P(rr, a); bit(M.white, .55, 3, .55, x, TOP + 1.5, z, a); } }
    for (const [a, c] of [[.5, .8], [Math.PI - .8, Math.PI - .5]]) { put(ext(seg(RI + 6, RI + 13, a, c), 3), M.white, 0, TOP, 0); put(ext(seg(RI + 5.4, RI + 13.6, a - .015, c + .015), .35), M.conc, 0, TOP + 3, 0); }
    // the lens-shaped canopy over the entrance: two glazed floors on tall piers, out into the court
    const ly = cy - RI + 6.5, at = f => .9 + f * FH + 1.95, lens = e => { const p = new THREE.Shape(); p.moveTo(cx - 20 - e, ly); p.absellipse(cx, ly, 20 + e, 12 + e, Math.PI, 0, true); p.lineTo(cx + 10, ly - 8.5); p.lineTo(cx - 10, ly - 8.5); p.closePath(); return p; };
    for (const f of [2, 3, 4]) { put(ext(lens(0), 1.5), M.white, 0, at(f) + .2, 0); put(ext(lens(.18), .24), M.white, 0, at(f), 0); } put(ext(lens(-.6), at(4) - at(2)), M.cbGlass, 0, at(2) + .3, 0); put(ext(lens(-.7), .08), M.conc, 0, at(4) + 1.72, 0);
    for (let i = 0; i < 26; i++) { const t = .1 + i * .1177, x = cx + Math.cos(t) * 19.45, z = -(ly + Math.sin(t) * 11.45); for (const f of [3, 4]) bit(M.frame, .09, 1.95, .16, x, .9 + f * FH + .97, z, Math.atan2(Math.cos(t) / 20, -Math.sin(t) / 12)); }
    // the entrance: both glazed floors of the canopy and the hall below it are lit right across
    for (let i = 0; i < 25; i++) { const t = .1 + (i + .5) * .1177, x = cx + Math.cos(t) * 19.47, z = -(ly + Math.sin(t) * 11.47), w = Math.hypot(19.4 * Math.sin(t), 11.4 * Math.cos(t)) * .1177 - .12; for (const f of [3, 4]) lamp(2, w, 1.9, x, .9 + f * FH + .97, z, Math.atan2(Math.cos(t) / 19.4, -Math.sin(t) / 11.4), .92); }
    for (let a = 1.065; a < Math.PI - 1.04; a += .05) { const [x, z] = P(RI - 1.12, a); for (const [y0, y1] of [[.75, 3.15], [3.5, 6.55], [6.9, at(2)]]) if (y1 - y0 > .4) lamp(2, .05 * RI - .24, y1 - y0, x, (y0 + y1) / 2, z, a - Math.PI / 2, .9); }
    for (let i = 0; i < 8; i++) { const t = .2 + i * .392; cube(1.35, at(2), 1.35, M.tan, cx + Math.cos(t) * 18, 0, -(ly + Math.sin(t) * 10)); } for (const x of [-9, -3, 3, 9]) cube(1.2, at(2), 1.2, M.tan, cx + x, 0, -(ly - 1.5));
    put(ext(seg(RI - 1.05, RI + .45, 1.02, Math.PI - 1.02), at(2)), M.cbGlass, 0, 0, 0); for (let a = 1.04; a < Math.PI - 1.02; a += .05) { const [x, z] = P(RI - 1.1, a); bit(M.steel, .2, at(2), .12, x, at(2) / 2, z, a); } for (const y of [3.2, 6.6]) put(ext(seg(RI - 1.25, RI - .55, 1.02, Math.PI - 1.02), .25), M.steel, 0, y, 0);
    for (let i = 0; i < 4; i++) put(ext(lens(1.6 - i * .5), .16), M.conc, 0, .12 + i * .15, 0);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) bit(M.steel, 1.8, 1.5, 1.8, cx + s * (RO - 16 + (i % 3) * 2.6), TOP + .7, -(cy - 7 - Math.floor(i / 3) * 3));
  }
}
