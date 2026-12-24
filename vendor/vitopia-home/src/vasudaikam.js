// Vasudaikam, below the painting: the rally walk, the Yantra-Gen pattern maker and the state banners.
// Markup comes from `rallyPage()`; `mountVasudaikam()` brings it to life and returns a function that stops it.
import { PARADE, WEAVES, CULTURAL_MAIL } from './data.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rad = d => d * Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const garland = `<svg class="garland" viewBox="-110 -110 220 220" aria-hidden="true">${Array.from({ length: 72 }, (_, i) => { const a = i * Math.PI / 36; return `<circle cx="${(103 * Math.cos(a)).toFixed(1)}" cy="${(103 * Math.sin(a)).toFixed(1)}" r="${i % 6 ? 3.6 : 5.2}" fill="${i % 6 ? (i % 2 ? '#ffb43c' : '#f5873f') : '#ff4f93'}"/>`; }).join('')}</svg>`;
const petals = `<div class="petals" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 37 + 5) % 100}%;--d:${(7 + i * 13 % 6).toFixed(1)}s;--w:${(-i * 1.7).toFixed(1)}s;--s:${(.7 + i * 7 % 5 * .14).toFixed(2)};--c:${['#ffb43c', '#ff7a3c', '#ff4f93'][i % 3]}"></i>`).join('')}</div>`;

// ---------- weave banners
const CLOTH = {
  zari: ['#1f6f6b', '<path d="M0 10h60M0 14h60" stroke="#e8bd55" stroke-width="2"/><path d="M0 40h60" stroke="#17524f" stroke-width="10"/>'],
  ikat: ['#8e1f2f', '<path d="M30 4 54 30 30 56 6 30Z" fill="none" stroke="#f6ead2" stroke-width="5" stroke-dasharray="5 2"/><path d="M30 20 40 30 30 40 20 30Z" fill="#1c1b2e"/>'],
  kasavu: ['#f5ecd6', '<path d="M0 8h60" stroke="#c9962f" stroke-width="7"/><path d="M0 18h60" stroke="#c9962f" stroke-width="2"/>'],
  temple: ['#5a1f6b', '<path d="M0 60 15 28 30 60 45 28 60 60Z" fill="#e8b84a"/><circle cx="15" cy="14" r="3" fill="#e8b84a"/><circle cx="45" cy="14" r="3" fill="#e8b84a"/>'],
  bandhani: ['#c9302c', '<g fill="none" stroke="#fff1cf" stroke-width="3"><circle cx="15" cy="15" r="4"/><circle cx="45" cy="15" r="4"/><circle cx="30" cy="30" r="4"/><circle cx="15" cy="45" r="4"/><circle cx="45" cy="45" r="4"/></g>'],
  leheriya: ['#f0a32c', '<path d="M-10 20 20-10M-10 50 50-10M-10 80 80-10M20 80 80 20M50 80 80 50" stroke="#d1376b" stroke-width="8"/><path d="M-10 35 35-10M-10 65 65-10M5 80 80 5M35 80 80 35" stroke="#1d7d74" stroke-width="3"/>'],
  phulkari: ['#a8342a', '<path d="M30 2 44 16 30 30 16 16ZM30 30 44 44 30 58 16 44Z" fill="#f2b233"/><path d="M0 16 14 30 0 44ZM60 16 46 30 60 44Z" fill="#e45a8b"/>'],
  gamosa: ['#f8f3ea', '<path d="M30 12v36M20 22h20M14 34h32M22 46h16" stroke="#c8202c" stroke-width="5"/><path d="M0 2h60" stroke="#c8202c" stroke-width="4"/>'],
};
const banner = ([k, weave, state], i) => `<li style="--i:${i}"><svg viewBox="0 0 120 190" aria-hidden="true"><defs><pattern id="w-${k}" width="40" height="40" patternUnits="userSpaceOnUse" viewBox="0 0 60 60"><rect width="60" height="60" fill="${CLOTH[k][0]}"/>${CLOTH[k][1]}</pattern></defs>
  <path class="cloth" d="M8 10H112V182L60 156 8 182Z" fill="url(#w-${k})"/><path class="pole" d="M0 8H120"/></svg><b>${state}</b><span>${weave}</span></li>`;

const mail = `mailto:${CULTURAL_MAIL}?subject=${encodeURIComponent('Vasudaikam 2027: our state contingent')}`;

export const rallyPage = () => `
<section class="rally" id="parade" style="--n:${PARADE.length}"><div class="pin">
  <div class="steps"><div class="mode" role="group" aria-label="Festival side"><span aria-current="page">Cultural</span><a href="/sports">Sports</a></div><h2>Walk the rally</h2>
    <ol>${PARADE.map(([, t, d], i) => `<li class="${i ? '' : 'on'}"><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol></div>
  <div class="window" role="img" aria-label="Vasudaikam: people in the dress of their states, a dhol player, a painted jeep and a rangoli under a marigold gate">
    <img src="/art/rally.webp" srcset="/art/rally_m.webp 1000w, /art/rally.webp 1615w" sizes="(max-width: 1000px) 340px, 1615px" alt="" decoding="async" draggable="false">${petals}</div>
</div></section>

<section class="yantra" id="yantra"><div class="wrap">
  <div class="dish">${garland}<canvas id="yantra-cv" width="1100" height="1100" role="img" aria-label="A rice-flour pattern drawing itself from the settings beside it"></canvas></div>
  <div><h2>Yantra-Gen</h2>
    <p class="lede">Teams of two or three code a geometric pattern, then draw it on the courtyard floor in rice flour. Try one here first.</p>
    <form class="dials"><label>Symmetry <output></output><input type="range" name="n" min="6" max="24" value="12"></label><label>Rings <output></output><input type="range" name="r" min="2" max="5" value="4"></label><label>Twist <output></output><input type="range" name="t" min="0" max="30" value="8"></label></form>
    <div class="btns"><button type="button" class="btn" data-new>Draw a new one</button><a class="btn ghost" href="/passes">Register a team</a></div>
    <p class="note">Day 4 at 09:00, Central Lawn. ₹40,000 prize pool.</p></div>
</div></section>

<section class="states"><div class="wrap"><div class="rule"><h2>Walk with your state</h2></div>
  <ul class="weaves">${WEAVES.map(banner).join('')}</ul>
  <div class="join"><p>Contingents form up by state, in their own dress and to their own music. Write to the cultural desk to add yours.</p><a class="btn" href="${mail}">Write to the cultural desk</a></div></div></section>`;

// ---------- behaviour
export function mountVasudaikam({ reduced, lite }) {
  const box = $('#page'), off = [], on = (el, n, f, o) => { el.addEventListener(n, f, o); off.push(() => el.removeEventListener(n, f, o)); };
  // runs only while its section is on screen
  const whileSeen = (el, frame) => {
    let id = 0, last = 0; const tick = t => { id = requestAnimationFrame(tick); if (lite && t - last < 28) return; frame(t / 1000, Math.min(.05, (t - last) / 1000)); last = t; };
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(id); id = 0; if (e.isIntersecting) { if (reduced) frame(0, 1); else id = requestAnimationFrame(tick); } }, { rootMargin: '80px' });
    io.observe(el); off.push(() => { io.disconnect(); cancelAnimationFrame(id); });
  };
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .22 });
  $$('.yantra, .states', box).forEach(s => seen.observe(s)); off.push(() => seen.disconnect());
  const idle = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('idle', !e.isIntersecting)), { rootMargin: '120px' });
  $$('.rally, .yantra, .states', box).forEach(s => idle.observe(s)); off.push(() => idle.disconnect());

  rally(box, on, whileSeen, reduced, off);
  yantra(box, whileSeen, reduced, lite);
  return () => off.forEach(f => f());
}

