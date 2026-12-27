import { gpu } from '../../../src/lib/gpu.ts';
import '@fontsource-variable/roboto-condensed';
import '@fontsource/lilita-one/latin-400.css';
import './style.css';
import './vasudaikam.css';
import Lenis from 'lenis';
import { mountShowcase, shotsOf } from './showcase.js';
import { mountZones } from './zones.js';
import { ROUTES, SIGNS, WHO } from './routes.js';
import { PAGES, slots, footer, keep } from './pages.js';
import { createRadio, STATIONS } from './radio.js';
import { createWebRadio } from './webradio.js';
import { drawPass, passId } from './pass.js';
import { mountVasudaikam } from './vasudaikam.js';
import { initBooking } from './booking.js';
import { START, CONVENOR_MAIL, ZONES, PLACES, VIDEOS } from './data.js';
import { createSong, mutedFilm } from './song.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, page = $('#page'), root = document.documentElement, lite = root.classList.contains('lite');   // lite: a phone or tablet
if (!$('#foot').childElementCount) $('#foot').innerHTML = footer();   // inside the VITopia site its own footer stands here
// Inside the VITopia website this script runs the home page only. Every other link opens the site's own page.
root.dataset.vxBoot = '1';
const OURS = { '/stage': '/culturals', '/vasudaikam': '/culturals', '/campus': '/campus-map', '/passes': '/registration', '/travel': '/transportation' };
const ours = p => OURS[p] ?? p;
// inside the website this page sits in a frame: other pages open in the page around it, so the song and menus stay put
// looked up at each click, so a site that was slow to start is still found; without it the whole window goes there, never just the frame
const leave = (href, zone) => { $('.burger').setAttribute('aria-expanded', 'false'); let site, win = window; try { if (window.parent !== window) { site = window.parent.__vx; win = window.parent; void win.location.href; } } catch { win = window; } if (site) site.go(href, zone); else win.location.assign(href); };
const homePath = p => p === '/' || p === '/vx-home';
const relink = (box = document) => $$('a[href^="/"]', box).forEach(a => { const u = new URL(a.href); if (u.origin === location.origin && OURS[u.pathname]) a.setAttribute('href', OURS[u.pathname] + u.search + u.hash); });
relink();
const wait = ms => new Promise(r => setTimeout(r, ms));
let toastT; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); };

// ---------- smooth scroll
const lenis = reduced || matchMedia('(pointer: coarse)').matches ? null : new Lenis({ lerp: .11 });
if (lenis) { const f = t => { lenis.raf(t); requestAnimationFrame(f); }; requestAnimationFrame(f); }
const scrollTo = (y, now) => (lenis ? lenis.scrollTo(y, { immediate: now, force: true }) : typeof y === 'number' ? window.scrollTo({ top: y, behavior: now ? 'instant' : 'smooth' }) : window.scrollTo({ top: y.getBoundingClientRect().top + scrollY, behavior: 'smooth' }));
const toHash = h => { const el = h.length > 1 && document.getElementById(h.slice(1)); if (el) scrollTo(Math.max(0, el.getBoundingClientRect().top + scrollY - Math.max(0, $('.nav').getBoundingClientRect().bottom + 22 - parseFloat(getComputedStyle(el).paddingTop)))); return !!el; };   // the heading lands under the bar, not behind it

// ---------- how much of the page has been seen: the line under the bar and the ring round the arrow
const line = $('.pline i'), up = $('#totop'), ring = $('.ring', up), pct = $('b', up); let shown = -1, run = 0;
const measure = () => { run = root.scrollHeight - innerHeight; progress(); };
function progress() {
  const p = run > 4 ? Math.min(1, Math.max(0, scrollY / run)) : 0, n = Math.round(p * 100);
  line.style.transform = `scaleX(${p})`; up.classList.toggle('on', scrollY > 240); root.classList.toggle('past', scrollY > innerHeight * .6);
  if (n !== shown) { shown = n; ring.style.strokeDasharray = `${n} 100`; pct.textContent = n + '%'; up.setAttribute('aria-label', `Back to top. ${n}% of the page seen`); }
}
addEventListener('scroll', progress, { passive: true }); addEventListener('resize', measure); new ResizeObserver(measure).observe(page);
up.onclick = () => { scrollTo(0); page.focus({ preventScroll: true }); };

// ---------- campus files: start the download early, when a campus link is pointed at or tapped,
// and when the browser is idle on a fast connection (never with data saver on)
let warmed = false; const warmCampus = () => { if (warmed) return; warmed = true; import('./campus.js').then(m => m.warm()).catch(() => { warmed = false; }); };
for (const ev of ['pointerover', 'touchstart', 'focusin']) addEventListener(ev, e => { if (e.target.closest?.('a[href="/campus"]')) warmCampus(); }, { passive: true });
// the 3D campus (~1.7 MB) loads only when someone heads for it: hovering a link to it, or the map coming into view
const fast = () => { const cn = navigator.connection; return !cn?.saveData && !/2g/.test(cn?.effectiveType || ''); };

