/* Home-page showpieces: the "Who is the guest?" spotlight teaser (pinned while you scroll),
   events at a glance (sports and culturals, a line for each category), the turning spiked rings behind them,
   and the past editions as discs that open each year's line-up. Also used on the Dance & Stage page. */
import './showcase.css';
import { SPORTS, STAGE, HISTORY, GUESSES, SHOWS, DATES, VIDEOS } from './data.js';

// original stick silhouettes, drawn with thick round strokes in a 100 × 160 box
const FIGS = {
  voice: '<circle cx="50" cy="22" r="13"/><path d="M50 40v52M50 92l-12 56M50 92l14 56M50 50l18 10-6-22M50 50 28 32 22 10"/><path d="M60 36l8-6" stroke-width="9"/>',
  band: '<circle cx="50" cy="22" r="13"/><path d="M50 40v50M50 90l-20 58M50 90l20 58M50 52l-10 30M50 52l32 6"/><ellipse cx="50" cy="84" rx="17" ry="12" transform="rotate(-28 50 84)"/><path d="M62 76l28-30" stroke-width="7"/>',
  dance: '<circle cx="50" cy="22" r="13"/><path d="M50 40v44M50 84l-24 20-2 44M50 84l24 20 2 44M50 50 24 42l-2-28M50 50l26-8 2-28"/>',
  mic: '<circle cx="46" cy="22" r="13"/><path d="M46 40v52M46 92l-8 56M46 92l12 56M46 52l22 6M46 52 30 72l12 12M76 150V52" /><path d="M72 46h8" stroke-width="10"/><path d="M64 150h24" stroke-width="7"/>',
  glam: '<circle cx="50" cy="22" r="13"/><path d="M50 40v52M50 92l-6 56M50 92l12 28-10 28M50 50 30 68l16 14M50 50l20-10-4-22"/>',
  natak: '<circle cx="50" cy="22" r="13"/><path d="M50 40v52M50 92l-20 56M50 92l20 54M50 50l20-22 2-20M50 50 18 58"/>',
};
export const fig = (k, cls = '') => `<svg class="fig ${cls}" viewBox="0 0 100 160" aria-hidden="true"><g fill="currentColor" stroke="currentColor" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">${FIGS[k].replace(/<(path|ellipse)/g, '<$1 fill="none"')}</g></svg>`;

// a gold ring with spikes round the outside and studs round the inside (decoration only)
export const ring = (cls = '') => {
  const n = 40, spikes = Array.from({ length: n }, (_, i) => `<path d="M-7 -170 0 -196 7 -170Z" transform="rotate(${(i * 360 / n).toFixed(1)})"/>`).join('');
  const studs = Array.from({ length: 24 }, (_, i) => `<circle cx="0" cy="-152" r="3.4" transform="rotate(${i * 15})"/>`).join('');
  return `<svg class="halo ${cls}" viewBox="-200 -200 400 400" aria-hidden="true"><g class="sp">${spikes}</g><circle r="160" fill="none" class="band" stroke-width="22"/><g class="st">${studs}</g></svg>`;
};