// scrolling walks the length of the rally, from the gate to the rangoli
function rally(box, on, whileSeen, reduced, off) {
  const X0 = 1560, AW = 1016, AH = 1061, sec = $('.rally', box), win = $('.window', sec), im = $('img', win), pin = $('.pin', sec), li = $$('li', sec), n = PARADE.length;
  let stop = -1, was = '', W = 1, H = 1, runs = 1, tall = false;
  const mix = (p, q, e) => p.map((v, i) => v + (q[i] - v) * e);
  const frame = t => {
    const f = clamp(-sec.getBoundingClientRect().top / runs, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(f)), e = clamp((f - i - .18) / .64, 0, 1), m = e * e * (3 - 2 * e);
    const now = Math.round(f); if (now !== stop) { stop = now; li.forEach((l, j) => l.classList.toggle('on', j === now)); }
    const [x, y, w] = mix(PARADE[i][0], PARADE[i + 1][0], m), z = Math.max(W / Math.min(w, AW), H / AH * (tall ? 1.75 : 1)) * (reduced ? 1.02 : 1.025 + .02 * Math.sin(t * .35));   // a slow breath, so the picture is never quite still
    const tx = clamp(W / 2 - (x - X0) * z, W - AW * z, 0), ty = clamp(H / 2 - y * z, H - AH * z, 0), css = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${z.toFixed(4)})`;
    if (css !== was) im.style.transform = was = css;
  };
  const measure = () => { W = win.clientWidth; H = win.clientHeight; tall = H > W * 1.1; runs = Math.max(1, sec.offsetHeight - pin.offsetHeight); frame(0); };
  measure(); const ro = new ResizeObserver(measure); ro.observe(win); off.push(() => ro.disconnect());
  whileSeen(sec, frame); if (reduced) on(window, 'scroll', () => frame(0), { passive: true });
}

// a kolam that lays itself down grain by grain, every arm at once
function yantra(box, whileSeen, reduced, lite) {
  const cv = $('#yantra-cv', box), c = cv.getContext('2d'), form = $('.dials', box), C = 550, POW = ['#ffb43c', '#f0577f', '#58c7b4', '#f5873f', '#ff8fb6'];
  let parts = [], part = 0, at = 0, n, rings, twist, started = false;
  if (lite) { cv.width = cv.height = 800; c.scale(800 / 1100, 800 / 1100); }
  const build = () => {
    n = +form.elements.n.value; rings = +form.elements.r.value; twist = +form.elements.t.value; parts = []; part = at = 0;
    const R0 = 78, step = (478 - R0) / rings, P = (r, a) => [C + r * Math.cos(a), C + r * Math.sin(a)];
    parts.push({ m: n, f: (u, a) => P(R0 * (.62 + .38 * Math.cos(u * Math.PI * 2)), a + (u - .5) * Math.PI * 2 / n), steps: 40, fill: POW[0] });
    for (let j = 0; j < rings; j++) {
      const m = j > 1 && n < 17 ? n * 2 : n, slice = Math.PI * 2 / m, r0 = R0 + step * j + 6, r1 = r0 + step * .86, base = (j % 2 ? .5 : 0) * slice + rad(twist) * j, bow = rad(twist) * .6;   // outer rings carry twice the petals
      const petal = (k, v0, v1) => (u, a) => { const v = u < .5 ? u * 2 : 2 - u * 2, w = Math.sin(v * Math.PI) * (1.12 - v * .5) * (u < .5 ? -1 : 1), q = v0 + (v1 - v0) * v; return P(r0 + (r1 - r0) * q, a + base + w * k * slice + bow * q); };
      parts.push({ m, f: petal(.44, 0, 1), steps: 64, fill: POW[j % POW.length] }, { m, f: petal(.2, .2, .72), steps: 34, fill: POW[(j + 2) % POW.length], dot: [r0 + (r1 - r0) * .86, base + bow * .86, 2.5 + step * .02] });
      for (const s of [1, -1]) parts.push({ m, f: (u, a) => P(r1 + 4 + s * step * .08 * Math.cos(u * Math.PI * 2), a + base + u * slice), steps: 30 });
    }
    parts.push({ m: n * 2, f: (u, a) => P(496 + 16 * Math.sin(u * Math.PI), a + u * Math.PI / n), steps: 34 });
    c.clearRect(0, 0, 1100, 1100);
    $$('output', form).forEach((o, i) => { o.textContent = [n, rings, twist + '°'][i]; });
  };
  const grain = (x, y) => { c.globalAlpha = .55 + Math.random() * .45; const s = 1.6 + Math.random() * 2.2; c.fillRect(x + (Math.random() - .5) * 3.4 - s / 2, y + (Math.random() - .5) * 3.4 - s / 2, s, s); };
  const advance = many => {
    while (many-- > 0 && part < parts.length) {
      const p = parts[part], sl = Math.PI * 2 / p.m;
      c.fillStyle = '#fbf6ea'; for (let a = 0; a < p.m; a++) for (let q = 0; q < 5; q++) { const [x, y] = p.f((at + q / 5) / p.steps, a * sl); grain(x, y); }
      if (++at >= p.steps) {
        if (p.fill) for (let a = 0; a < p.m; a++) { c.beginPath(); for (let i = 0; i <= 40; i++) c.lineTo(...p.f(i / 40, a * sl)); c.globalAlpha = .8; c.fillStyle = p.fill; c.fill(); if (p.dot) { const [r, b, s] = p.dot; c.globalAlpha = 1; c.fillStyle = '#fbf6ea'; c.beginPath(); c.arc(C + r * Math.cos(a * sl + b), C + r * Math.sin(a * sl + b), s, 0, 7); c.fill(); } }
        part++; at = 0;
      }
    }
    c.globalAlpha = 1;
  };
  build(); form.addEventListener('submit', e => e.preventDefault()); form.addEventListener('input', () => { build(); if (reduced) advance(1e4); });
  $('[data-new]', box).onclick = () => { const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); form.elements.n.value = r(6, 20); form.elements.r.value = r(2, 5); form.elements.t.value = r(0, 26); build(); if (reduced) advance(1e4); };
  whileSeen(cv, () => { if (reduced && !started) { started = true; advance(1e4); } else advance(lite ? 5 : 3); });
}