// ---------- radio
const radio = createRadio(sync), dock = $('#radio');
$('#stations').innerHTML = STATIONS.map((s, i) => `<button type="button" data-st="${i}"><b>${s.name}</b><span>${s.mood}</span></button>`).join('');
const song = createSong(VIDEOS.song);
// the song card keeps clear of the page's own cards and buttons: if it would sit on one, it moves up (or else left) to the nearest free spot
{ const box = $('#song'); let q = 0;
  const dodge = () => { q = 0; if (!box || box.hidden) return; box.style.translate = ''; const r = box.getBoundingClientRect(), top = ($('.nav')?.getBoundingClientRect().bottom || 0) + 8;
    const obs = $$('.hud.launch, .hud.map, [data-who]:not(.off), .ctext, .zhero .htext, .stops > div, .title').map(e => e.getBoundingClientRect()).filter(o => o.width > 2 && o.bottom > 0 && o.top < innerHeight);
    const hit = (dx, dy) => obs.some(o => r.left + dx < o.right + 6 && r.right + dx > o.left - 6 && r.top + dy < o.bottom + 6 && r.bottom + dy > o.top - 6);
    if (!hit(0, 0)) return;
    for (let dy = -8; r.top + dy > top; dy -= 8) if (!hit(0, dy)) return void (box.style.translate = `0 ${dy}px`);
    for (let dx = -8; r.left + dx > 8; dx -= 8) if (!hit(dx, 0)) return void (box.style.translate = `${dx}px 0`); };
  const soon = () => { if (!q) q = requestAnimationFrame(dodge); };
  addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon);
  if (box) new MutationObserver(soon).observe(box, { attributes: true, attributeFilter: ['class', 'hidden'] });
  window.__dodge = () => setTimeout(soon, 400); setInterval(soon, 700); }   // and twice a second, since the page's cards slide in and the people's buttons move
let radioWas = false, filmOpen = false;
function sync(r) {
  if (r.on !== radioWas) { radioWas = r.on; song.hold(r.on || filmOpen); }   // the radio and the song never play over each other
  $$('[data-st]').forEach((b, i) => b.setAttribute('aria-pressed', i === r.station)); root.classList.toggle('on-air', r.on);
  const p = $('.play'); p.setAttribute('aria-pressed', r.on); p.setAttribute('aria-label', r.on ? 'Pause VITopia Radio' : 'Play VITopia Radio'); $('.rctl [data-play]').textContent = r.on ? 'Pause' : 'Play';
}
sync(radio);
// web radio: bulletins and the live show
const when = t => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const web = createWebRadio({ radio, toast,
  onNews(items, unread) { $('#news').innerHTML = items.slice(0, 5).map(n => `<li><time>${when(n.time)}</time><b>${esc(n.title)}</b><span>${esc(n.text)}</span></li>`).join('') || '<li><span>No updates yet.</span></li>'; const b = $('.badge'); b.hidden = !unread; b.textContent = unread; if (!dock.hidden && unread) web.markSeen(); },
  onLive(on, msg) { root.classList.toggle('live-on', on); $('[data-live]').textContent = on ? 'Stop live' : 'Listen live'; $('#livest').textContent = on ? 'On air now' : msg || 'Festival news and the live show'; if (msg) toast(msg); } });
if (!web.hasStream) $('#livest').textContent = 'Live show during the festival. News below.';
function openRadio(v) { dock.hidden = !v; $('[data-radio]').setAttribute('aria-expanded', v); if (v) { drawEq(); $('[data-close]').focus(); web.markSeen(); } }
function drawEq() {
  if (dock.hidden) return; requestAnimationFrame(drawEq);
  const c = $('#eq'), x = c.getContext('2d'), n = 28, w = c.width / n; x.clearRect(0, 0, c.width, c.height);
  radio.levels(n).forEach((v, i) => { const h = 6 + v * (c.height - 8); x.fillStyle = `hsl(${160 + i / n * 60} 80% 58%)`; x.fillRect(i * w + 3, c.height - h, w - 6, h); });
}
$('#vol').addEventListener('input', e => radio.setVolume(+e.target.value));