const nightsOf = h => h.nights.map(([d, acts]) => `<div><h4>${d}</h4><ul>${acts.map(([n, r, top]) => `<li${top ? ' class="top"' : ''}><b>${n}</b>${r ? `<span>${r}</span>` : ''}</li>`).join('')}</ul></div>`).join('');
const short = h => h.top.split(/\r?\n/).filter(Boolean).slice(0, 2).join(', ');
// the wall of a year: its films on the screen in the middle, photographs hung on both sides that keep changing. The photographs come from the
// dashboard's Gallery; until there are six of them, stills of VIT-AP's own films (YouTube's, never copied here) fill the places
const still = (id, n, alt) => ({ id, src: `https://i.ytimg.com/vi/${id}/sd${n}.jpg`, big: `https://i.ytimg.com/vi/${id}/maxres${n}.jpg`, alt, still: true });
const WALLS = { 2026: { films: [['dance', VIDEOS.dance, 'Aftermovie', 3], ['vasudaikam', VIDEOS.vasudaikam, 'Vasudaikam, the state rally', 2], ['song', VIDEOS.song, 'Welcome to VITopia', 1]],
  stills: [still(VIDEOS.dance, 1, 'Folk dancers in feathered headdresses, from the VITopia 2026 aftermovie'), still(VIDEOS.vasudaikam, 1, 'Guests watching the state rally, from the Vasudaikam film'), still(VIDEOS.dance, 2, 'A performer on stage in warm light, from the VITopia 2026 aftermovie'),
    still(VIDEOS.dance, 3, 'A singer on the main stage, from the VITopia 2026 aftermovie'), still(VIDEOS.vasudaikam, 2, 'Students at the VIT-AP podium, from the Vasudaikam film'),
    still('Y-zabeMoijs', 3, 'The crowd at the VITopia 2026 pro show, arms in the air'), still('A36oqr3M5ic', 1, 'The badminton final, VITopia 2026'), still('Y-zabeMoijs', 1, 'A singer and the band at the VITopia 2026 pro show'), still('JjM9HwydA9o', 2, 'A football match, VITopia 2026')] } };
