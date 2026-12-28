// The countdown, flown by drones: every number is a small swarm of lights above its own launch pad.
// They rise from the pad the first time it comes into view, and fly to their new places whenever a digit changes.
// One small canvas for each number, drawn only while its own lights move: the days' stands still for a whole day.
const FONT = ['01110100011000110001100011000101110', '00100011000010000100001000010001110', '01110100010000100010001000100011111', '01110100010000100110000011000101110', '00010001100101010010111110001000010', '11111100001111000001000011000101110', '01110100001000011110100011000101110', '11111000010001000100010000100001000', '01110100011000101110100011000101110', '01110100011000101111000010000101110'];
const SPOTS = FONT.map(f => [...f].flatMap((c, i) => c === '1' ? [[i % 5, Math.floor(i / 5)]] : []));
const N = Math.max(...SPOTS.map(s => s.length)), TIME = 720, ROWS = 10.4, SIDE = 2;

// each light of a digit takes the nearest free place of the next one; those left over double up
function assign(from, digit) {
  const free = Array.from({ length: N }, (_, i) => SPOTS[digit][i % SPOTS[digit].length]), out = Array(N);
  from.map((p, i) => i).forEach(i => { let best = 0, d = 1e9; free.forEach((s, k) => { const q = (s[0] - from[i][0]) ** 2 + (s[1] - from[i][1]) ** 2; if (q < d) { d = q; best = k; } }); out[i] = free.splice(best, 1)[0]; });
  return out;
}

export function droneClock(root, still) {
  const light = () => document.documentElement.classList.contains('light');
  const units = [...root.querySelectorAll('.du')].map((el, u) => {
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'); let shown = '', want = '', lights = [], raf = 0, w = 0, h = 0, t0 = 0;
    const size = () => { const r = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = Math.round(w * r); cv.height = Math.round(h * r); g.setTransform(r, 0, 0, r, 0, 0); };
    const draw = now => {
      raf = 0; if (!w) size(); if (!w) return; g.clearRect(0, 0, w, h);
      const cols = shown.length * 6 - 1 + SIDE * 2, c = Math.min(w / cols, h / ROWS), x0 = (w - (cols - SIDE * 2 - 1) * c) / 2, y0 = c * 1.2, day = light(), core = day ? (u === 3 ? '#0c7472' : '#11182c') : (u === 3 ? '#5fdcd6' : '#ffc65c'), glow = day ? (u === 3 ? '#38b8b540' : '#ffbf5080') : (u === 3 ? '#38b8b538' : '#ffbf5030');
      let moving = false; const at = [];
      lights.forEach(d => d.a.forEach((a, i) => {
        const b = d.b[i], k = still ? 1 : Math.min(1, Math.max(0, (now - d.t - i * 9) / TIME)), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; if (k < 1) moving = true;
        const dx = b[0] - a[0], dy = b[1] - a[1], bend = Math.sin(e * Math.PI) * .28 * (i % 2 ? 1 : -1); // a little arc, so they fly round each other
        const px = a[0] + dx * e - dy * bend, py = a[1] + dy * e + dx * bend; d.p[i] = [px, py]; at.push([x0 + (d.x + px) * c, y0 + py * c]);
      }));
      g.fillStyle = glow; for (const [x, y] of at) { g.beginPath(); g.arc(x, y, c * .74, 0, 7); g.fill(); }
      g.fillStyle = core; for (const [x, y] of at) { g.beginPath(); g.arc(x, y, c * .36, 0, 7); g.fill(); }
      if (!day) { g.fillStyle = '#fffaf0'; for (const [x, y] of at) { g.beginPath(); g.arc(x, y, c * .15, 0, 7); g.fill(); } }
      if (moving) raf = requestAnimationFrame(draw);
    };
    const go = () => { raf ||= requestAnimationFrame(draw); };
    const fly = () => {
      if (want === shown) return; const now = performance.now(), fresh = want.length !== shown.length, pad = shown === '';
      lights = [...want].map((ch, i) => {
        const old = lights[i]; if (!fresh && shown[i] === ch) return old;
        const a = fresh ? Array.from({ length: N }, (_, k) => [2 + (k % 5 - 2) * .7, 8.2]) : old.p.slice(); return { x: i * 6, a, p: a.slice(), b: assign(a, +ch), // from wherever it is just now
          t: pad ? now + i * 140 + u * 160 : now };
      });
      shown = want; cv.dataset.shows = shown; go();
    };
    new ResizeObserver(() => { size(); if (shown) { cancelAnimationFrame(raf); draw(performance.now()); } }).observe(cv);
    return { set(v) { want = v; if (seen) fly(); }, go, fly };
  });
  let seen = false; new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) units.forEach(u => u.fly()); }, { threshold: .2 }).observe(root);
  new MutationObserver(() => units.forEach(u => u.go())).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); // day and night
  return v => v.forEach((s, i) => units[i].set(s));
}