// ---------- scene (the blocky edition shows its artwork as a still picture instead)
const SKIN = import.meta.env.VITE_SKIN || '';
let opening = root.classList.contains('intro-on'), scene = null, signs = [], hoop = null, who = [], gap = null;
// the people's buttons stay in the open space between the map card and the countdown card (when those sit on the picture)
const measureGap = () => { gap = null; const m = $('.hero.home .map'), l = $('.hero.home .launch'); if (!m || !l || getComputedStyle(m).position !== 'absolute') return; gap = [m.getBoundingClientRect().right, l.getBoundingClientRect().left]; who.forEach(w => { w._w = null; }); };
let foot = null; addEventListener('resize', () => { foot = null; if (upright.matches || low.matches) who.forEach(w => { w._w = null; }); requestAnimationFrame(measureGap); });
const upright = matchMedia('(max-width: 760px) and (orientation: portrait)'), low = matchMedia('(max-width: 1179px) and (max-height: 500px) and (orientation: landscape)');   // low: a phone on its side
// wide screens: the buttons share one line, nudged sideways just enough not to touch. False when there is no room, or one is out of the picture
const level = at => {
  const row = [...at].sort((a, b) => a.x - b.x), half = a => a.hw / 1.05, lo = gap ? gap[0] + 9 : 8, hi = gap ? gap[1] - 9 : innerWidth - 8;
  if (row.some(a => a.x - a.hw < 1 || a.x + a.hw > innerWidth - 1) || row.reduce((n, a) => n + half(a) * 2 + 8, -8) > hi - lo) return false;
  const y = Math.min(...row.map(a => a.y)); let edge = lo;
  for (const a of row) { a.y = y; a.x = Math.max(a.x, edge + half(a)); edge = a.x + half(a) + 8; }
  edge = hi; for (const a of row.reverse()) { a.x = Math.min(a.x, edge - half(a)); edge = a.x - half(a) - 8; }
  return true;
};
const put = (el, css, off) => { if (el._css !== css) { el._css = css; el.style.cssText = css; el.classList.toggle('off', off); } };   // touch the page only when something moved
let settle; const calm = opening ? new Promise(r => { settle = r; }) : Promise.resolve();   // resolved when the opening's flight is over
const frames = n => new Promise(r => { const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); });
const boot = SKIN ? Promise.resolve(root.classList.add('flat')) : Promise.resolve().then(() => import('./thread.js')).then(m => m.openScene($('#gl'), {
  reduced, getAudio: radio.audio, calm,
  onFrame(project, ballAt, view) {
    if (view !== 'home') return;
    for (const s of signs) { const [l, t, r, b] = SIGNS[s.dataset.sign], [x, y] = project(l, t), [x1, y1] = project(r, b); put(s, `transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px);width:${(x1 - x).toFixed(1)}px;height:${(y1 - y).toFixed(1)}px`, x1 < 40 || x > innerWidth - 40); }
    foot ??= $('.scene')?.clientHeight || innerHeight;   // where the painting ends
    const at = who.map(w => { let [x, y] = project(...WHO[w.dataset.who], true); if (!w._w && w.offsetWidth) { w._w = w.offsetWidth * 1.05; w._h = w.offsetHeight; } const hw = (w._w || 60) / 2; if (!upright.matches) y = Math.min(y, innerHeight - (innerWidth < 1180 ? 128 : 52), foot - 40); if (gap) { const h = hw + 36; x = Math.max(gap[0] + h, Math.min(gap[1] - h, x)); } return { w, x, y, hw }; });
    if (upright.matches || low.matches) {   // phones: the three stand in one even row along the foot of the painting; on a phone held sideways, beside the song button or between the two cards
      const row = [...at].sort((a, b) => WHO[a.w.dataset.who][0] - WHO[b.w.dataset.who][0]), wide = a => a.hw * 2 / 1.05, from = !low.matches ? 0 : gap ? gap[0] : 140, to = low.matches && gap ? gap[1] : innerWidth, space = (to - from - row.reduce((n, a) => n + wide(a), 0)) / (row.length + 1); let x = from + space;
      for (const a of row) { a.x = x + wide(a) / 2; a.hw = wide(a) / 2; a.y = low.matches ? Math.min(innerHeight - 101, foot - 40) : foot - (a.w._h || 30) / 2 - 9; x += wide(a) + space; }
    }
    else if (level(at)) { /* one even row */ }
    else for (let i = 1; i < at.length; i++) for (let j = 0; j < i; j++) { const a = at[i], c = at[j], need = ((a.w._h || 40) + (c.w._h || 40)) / 2 + 6; if (Math.abs(a.x - c.x) < a.hw + c.hw + 6 && Math.abs(a.y - c.y) < need) a.y = c.y + (a.y <= c.y ? -need : need); }   // small laptops: a button that would land on another one steps above it (they stand at the foot of the painting, so below would be out of sight)
    if (!upright.matches && !low.matches && innerWidth < 1180) { const over = Math.max(0, ...at.map(a => a.y + (a.w._h || 40) / 2 - (innerHeight - 82))); for (const a of at) a.y -= over; }   // phones held sideways: all three move up together, clear of the bar at the bottom
    for (const { w, x, y, hw } of at) put(w, `transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`, x - hw < 1 || x + hw > innerWidth - 1);   // only buttons that fit whole on the screen (upright phones see the whole painting, so theirs are kept on it)
    if (hoop) { const [x, y, d] = ballAt(); put(hoop, `transform:translate(${(x - d / 2).toFixed(1)}px,${(y - d / 2).toFixed(1)}px);width:${d.toFixed(0)}px;height:${d.toFixed(0)}px`, x < (lite ? 76 : 20) || x > innerWidth - 20); }
  },
})).then(async s => {
  scene = s;
  // keep the title where the artwork has it, whatever the window size
  s.onLayout(l => { const S = root.style; S.setProperty('--tx', l.x(1287.5) + 'px'); S.setProperty('--ty', l.y(301) + 'px'); S.setProperty('--tw', 704 * l.k + 'px'); root.classList.toggle('tall', !l.wide); });
  // a phone short of memory may take the 3D away: show the still painting with its buttons until it comes back
  const gl = $('#gl'); gl.addEventListener('webglcontextlost', () => { root.classList.add('flat'); root.classList.remove('live'); }); gl.addEventListener('webglcontextrestored', () => { root.classList.remove('flat'); root.classList.add('live'); });
  s.flyTo(current().view, true); s.sleep(current().view !== 'home' || away); const drawn = s.start();
  // the first frames do the slow set-up work, so they run before the opening takes off; then the scene rests until it is needed
  await drawn; root.classList.add('live'); s.sleep(current().view !== 'home' || opening || away);
}).catch(e => { console.warn('3D scene unavailable, showing the still artwork', e); root.classList.add('flat'); });