export const shotsOf = year => { const pics = HISTORY.find(h => h.year === String(year))?.photos ?? []; return pics.length > 5 ? pics : [...pics, ...(WALLS[year]?.stills ?? [])]; };
const shot = (p, year, i) => `<img src="${p.src}" alt=""${p.still ? ' class="still"' : ''} loading="lazy" decoding="async"><span class="sr">Open photo ${i + 1}: ${p.alt || `VITopia ${year}`}</span>`;
const picsOf = h => { const films = WALLS[h.year]?.films ?? [], pics = shotsOf(h.year), n = Math.min(films.length ? 4 : 8, pics.length); if (!films.length && !n) return '';
  return `<div class="wall" data-wall="${h.year}" data-side="${n}">${films.length ? `<div class="wscreen"><button type="button" class="wfilm" data-film="${films[0][0]}" aria-label="Play ${films[0][2]}"><img data-of="${films[0][0]}" src="https://i.ytimg.com/vi/${films[0][1]}/maxres${films[0][3]}.jpg" alt="" loading="lazy" width="1280" height="720"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8Z"/></svg><b>${films[0][2]}</b></span></button></div>` : ''}
    ${pics.slice(0, n).map((p, i) => `<button type="button" class="wpic" data-shot="${i}">${shot(p, h.year, i)}</button>`).join('')}
    <div class="wbar">${films.length > 1 ? `<div class="wpick" role="group" aria-label="Films">${films.map((f, i) => `<button type="button" data-pick="${i}" aria-pressed="${!i}">${f[2]}</button>`).join('')}</div>` : ''}${n ? `<button type="button" class="btn" data-shot="0" data-all>Open the gallery</button>${pics.length > n ? '<button type="button" class="whold" aria-pressed="false">Pause photos</button>' : ''}` : ''}</div></div>`; };
// one photograph at a time turns over to one that is not on the wall; nothing moves while the wall is out of sight, pointed at, paused or behind a window
function turnWall(turn) {
  const w = document.querySelector('.wall'), r = w?.getBoundingClientRect(); if (!r || document.hidden || w.dataset.hold || r.bottom < 80 || r.top > innerHeight - 80 || w.matches(':hover, :focus-within') || document.querySelector('.vmodal:not([hidden])')) return false;
  const year = w.dataset.wall, pics = shotsOf(year), tiles = [...w.querySelectorAll('.wpic')], up = tiles.map(t => +t.dataset.shot), onScreen = w.querySelector('.wfilm img')?.src ?? '';
  const free = pics.map((_, i) => i).filter(i => !up.includes(i) && !(pics[i].still && onScreen === pics[i].big)); if (!free.length || !tiles.length) return false;
  const tile = tiles[[0, 3, 1, 2, 4, 7, 5, 6][turn % 8] % tiles.length], last = +tile.dataset.shot, next = free.find(i => i > last) ?? free[0], img = new Image();
  img.onload = () => { if (!tile.isConnected) return; tile.classList.add('turn'); setTimeout(() => { tile.dataset.shot = next; tile.innerHTML = shot(pics[next], year, next); tile.classList.remove('turn'); }, 280); }; img.src = pics[next].src; return true;
}
// past editions along a line of years; the chosen one opens below with its line-up and its pictures
export const editions = (id = 'ed') => `<div class="eds" data-eds>
  <div class="discs" role="tablist" aria-label="Past editions">${HISTORY.map((h, i) => `<button type="button" role="tab" id="${id}t${i}" aria-controls="${id}p" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-ed="${i}" style="--i:${i}"><b>${h.year}</b><span>${short(h)}</span></button>`).join('')}</div>
  <div class="edp" id="${id}p" role="tabpanel" aria-labelledby="${id}t0">${edPanel(0)}</div></div>`;
const edPanel = i => { const h = HISTORY[i]; return `<div class="edtop"><div class="edsay"><h3>VITopia ${h.year}</h3><p>${h.text}</p><p class="edgo">${h.page ? `<a class="edlink" href="${h.page}">More from ${h.year}</a>` : ''}${h.href ? `<a class="edlink" href="${h.href}" target="_blank" rel="noopener">The ${h.year} festival site</a>` : ''}</p></div><div class="nights">${nightsOf(h)}</div></div>${picsOf(h)}`; };

// "Who is the guest?": each question gets a silhouette in the arch, then the reveal
export const guest = () => `<section class="guest" id="guest" aria-labelledby="guesth" style="--n:${GUESSES.length}">
  <div class="gpin">${ring('g1')}${ring('g2')}
    <div class="beams" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="arch" aria-hidden="true"><div class="glow"></div>${GUESSES.map(([k], i) => fig(k, 'gf').replace('class="fig gf"', `class="fig gf" data-g="${i}"`)).join('')}<i class="a2"></i><i class="a3"></i></div>
    <ol class="gq">${GUESSES.map(([, q], i) => `<li data-g="${i}">${q}</li>`).join('')}</ol>
    <div class="gend"><p class="kick">${SHOWS.length} pro-show nights · ${DATES}</p><h2 id="guesth">Who is the guest?</h2><p>The names will be revealed here.</p>
      <div class="btns"><a class="btn" href="#legacy">See who played before</a><a class="btn ghost" href="/stage#nights">The pro-show nights</a></div></div>
  </div></section>`;

// events at a glance: the figures of the sports categories stand on a running track, those of the cultural ones on a lit stage (showcase.css)
const LANES = [18, 36, 54, 72].map(y => `<path d="M0 ${y + 40}Q500 ${y - 40} 1000 ${y + 40}"/>`).join('');
const TRACK = `<svg class="ground" viewBox="0 0 1000 130" preserveAspectRatio="none" aria-hidden="true"><path class="gfill" d="M0 40Q500 -40 1000 40V130Q500 50 0 130Z"/>${LANES}</svg>`;
const BOARDS = `<svg class="ground" viewBox="0 0 1000 130" preserveAspectRatio="none" aria-hidden="true"><path class="gfill" d="M0 0Q500 80 1000 0V90Q500 170 0 90Z"/><path class="grim" d="M0 90Q500 170 1000 90V104Q500 184 0 104Z"/></svg>`;
const scene = (kind, title, list, root, buttons) => `<div class="scn ${kind}" data-rise><h2>${title}</h2><ul style="--n:${list.length}">${kind === 'on-track' ? TRACK : BOARDS}${list.map((g, i) => `<li${g.cat ? ` data-cat="${g.cat}"` : ''} style="--k:${((i + .5) / list.length * 2 - 1).toFixed(3)};--i:${i}"><a href="${g.href ?? root}"><span class="gfig">${g.pose ?? fig(g.fig ?? 'natak')}</span><b>${g.title}</b><i>${g.n ?? g.rows.length} ${(g.n ?? g.rows.length) === 1 ? 'event' : 'events'}</i><small>${g.names ?? g.rows.slice(0, 3).map(r => r[0]).join(', ')}</small></a></li>`).join('')}</ul><p>${buttons}</p></div>`;
export const glance = () => `<section class="glance" id="glance">${ring('gl1')}
  <div class="wrap scenes">${scene('on-track', 'Sports', SPORTS, '/sports', '<a class="btn" href="/sports">All sports</a>')}${scene('on-stage', 'Culturals', STAGE, '/stage', '<a class="btn" href="/stage">Prime</a><a class="btn ghost" href="/non-prime">Non-prime</a>')}</div></section>`;

export function mountShowcase({ reduced }) {
  const offs = [];
  // editions tabs (arrow keys move between years)
  document.querySelectorAll('[data-eds]').forEach(box => {
    const tabs = [...box.querySelectorAll('[data-ed]')], panel = box.querySelector('.edp');
    const show = (i, focus) => { tabs.forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; }); panel.innerHTML = edPanel(i); panel.setAttribute('aria-labelledby', tabs[i].id); panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap'); if (focus) tabs[i].focus(); };
    tabs.forEach((t, i) => { t.onclick = () => show(i); t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) show((i + d + tabs.length) % tabs.length, true); }; });
  });
  // the wall: choosing a film, pausing the photographs, and their turning
  const onWall = e => { const w = e.target.closest?.('.wall'), b = e.target.closest?.('[data-pick], .whold'); if (!w || !b) return;
    if (b.matches('.whold')) { const held = !w.dataset.hold; if (held) w.dataset.hold = '1'; else delete w.dataset.hold; b.setAttribute('aria-pressed', held); return; }
    const f = WALLS[w.dataset.wall].films[+b.dataset.pick], film = w.querySelector('.wfilm'), img = film.querySelector('img'); w.querySelectorAll('[data-pick]').forEach(x => x.setAttribute('aria-pressed', x === b));
    film.dataset.film = f[0]; film.setAttribute('aria-label', `Play ${f[2]}`); film.querySelector('b').textContent = f[2]; img.dataset.of = f[0]; img.src = `https://i.ytimg.com/vi/${f[1]}/maxres${f[3]}.jpg`; };
  document.addEventListener('click', onWall); offs.push(() => document.removeEventListener('click', onWall));
  if (!reduced) { let turn = 0; const t = setInterval(() => { if (turnWall(turn)) turn++; }, 2600); offs.push(() => clearInterval(t)); }
  // rise into view, a little after each other
  const rise = [...document.querySelectorAll('[data-rise], .discs button')];
  if (reduced) rise.forEach(el => el.classList.add('in'));
  else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .2 }); rise.forEach(el => io.observe(el)); offs.push(() => io.disconnect()); }
  if (reduced) return () => offs.forEach(f => f());
  // scroll-driven: the guest teaser's step, and the rings turning with the page
  const g = document.querySelector('.guest'), halos = [...document.querySelectorAll('.halo')];
  let raf = 0, step = -1;
  const frame = () => {
    raf = 0; const vh = innerHeight;
    if (g) { const r = g.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh))), n = GUESSES.length, s = Math.min(n, Math.floor(p * (n + .6)));
      g.style.setProperty('--p', p.toFixed(4)); if (s !== step) { step = s; g.dataset.step = s; } }
    for (const h of halos) { const r = h.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) continue; h.style.setProperty('--rot', ((r.top + r.height / 2 - vh / 2) * .06).toFixed(2) + 'deg'); }
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); frame();
  offs.push(() => { removeEventListener('scroll', ask); removeEventListener('resize', ask); cancelAnimationFrame(raf); });
  return () => offs.forEach(f => f());
}
