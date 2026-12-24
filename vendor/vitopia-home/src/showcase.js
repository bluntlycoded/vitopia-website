/* Home-page showpieces: events at a glance (sports columns + cultural arches), and the past editions as
   discs that open each year's line-up. */
import './showcase.css';
import { SPORTS, STAGE, HISTORY } from './data.js';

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

const nightsOf = h => h.nights.map(([d, acts]) => `<div><h4>${d}</h4><ul>${acts.map(([n, r]) => `<li><b>${n}</b><span>${r}</span></li>`).join('')}</ul></div>`).join('');
const short = h => h.top.split(/\r?\n/).filter(Boolean).map(n => `<i>${n}</i>`).join('');
// past editions: four cards with one name to a line, the chosen one's line-up opens below
export const editions = (id = 'ed') => `<div class="eds" data-eds>
  <div class="discs" role="tablist" aria-label="Past editions">${HISTORY.map((h, i) => `<button type="button" role="tab" id="${id}t${i}" aria-controls="${id}p" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-ed="${i}" style="--i:${i}"><b>${h.year}</b><span>${short(h)}</span></button>`).join('')}</div>
  <div class="edp" id="${id}p" role="tabpanel" aria-labelledby="${id}t0">${edPanel(0)}</div></div>`;
const edPanel = i => { const h = HISTORY[i]; return `<p>${h.text}</p><div class="nights">${nightsOf(h)}</div><a class="edlink" href="${h.href}" target="_blank" rel="noopener">Visit the ${h.year} festival site <span aria-hidden="true">↗</span></a>`; };

// events at a glance: the four sports groups as columns, the cultural categories as arches
export const glance = () => `<section class="glance" id="glance">
  <div class="wrap"><div class="rule"><h2>Sports</h2></div>
  <div class="scols">${SPORTS.map((g, i) => `<div data-rise style="--i:${i}"><h3>${g.title}</h3><ul>${g.rows.map(r => `<li>${r[0]}</li>`).join('')}</ul></div>`).join('')}</div>
  <p class="more"><a class="btn" href="/sports">All sports</a></p>
  <div class="rule"><h2>Culturals</h2></div>
  <ul class="archs">${STAGE.map((g, i) => `<li data-rise style="--i:${i}"><a href="/stage"><span class="door">${fig(g.fig)}</span><h3>${g.title}</h3><p>${g.blurb}</p></a></li>`).join('')}</ul>
  <p class="more"><a class="btn" href="/stage">All cultural events</a></p></div></section>`;

export function mountShowcase({ reduced }) {
  const offs = [];
  // editions tabs (arrow keys move between years)
  document.querySelectorAll('[data-eds]').forEach(box => {
    const tabs = [...box.querySelectorAll('[data-ed]')], panel = box.querySelector('.edp');
    const show = (i, focus) => { tabs.forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; }); panel.innerHTML = edPanel(i); panel.setAttribute('aria-labelledby', tabs[i].id); panel.classList.remove('swap'); void panel.offsetWidth; panel.classList.add('swap'); if (focus) tabs[i].focus(); };
    tabs.forEach((t, i) => { t.onclick = () => show(i); t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) show((i + d + tabs.length) % tabs.length, true); }; });
  });
  // rise into view, a little after each other
  const rise = [...document.querySelectorAll('[data-rise], .discs button')];
  if (reduced) rise.forEach(el => el.classList.add('in'));
  else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .2 }); rise.forEach(el => io.observe(el)); offs.push(() => io.disconnect()); }
  return () => offs.forEach(f => f());
}