// ---------- pages
const clean = p => p.replace(/\/(index\.html)?$/, '') || '/', current = () => ROUTES[clean(location.pathname) === '/vx-campus' ? '/campus' : clean(location.pathname)] ?? ROUTES['/'];
let cleanup = [], nav = 0;
// search and link previews follow the page: description, canonical address, og:title/description/url
const SITE = (import.meta.env.VITE_SITE_URL || location.origin).replace(/\/$/, '');
function meta(r, path) {
  const set = (sel, attr, v) => { const el = document.head.querySelector(sel); if (el) el.setAttribute(attr, v); };
  set('meta[name=description]', 'content', r.desc); set('meta[property="og:description"]', 'content', r.desc);
  set('meta[property="og:title"]', 'content', r.title); set('link[rel=canonical]', 'href', SITE + path); set('meta[property="og:url"]', 'content', SITE + path);
}
function render() {
  cleanup.forEach(f => f()); cleanup = [];
  const r = current(), path = clean(location.pathname);
  root.dataset.view = r.view; document.title = r.title; meta(r, path); if (!('ssr' in page.dataset)) page.innerHTML = PAGES[r.view](); delete page.dataset.ssr; relink(page); signs = $$('[data-sign]'); hoop = $('.ball'); who = $$('[data-who]'); requestAnimationFrame(measureGap); window.__dodge?.(); setTimeout(() => window.__dodge?.(), 1600);
  scene?.sleep(r.view !== 'home' || opening); root.classList.toggle('tpl', r.view !== 'home' && r.view !== 'campus');   // tpl: the inner-page template (template.css)
  $$('.nav a, .siderail a').forEach(a => { if (a.classList.contains('brand') || a.classList.contains('reg')) return; a.getAttribute('href') === path ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  ({ home: initHome, campus: initCampus, vasudaikam: () => cleanup.push(mountVasudaikam({ reduced, lite })), passes: initPass, contact: initMail, sports: () => initBooking(toast), team: () => mailForm('#joinf', f => [`Student team: ${f.desk.value}`, `${f.who.value}\n\n${f.body.value}`]), sponsors: () => { mailForm('#partnerf', f => [`Partnership: ${f.org.value} (${f.tier.value})`, f.body.value]); count(); } })[r.view]?.();
  if ($('[data-eds], .guest, [data-rise]')) cleanup.push(mountShowcase({ reduced }));
  cleanup.push(mountZones({ reduced, toast, slots }));
  tickCount();
}
async function go(href, push = true) {
  const u = new URL(href, location.href), id = ++nav; $('.burger').setAttribute('aria-expanded', 'false');
  if (clean(u.pathname) === clean(location.pathname) && push) { if (u.hash) { history.replaceState({}, '', u); toHash(u.hash); } else scrollTo(0); return; }
  if (push) history.pushState({}, '', u);
  root.classList.add('leaving'); if (!reduced) await wait(150); if (id !== nav) return;
  scrollTo(0, true); render(); const fly = current().view === 'campus' ? null : scene?.flyTo(current().view);
  // the camera leads, then the new page's text arrives
  if (!reduced && fly) await Promise.race([fly, wait(550)]); if (id !== nav) return;
  root.classList.remove('leaving'); page.focus({ preventScroll: true }); if (u.hash) toHash(u.hash);
}
addEventListener('popstate', () => go(location.href, false));
document.addEventListener('click', e => {
  const t = e.target.closest('a, button'); if (!t) return;
  if (t.matches('[data-film]')) return openFilm(t.dataset.film);
  if (t.matches('[data-shot]')) return openShot(t.closest('.wall').dataset.wall, +t.dataset.shot, t);
  if (t.matches('[data-live]')) { if (!web.hasStream) return toast('The live show goes on air during the festival. Updates are read out here meanwhile.'); return web.toggleLive(); }
  if (t.matches('[data-read]')) return web.readLatest();
  if (t.matches('[data-play]')) { web.stopLive(); return radio.toggle(); }
  if (t.matches('[data-radio]')) return openRadio(dock.hidden);
  if (t.matches('[data-close]')) { openRadio(false); $('[data-radio]').focus(); return; }
  if (t.dataset.st) { web.stopLive(); radio.tune(+t.dataset.st); radio.play(); return; }
  if (t.matches('.burger')) { t.setAttribute('aria-expanded', t.getAttribute('aria-expanded') !== 'true'); return; }
  if (t.tagName !== 'A' || t.target || e.metaKey || e.ctrlKey || e.shiftKey || t.origin !== location.origin) return;
  if (t.matches('.skip')) return;
  const to = new URL(t.href), dest = ours(clean(to.pathname)), hz = t.closest('#hero') && t.dataset.zone;
  // without a connection the browser would swap the whole site for its own error page
  if (!navigator.onLine && !homePath(dest) && dest !== clean(location.pathname)) { e.preventDefault(); return toast('You are offline. Pages open again when the connection is back.'); }
  if (hz && ZONES[hz]?.path) { e.preventDefault(); return zoneTo(hz); }   // the painting flies into that part of the scene first
  e.preventDefault();
  if (!homePath(dest) && dest !== clean(location.pathname)) return leave(dest + to.search + to.hash);
  if (to.hash) { history.replaceState({}, '', location.pathname + to.hash); toHash(to.hash); } else scrollTo(0);
});
// a tap beside the open menu closes it
addEventListener('pointerdown', e => { const b = $('.burger'); if (b.getAttribute('aria-expanded') === 'true' && !e.target.closest?.('.nav')) b.setAttribute('aria-expanded', 'false'); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!dock.hidden) openRadio(false); $('.burger').setAttribute('aria-expanded', 'false'); } });

// ---------- a zone of the hero: the painting flies into it, then that zone's page carries on from there
let zooming = false;
async function zoneTo(z) {
  if (zooming || !ZONES[z]?.path) return; zooming = true; root.classList.add('vx-zoom'); scrollTo(0, true);
  const fly = scene?.flyTo(z); if (fly && !reduced) await Promise.race([fly, wait(1900)]);
  leave(ours(ZONES[z].path), z); setTimeout(() => { zooming = false; root.classList.remove('vx-zoom'); scene?.flyTo('home', true); }, 3000);
}

// ---------- countdown
const pad = n => String(n).padStart(2, '0');
function tickCount() {
  const d = Math.max(0, START - Date.now()), v = [Math.floor(d / 864e5), Math.floor(d / 36e5) % 24, Math.floor(d / 6e4) % 60, Math.floor(d / 1e3) % 60];
  $$('[data-count]').forEach(el => {
    if (el.dataset.count === 'short') el.textContent = d ? `${pad(v[0])}D : ${pad(v[1])}H : ${pad(v[2])}M` : 'We are live';
    else if (!d) el.textContent = 'The gates are open';
    else { if (!el.children.length) el.innerHTML = ['days', 'hours', 'minutes', 'seconds'].map(u => `<span><b></b>${u}</span>`).join(''); $$('b', el).forEach((b, i) => { const s = pad(v[i]); if (b.textContent !== s) b.textContent = s; }); }
  });
}
setInterval(tickCount, 1000);

// ---------- home: hover a part of the campus to light it, click to fly there, drag to look around on a phone
// numbers count up the first time they come into view
function count() {
  const nums = $$('b[data-to]'), cio = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; cio.unobserve(en.target); const b = en.target, to = +b.dataset.to, p = b.dataset.plus ?? '', t0 = performance.now();
    const f = t => { const k = Math.min(1, Math.max(0, t - t0) / 1400); b.textContent = Math.round(to * (1 - (1 - k) ** 3)).toLocaleString('en-IN') + (k === 1 ? p : ''); if (k < 1 && b.isConnected) requestAnimationFrame(f); }; if (!reduced) { b.textContent = '0'; requestAnimationFrame(f); } }), { threshold: .6 });
  nums.forEach(b => cio.observe(b)); cleanup.push(() => cio.disconnect());
}

function initHome() {
  const hero = $('#hero'); let down = null, moved = 0;
  const free = e => !e.target.closest('a, .hud, .title');
  const mark = z => { scene?.hover(z); hero.style.cursor = z ? 'pointer' : ''; hero.dataset.zone = z ?? ''; $$('[data-mark]').forEach(a => a.classList.toggle('lit', a.dataset.mark === z)); };
  const inScene = e => e.clientY - hero.getBoundingClientRect().top > hero.offsetHeight * .42;
  hero.addEventListener('pointermove', e => {
    if (down) { const dx = e.clientX - down.x; moved += Math.abs(dx); down.x = e.clientX; scene?.panBy(dx); return; }
    if (e.pointerType !== 'mouse') return; const a = e.target.closest('[data-zone]'); mark(a && a !== hero ? a.dataset.zone : free(e) && inScene(e) ? scene?.zoneAt(e.clientX) ?? null : null);
  });
  hero.addEventListener('pointerleave', () => { down = null; mark(null); });
  hero.addEventListener('pointerdown', e => { if (free(e) && e.pointerType !== 'mouse') down = { x: e.clientX }; moved = 0; });
  for (const n of ['pointerup', 'pointercancel']) hero.addEventListener(n, () => { down = null; });
  hero.addEventListener('click', e => { if (scene && free(e) && inScene(e) && moved < 10) zoneTo(scene.zoneAt(e.clientX)); });
  $$('.ball, .sign', hero).forEach(a => { a.addEventListener('focus', () => mark(a.dataset.zone)); a.addEventListener('blur', () => mark(null)); });

  const tabs = $$('[data-day]'), show = i => { tabs.forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; }); $('#slots').innerHTML = slots(i); $('#slots').setAttribute('aria-labelledby', 't' + i); };
  tabs.forEach((t, i) => { t.onclick = () => show(i); t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = (i + d + tabs.length) % tabs.length; show(n); tabs[n].focus(); } }; }); if (tabs.length) show(0);

  count();
  { const mb = $('.map'); if (mb && false && fast()) { const mo = new IntersectionObserver(([en]) => { if (en.isIntersecting) { mo.disconnect(); warmCampus(); } }, { rootMargin: '200px' }); mo.observe(mb); cleanup.push(() => mo.disconnect()); } }
  const cv = $('#emblem'); let dead = false, off; const io = new IntersectionObserver(([en]) => { if (!en.isIntersecting) return; io.disconnect(); import('./emblem.js').then(async m => { if (dead) return; off = await m.mountEmblem(cv, reduced); cv.parentElement.classList.add('on'); if (dead) off(); }).catch(() => {}) /* the picture of the 0 stays */; }, { rootMargin: lite ? '1500px' : '600px' });
  io.observe(cv); cleanup.push(() => { dead = true; io.disconnect(); off?.(); });
}

// ---------- the 3D campus
function initCampus() {
  const box = $('.campus'), flags = $$('[data-flag]'), bar = $('.cload'); let dead = false, c, W = 0, H = 0, over = [], used = [], n = 0; flags.unshift(...flags.splice(flags.findIndex(f => f.dataset.flag === 'stage'), 1));   // where two labels want one place, the stage's stays
  // what lies over the picture: no label goes under the words, the buttons or the side bars
  const look = () => { const o = box.getBoundingClientRect(); W = o.width; H = o.height; over = $$('.ctext > *, .stops > div, .nav, .siderail, .socials, #song').map(e => e.getBoundingClientRect()).filter(r => r.width && r.height).map(r => [r.left - o.left - 8, r.top - o.top - 8, r.right - o.left + 8, r.bottom - o.top + 8]); for (const f of flags) f._s = [f.offsetWidth, f.offsetHeight]; };
  // is there room for a label w wide and h high standing on (x, y), with `stem` under it? If so it is taken
  const room = (x, y, w, h, stem = 0) => { const r = [x - w / 2, y - h, x + w / 2, y + stem]; if (r[0] < 8 || r[1] < 8 || r[2] > W - 8 || r[3] > H - 8 || [over, used].some(l => l.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]))) return false; used.push([r[0] - 4, r[1] - 4, r[2] + 4, r[3] + 4]); return true; };
  const ro = new ResizeObserver(look); ro.observe(box); ro.observe($('.ctext'));
  // a button pressed while the campus is still loading is kept, and does its work as soon as it can
  let asked1 = null; const early = e => { const b = e.target.closest('.stops button:not([data-zoom])'); if (!b) return; asked1?.removeAttribute('aria-busy'); asked1 = b; b.setAttribute('aria-busy', 'true'); }; box.addEventListener('click', early);
  const open = () => import('./campus.js').then(async m => {
    if (dead) return;
    c = await m.mountCampus($('#campus'), { reduced, alive: () => !dead, onProgress(p) { bar?.style.setProperty('--p', p.toFixed(3)); }, onFrame(project) { if (n++ % 30 === 0) look(); used = []; for (const f of flags) { const [px, y, ok] = project(m.MARKS[f.dataset.flag]), half = f._s[0] / 2, x = Math.max(half + 9, Math.min(W - half - 9, px)), on = ok && Math.abs(px - x) < half - 14 && room(x, y, ...f._s, 22), css = on ? `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` : ''; if (on && f._stem !== (f._stem = (px - x).toFixed(0))) f.style.setProperty('--stem', f._stem + 'px'); if (on && f._css !== css) f.style.transform = f._css = css; if (f._on !== on) f.classList.toggle('on', f._on = on); } return room; } });
    if (dead) return c.dispose();
    bar.classList.add('gone'); setTimeout(() => bar.remove(), 700);
    // walking the campus fills the screen: inside the website the page around this frame makes the frame that large (CampusPlace.tsx)
    const tell = on => { if (window.parent !== window) window.parent.postMessage({ vxWalk: on }, location.origin); }, goBtn = $('[data-walk]'); let on = null, asked = false;
    const walk = async () => { if (asked) return; asked = true; goBtn.disabled = true; tell(true); try { on = await c.walk({ from: $('[data-stop][aria-pressed=true]')?.dataset.stop, names: Object.fromEntries($$('[data-stop]').map(s => [s.dataset.stop, s.textContent])), facts: Object.fromEntries(Object.entries(PLACES).map(([k, s]) => [k, keep(s)])), left(near) { on = null; asked = false; goBtn.disabled = false; tell(false); if (dead) return; pickStop(near || 'overview'); goBtn.focus({ preventScroll: true }); } }); } catch (e) { console.warn('the walk could not start', e); asked = false; goBtn.disabled = false; tell(false); } };
    const back = e => { if (e.origin === location.origin && e.source === window.parent && e.data?.vxWalk === false) on?.leave(); }; addEventListener('message', back); cleanup.push(() => removeEventListener('message', back));
    const pickStop = k => { const b = $(`[data-stop="${k}"]`); if (!b) return; $$('[data-stop]').forEach(s => s.setAttribute('aria-pressed', s === b)); b.parentElement.scrollTo({ left: b.offsetLeft - (b.parentElement.clientWidth - b.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' }); c.flyTo(k); $('.cfact').innerHTML = keep(PLACES[k] ?? ''); if (window.parent !== window) window.parent.postMessage({ vxPlace: k }, location.origin); /* inside the website the line about the place stands under the map (CampusPlace.tsx) */ };
    box.addEventListener('click', e => { const b = e.target.closest('.stops button'); if (!b) return; if ('walk' in b.dataset) return void walk(); if (b.dataset.zoom) return c.zoom(+b.dataset.zoom); pickStop(b.dataset.stop); });
    const pressed = asked1 && 'walk' in asked1.dataset;
    box.removeEventListener('click', early); asked1?.removeAttribute('aria-busy'); asked1?.click();
    if (!pressed && (() => { try { return new URLSearchParams(window.parent.location.search).has('walk'); } catch { return false; } })()) walk();   // /campus-map?walk=1 goes straight in
  }).catch(e => { if (dead) return; console.warn('3D campus unavailable', e); $('.ctext p').textContent = 'The 3D view could not start on this device. Use the Google Maps link below instead.'; $('.stops').remove(); $('.cload')?.remove(); });
  cleanup.push(() => { dead = true; ro.disconnect(); c?.dispose(); });
  if (gpu() !== 'none') return void open();
  // no graphics chip: a picture first, and the 3D campus only for someone who asks for it
  const still = document.createElement('div'), go = document.createElement('button'); still.style.cssText = 'position:absolute;inset:0;z-index:1;display:grid;place-items:center;background:linear-gradient(#0b162200,#0b1622a0),url(/art/campus_wide.webp) center/cover'; go.type = 'button'; go.className = 'btn'; go.textContent = 'Open the 3D campus'; bar.style.display = $('.stops').style.display = 'none';
  go.onclick = e => { e.stopPropagation(); still.remove(); bar.style.display = $('.stops').style.display = ''; open(); }; still.append(go); box.append(still);
}

// ---------- passes
function initPass() {
  const f = $('#pass'), cv = $('#passcv'), box = $('.tilt'); let t;
  const val = () => ({ name: f.name.value || f.elements.name.value, track: f.elements.track.value });
  const draw = () => drawPass(cv, val()).catch(() => toast('The pass artwork did not load. Refresh to try again.'));
  f.elements.name.value = localStorage.getItem('pass-name') ?? ''; draw();
  f.addEventListener('input', () => { localStorage.setItem('pass-name', f.elements.name.value); clearTimeout(t); t = setTimeout(draw, 60); });
  f.addEventListener('submit', async e => {
    e.preventDefault(); await draw(); const v = val();
    cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${passId(v.name, v.track)}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Pass downloaded'); });
  });
  if (!reduced) { box.addEventListener('pointermove', e => { const r = box.getBoundingClientRect(); cv.style.transform = `rotateY(${((e.clientX - r.left) / r.width - .5) * 16}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 12}deg)`; }); box.addEventListener('pointerleave', () => { cv.style.transform = ''; }); }
}
// light / dark switch; the choice is remembered on this device
{ const sw = $('.theme'), meta = $('meta[name=theme-color]'), set = on => { root.classList.toggle('light', on); root.dataset.mode = on ? 'light' : 'dark'; sw.setAttribute('aria-checked', on); meta.content = on ? '#fbf5e8' : '#243143'; };
  const LIGHT_MODE = true;   // the same setting as in src/lib/theme/mode.ts
  const kept = () => { if (!LIGHT_MODE) return false; try { return localStorage.getItem('vitopia-theme') === 'light'; } catch { return false; } }; set(kept());
  addEventListener('storage', e => { if (LIGHT_MODE && e.key === 'vitopia-theme') set(e.newValue === 'light'); });   // changed on another page of the site, or in another tab
  sw.addEventListener('click', () => { const on = !root.classList.contains('light'); root.classList.add('theming'); set(on); try { localStorage.setItem('vitopia-theme', on ? 'light' : 'dark'); } catch {} setTimeout(() => root.classList.remove('theming'), 450); }); }

function mailForm(sel, make) { $(sel).addEventListener('submit', e => { e.preventDefault(); const [s, b] = make(e.target.elements); location.href = `mailto:${e.target.dataset.mail}?subject=${encodeURIComponent('VITopia 2027: ' + s)}&body=${encodeURIComponent(b)}`; }); }
function initMail() {
  $('#mail').addEventListener('submit', e => { e.preventDefault(); const f = e.target.elements; location.href = `mailto:${CONVENOR_MAIL}?subject=${encodeURIComponent('VITopia: ' + f.subject.value)}&body=${encodeURIComponent(f.body.value)}`; });
}

// ---------- the opening: the drone and its flag, then blur to clear
function behind(v) { for (const b of [$('.nav'), page, $('#foot'), up, $('.siderail'), $('.socials'), $('#song')]) b.inert = v; v ? lenis?.stop() : lenis?.start(); }
const wake = () => { opening = false; scene?.sleep(current().view !== 'home' || away); };
// the site keeps this page loaded while another page is open: it rests then, and comes back at the top, at once
let away = false;
try { if (window.frameElement?.hasAttribute('data-away')) { away = true; lenis?.stop(); } } catch {}
window.__vxRadio = () => openRadio(true);
window.__vxAway = (on) => { away = on; $('.burger').setAttribute('aria-expanded', 'false'); scene?.sleep(on || opening || current().view !== 'home'); if (on) lenis?.stop(); else { lenis?.start(); if (!zooming) { scrollTo(0); scene?.flyTo('home', true); } } };
// the song's disc covers the whole screen: the painting rests behind it
window.__vxRest = (on) => { scene?.sleep(on || opening || away || current().view !== 'home'); };
const clear = () => { root.classList.remove('intro-on', 'intro-out', 'towing'); $('#intro')?.remove(); };
if (opening) {
  const el = $('#intro'); behind(true);
  // "Click here to enter" (or Skip) is a click, so the song may start with sound right here
  try { sessionStorage.setItem('vx:intro', '1'); } catch {}
  // the site's 3D draws its first pictures behind the opening, then rests until the visitor enters, so nothing unseen slows the welcome down
  let entered = false, calmer = 0; boot.then(() => setTimeout(() => { if (!entered) scene?.sleep(true); }, 500)).catch(() => {});
  // the move itself comes first; the work of opening the page up again waits until it is over
  const done = () => { entered = true; clearTimeout(calmer); setTimeout(settle, 2600); (song.enter ?? song.play)(); root.classList.add('intro-out'); setTimeout(wake, 450); setTimeout(() => { clear(); behind(false); }, 1200); };
  let here = false, ask = null, asked = 0;
  const seen = () => { here = true; signs.forEach(k => removeEventListener(k, seen, true)); ask?.(); }, signs = ['pointermove', 'pointerdown', 'touchstart', 'keydown']; signs.forEach(k => addEventListener(k, seen, { capture: true, passive: true }));
  const welcome = () => { calmer = setTimeout(settle, 1000); // the beginning of the song is fetched when somebody is there: at the first movement of the mouse, key or touch, so it is ready when
    // "Click here to enter" is pressed. A finger gives no such warning, so on touch screens it comes once the welcome has stood for a moment
    ask = () => { ask = null; clearTimeout(asked); song.prepare(); }; asked = here ? setTimeout(() => ask?.(), 250) : matchMedia('(pointer: coarse)').matches ? setTimeout(() => ask?.(), 2500) : 0;
    const a = el.querySelector('.waudio'), box = $('#song'); let sync = () => a.setAttribute('aria-pressed', String(!box.classList.contains('on'))); a.onclick = () => { song.toggle ? song.toggle() : box.querySelector('.mute')?.click(); setTimeout(sync, 60); }; if (song.isOn) { sync = () => a.setAttribute('aria-pressed', String(!song.isOn())); const iv = setInterval(() => { if (!a.isConnected) clearInterval(iv); else sync(); }, 300); } else new MutationObserver(sync).observe(box, { attributes: true, attributeFilter: ['class'] }); sync(); };
  // Skip was pressed before this script was here; a slow start goes straight to the welcome screen; otherwise the drone flies first
  // (the very first visit is busy with the 3D for some five seconds even on a good connection, and should still get the flight)
  const [late, patience] = lite ? [6500, 5000] : [15000, 15000];   // milliseconds: for this script to arrive, then for the flight to get ready
  if (window.__vxSkip) done();
  else if (performance.now() > late) import('./welcome.js').then(m => m.showWelcome({ el, after: boot, wake: () => {}, welcome, done })).catch(done);
  else import('./intro.js').then(m => m.playIntro({ el, patience, ready: Promise.race([boot, wait(500)]), wake: () => {}, welcome, done })).catch(done);
} else { const el = $('#intro'); if (SKIN) setTimeout(() => el.remove(), 1900); else el.remove(); song.open?.(); song.prepare(); }

// ---------- the Vasudaikam film: opens whenever someone goes to the Vasudaikam page
// the aftermovie keeps its picture but takes the VITopia song for its music: the film plays muted, the song plays on
const FILMS = { vasudaikam: { id: VIDEOS.vasudaikam, name: 'Vasudaikam film' }, dance: { id: VIDEOS.dance, name: 'VITopia 2026 aftermovie', scored: true }, song: { id: VIDEOS.song, name: 'Welcome to VITopia 2026' } };
// the photographs, one at a time and large; the arrow keys turn them too
function openShot(year, i, from) {
  const m = $('#vmodal'), box = $('.vin', m), all = shotsOf(year); if (!all.length) return;
  const esc = s => { const d = document.createElement('i'); d.textContent = s; return d.innerHTML; };
  const show = (n, step) => { i = (n + all.length) % all.length; const p = all[i]; box.innerHTML = `<div class="shotbox"><img src="${p.big ?? p.src}" class="${p.still ? 'still' : ''}" alt="${p.alt}"><p>${p.cap || p.alt}<br>${i + 1} of ${all.length}</p><button type="button" data-step="-1" aria-label="Previous photo">‹</button><button type="button" data-step="1" aria-label="Next photo">›</button></div>`; m.setAttribute('aria-label', `Photos of VITopia ${esc(year)}`); if (step) $(`[data-step="${step}"]`, box).focus(); };
  const close = () => { m.hidden = true; box.innerHTML = ''; behind(false); lenis?.start(); removeEventListener('keydown', keys); if (from?.isConnected) from.focus({ preventScroll: true }); };
  const keys = e => { if (e.key === 'Escape') close(); const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) show(i + d, d); };
  m.classList.remove('scored'); m.hidden = false; behind(true); lenis?.stop(); show(i);
  m.onclick = e => { const b = e.target.closest('[data-step]'); if (b) return show(i + +b.dataset.step, b.dataset.step); if (e.target === m || e.target.closest('.vx')) close(); }; addEventListener('keydown', keys); $('.vx', m).focus();
}
function openFilm(kind = 'vasudaikam') {
  const m = $('#vmodal'), box = $('.vin', m), f = FILMS[kind] || FILMS.vasudaikam, id = f.id ? encodeURIComponent(f.id) : '';
  m.setAttribute('aria-label', f.name); m.classList.toggle('scored', !!f.scored);
  box.innerHTML = id ? (f.scored
    ? `<div class="crop"><div class="ytf"></div></div><p class="vnote">♫ Music: the VITopia song</p>`
    : `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" title="${f.name}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`)
    : '<div class="vsoon"><b>The Vasudaikam film</b><p>The film of the state rally is coming soon. Until then, walk the rally on this page.</p><button type="button" class="btn">Walk the rally</button></div>';
  if (f.scored && id) mutedFilm($('.ytf', box), f.id, VIDEOS.danceFrom, f.name).catch(() => {});
  m.hidden = false; filmOpen = !f.scored; if (f.scored) { if (!radioWas) { song.hold(false); song.play(); } } else song.hold(true); behind(true); lenis?.stop();
  const close = () => { m.hidden = true; box.innerHTML = ''; filmOpen = false; song.hold(radioWas); behind(false); removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') close(); };
  m.onclick = e => { if (e.target === m || e.target.closest('.vx, .vsoon .btn')) close(); }; addEventListener('keydown', esc);
  $('.vx', m).focus();
}

render(); if (location.hash) boot.then(() => toHash(location.hash));
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
