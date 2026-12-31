/* Zone pages and the pages that were missing (taken from the VITopia 27 reference site, filled from data.js):
   - the event explorer (search + filters + save to itinerary), used on /events and /sports
   - Sports: LED scoreboard over running lanes, the four game groups as painted cards
   - Dance & Stage: the five categories as a sideways scroll of spotlit stages (pinned on computers)
   - /events /itinerary /schedule /artists /editions /faqs /about /travel /gallery */
import './zones.css';
import './template.css';
import * as D from './data.js';
import { fig, editions, ring } from './showcase.js';

const Z = D.ZONES, ART = [2576, 1061];
export const crop = ([x, y, w], ratio = 4 / 3) => {
  const h = w / ratio, px = Math.min(1, Math.max(0, (x - w / 2) / (ART[0] - w))), py = Math.min(1, Math.max(0, (y - h / 2) / (ART[1] - h)));
  return `aspect-ratio:${ratio};background-size:${(ART[0] / w * 100).toFixed(1)}% auto;background-position:${(px * 100).toFixed(2)}% ${(py * 100).toFixed(2)}%`;
};
const rupees = n => '₹' + n.toLocaleString('en-IN');
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const head = t => `<div class="rule"><h2>${t}</h2></div>`;
const hero = (h, p, btns = '') => `<section class="hero zhero"><div class="htext"><h1>${h}</h1><p>${p}</p>${btns ? `<div class="btns">${btns}</div>` : ''}</div></section>`;
const out = (href, label, cls = '') => `<a class="btn ${cls}" href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;

// ---------- every event in one list
const ICONS = {
  'Team sports': '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6c3.5 3.2 9.3 3.2 12.8 0M5.6 18.4c3.5-3.2 9.3-3.2 12.8 0"/>',
  'Racquet and board': '<ellipse cx="10" cy="9" rx="6" ry="7" transform="rotate(-35 10 9)"/><path d="m14 13 7 7M6 6l8 6M7 12l6-7"/><circle cx="19" cy="5" r="1.6"/>',
  'Track and field': '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4M12 2v3"/>',
  Strength: '<path d="M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8"/>',
};
const icon = e => e.side === 'sports' ? `<svg class="xi" viewBox="0 0 24 24" aria-hidden="true">${ICONS[e.cat]}</svg>` : fig(e.fig, 'xi');
const ACC = { sports: Z.sports.accent, culturals: Z.stage.accent };
export const ALL = [
  ...D.SPORTS.flatMap(g => g.rows.map(([name, open, squad, fee, dates]) => ({ id: 's-' + slug(name), side: 'sports', cat: g.title, name, open, squad, fee, dates, entry: /players|Pair|Relay/.test(squad) ? 'Team' : 'Solo' }))),
  ...D.STAGE.flatMap(g => g.rows.map(([name, entry, dates]) => ({ id: 'c-' + slug(name), side: 'culturals', cat: g.title, fig: g.fig, name, open: 'Everyone', squad: entry, fee: null, dates, entry: /Solo or/.test(entry) ? 'Both' : /Group/.test(entry) ? 'Team' : 'Solo' }))),
];
const CATS = side => [...new Set(ALL.filter(e => side === 'all' || e.side === side).map(e => e.cat))];
const KEY = 'vitopia-itinerary';
export const saved = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const keep = ids => { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch {} };

const card = (e, i = 0) => `<li class="xcard" data-id="${e.id}" data-side="${e.side}" data-cat="${e.cat}" data-open="${e.open}" data-entry="${e.entry}" data-name="${e.name.toLowerCase()} ${e.cat.toLowerCase()}" style="--ac:${ACC[e.side]};--i:${i % 12}">
  <span class="xic">${icon(e)}</span>
  <div class="xt"><small>${e.cat}</small><h3>${e.name}</h3><p>${e.open === 'Everyone' ? 'Open to all' : e.open} · ${e.squad}</p></div>
  <dl>${e.fee ? `<div><dt>Fee (2026)</dt><dd>${rupees(e.fee)}</dd></div>` : ''}<div><dt>Dates (2026)</dt><dd>${e.dates}</dd></div></dl>
  <div class="xact"><button type="button" class="xsave" data-save="${e.id}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/></svg><span>Save</span></button>
  <a class="xreg" href="${D.LINKS.internal}" target="_blank" rel="noopener noreferrer" aria-label="Register for ${e.name}">Register <b aria-hidden="true">↗</b></a></div></li>`;

const seg = (label, key, opts) => `<div class="xseg" role="group" aria-label="${label}">${opts.map(([v, t], i) => `<button type="button" data-${key}="${v}" aria-pressed="${!i}">${t}</button>`).join('')}</div>`;
export const explorer = (side = 'all', title = 'Find your event') => `<section class="wrap explorer" id="explore" data-explore="${side}">${head(title)}
  <div class="xbar"><label class="xsearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input type="search" placeholder="Search events" aria-label="Search events" autocomplete="off"></label>
    ${seg('Division', 'div', [['', 'Everyone'], ['Men', 'Men'], ['Women', 'Women']])}${seg('Entry', 'entry', [['', 'Solo and team'], ['Solo', 'Solo'], ['Team', 'Team']])}</div>
  <div class="xchips" role="group" aria-label="Category"><button type="button" data-cat="" aria-pressed="true">All</button>${CATS(side).map(c => `<button type="button" data-cat="${c}" aria-pressed="false">${c}</button>`).join('')}</div>
  <p class="xcount" aria-live="polite"><b>${ALL.filter(e => side === 'all' || e.side === side).length}</b> events</p>
  <ul class="xgrid">${ALL.filter(e => side === 'all' || e.side === side).map(card).join('')}</ul>
  <p class="xnone" hidden>No events match. <button type="button" data-clear>Clear the filters</button></p>
  <p class="note">Fees, squads and dates are the 2026 figures until the 2027 rule book is out. Registration and payment happen only on the VIT-AP events portal. <a href="/itinerary">My itinerary</a></p></section>`;

// ---------- Sports
const SB = [[D.COUNTS.sports[0], D.COUNTS.sports[1], 'Events'], [D.SPORTS.length, '', 'Groups'], [D.DAYS, '', 'Days'], [400, '', 'From ₹']];
export const sportsTop = () => `<section class="arena"><div class="lanes" aria-hidden="true">${'<i></i>'.repeat(6)}</div>
  <div class="wrap"><div class="sb" role="group" aria-label="Sports Arena in numbers"><div class="lamps" aria-hidden="true">${'<i></i>'.repeat(10)}</div>
    <div class="cells">${SB.map(([n, p, t]) => `<div><b data-led="${n}" data-plus="${p}">${t === 'From ₹' ? '₹' : ''}${n}${p}</b><span>${t === 'From ₹' ? 'Entry from' : t}</span></div>`).join('')}</div>
    <p class="ticker" aria-hidden="true"><span>${['Cricket', 'Football', 'Basketball', 'Volleyball', 'Kabaddi', 'Kho-Kho', 'Throwball', 'Badminton', 'Table Tennis', 'Lawn Tennis', 'Chess', 'Athletics', 'Power Lifting'].map(s => `${s} ◆ `).join('').repeat(2)}</span></p></div></div></section>
<section class="wrap games">${head('Pick your game')}<ul class="gcards">${D.SPORTS.map((g, i) => `<li style="--i:${i}" data-rise><a href="#explore" data-pick="${g.title}"><span class="gart" style="${crop(g.art, 4 / 3)}"></span><span class="gtx"><small>${String(i + 1).padStart(2, '0')} · ${g.rows.length} events</small><b>${g.title}</b><i>${g.rows.slice(0, 3).map(r => r[0]).join(' · ')}${g.rows.length > 3 ? ' …' : ''}</i></span><svg class="gic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[g.title]}</svg></a></li>`).join('')}</ul></section>`;

// ---------- Dance & Stage: five spotlit stages, scrolled sideways
export const stages = () => `<section class="stages" id="categories" style="--n:${D.STAGE.length}" aria-label="Cultural categories"><div class="spin">
  <div class="strack">${D.STAGE.map((g, i) => `<article class="sp" style="--i:${i}">
    <div class="svis"><div class="sart" style="${crop(g.art, 4 / 3)}"></div><div class="sbeam" aria-hidden="true"><i></i><i></i></div><div class="sarch" aria-hidden="true">${fig(g.fig)}</div><div class="sfloor" aria-hidden="true"></div></div>
    <div class="stx"><small>${String(i + 1).padStart(2, '0')} / ${String(D.STAGE.length).padStart(2, '0')} · ${g.note}</small><h2>${g.title}</h2><p class="sbl">${g.blurb}</p>
      <ul>${g.rows.map(([n, e, d]) => `<li><b>${n}</b><span>${e}</span><i>${d}</i></li>`).join('')}</ul>
      <div class="btns"><a class="btn" href="${D.LINKS.internal}" target="_blank" rel="noopener noreferrer">Register</a><a class="btn ghost" href="/events">All events</a></div></div></article>`).join('')}</div>
  <div class="sdots" aria-hidden="true">${D.STAGE.map((g, i) => `<i data-dot="${i}"><span>${g.title}</span></i>`).join('')}</div></div></section>
<p class="wrap note">Categories and dates are from the 2026 edition (culturals ran from 17 February). 2027 slots are still to be published.</p>`;

// ---------- Vasudaikam extras
export const vasuMore = () => `<section class="wrap vjoin">${head('Bring your state')}
  <ol class="vsteps">${[['Gather your contingent', 'Students from one state or region form a team: walkers, drummers, dancers and a float crew.'], ['Write to the cultural desk', `Send your state, team size and what you will bring to <a href="mailto:${D.CULTURAL_MAIL}">${D.CULTURAL_MAIL}</a>.`], ['Dress, drum and walk', 'On rally morning your contingent takes its place on the main avenue in its own weave and music.']].map(([t, x], i) => `<li data-rise style="--i:${i}"><em>${i + 1}</em><b>${t}</b><span>${x}</span></li>`).join('')}</ol>
  <div class="vfacts">${[['Day 2', 'Sat 20 Feb, 09:00 (provisional)'], ['Main avenue', 'From the gate to the Central Block'], ['Every state', 'One contingent each, all welcome']].map(([b, s]) => `<div><b>${b}</b><span>${s}</span></div>`).join('')}</div></section>`;

// ---------- new pages
const events = () => hero('All events', `${ALL.length} events across sports and culturals. Search, filter and save the ones you want to play.`, '<a class="btn" href="#explore">Browse events</a><a class="btn ghost" href="/itinerary">My itinerary</a>')
  + explorer('all') + `<section class="wrap nonprime">${head('VITopia Carnival')}<div class="soonbox"><b>Not announced yet</b><p>Stage events are the headline cultural competitions. The VITopia Carnival holds the informal ones around them; they will be listed here once confirmed.</p></div></section>`;

const itinerary = () => hero('My itinerary', 'The events you saved on this device. Register for each one on the VIT-AP events portal.', '<a class="btn" href="/events">Add events</a>')
  + `<section class="wrap itin" id="itin"><ul class="xgrid" id="itlist"></ul>
    <div class="soonbox" id="itempty" hidden><b>Nothing saved yet</b><p>Tap the star on any event to keep it here.</p><a class="btn" href="/events">Browse events</a></div>
    <div class="btns" id="itact" hidden><button type="button" class="btn" data-itmail>Email this list to me</button><button type="button" class="btn ghost" data-itclear>Clear all</button></div></section>`;

const SCHED_2026 = [['11–17 Feb 2026', 'Sports', 'Cricket from 11 Feb; most team and racquet events on 12–13 Feb, kabaddi and throwball on 14–15 Feb, athletics and power lifting on 15 Feb.'], ['From 17 Feb 2026', 'Cultural battles', 'V-Step Up, V-Rhythm, V-Glam, V-Stand-Up and V-Nukkad Natak, with finals up to 24 Feb.'], ['22–24 Feb 2026', 'Pro-show nights', 'Three nights on the main stage: ten acts, from Mohana Bhogaraju to Darshan Raval and Pineapple Express.']];
const schedule = () => hero('Schedule', `${D.DATES}. All times are in Indian Standard Time.`, '<a class="btn" href="#days">See the days</a><a class="btn ghost" href="/events">All events</a>')
  + `<section class="wrap" id="days">${head('Three days on campus')}
  <div class="tabs" role="tablist" aria-label="Festival day">${D.SCHEDULE.map((d, i) => `<button role="tab" id="t${i}" aria-controls="slots" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-day="${i}">${d.day}<i>${d.date}</i></button>`).join('')}</div>
  <div id="slots" role="tabpanel" aria-labelledby="t0"></div><p class="note">${D.SCHEDULE_NOTE}</p></section>
  <section class="wrap">${head('How 2026 ran')}<ol class="tline">${SCHED_2026.map(([d, t, x], i) => `<li data-rise style="--i:${i}"><time>${d}</time><b>${t}</b><span>${x}</span></li>`).join('')}</ol></section>`;

const lineup = h => `<div class="lyear" data-rise><h2 class="ly">VITopia ${h.year}</h2><p class="lsub">${h.text}</p>
  ${h.nights.map(([d, acts]) => `<h3 class="lday">✦ ${d}</h3><ul class="lnames">${acts.map(([n, r], k) => `<li class="${k ? '' : 'top'}"><b>${n}</b><span>${r}</span></li>`).join('')}</ul>`).join('')}
  <a class="lsite" href="${h.href}" target="_blank" rel="noopener noreferrer">Visit the ${h.year} festival site ↗</a></div>`;
const artists = () => hero('Artists', 'VITopia 2027 line-up: coming soon. Until then, here is who played before.', '<a class="btn" href="#past">Past line-ups</a><a class="btn ghost" href="/stage#nights">The pro-show nights</a>')
  + `<section class="wrap lineups2"><div class="lyear soon2"><h2 class="ly">VITopia 2027</h2><p class="lbig">Line-up coming soon</p><p class="lsub">Artists will be announced here. ${D.SHOWS.length} pro-show nights, ${D.DATES}.</p></div>
  <div id="past">${D.HISTORY.map(lineup).join('')}</div></section>`;

const editionsPage = () => hero('Previous editions', 'Four festivals, from P. V. Sindhu at the sports meet to three nights with Darshan Raval.', '<a class="btn" href="#years">The years</a><a class="btn ghost" href="/artists">All artists</a>')
  + `<section class="wrap" id="years">${head('The years')}${editions('ped')}</section>
  <section class="wrap"><ol class="tline big">${D.HISTORY.map((h, i) => `<li data-rise style="--i:${i}"><time>${h.year}</time><b>VITopia ${h.year}</b><span>${h.text}</span><a href="${h.href}" target="_blank" rel="noopener noreferrer">Visit the ${h.year} site ↗</a></li>`).join('')}</ol></section>`;

const faqs = () => hero('FAQs', 'Answers to what people ask before they come.', '<a class="btn" href="/contact">Ask us something else</a>')
  + `<section class="wrap faq fgroups">${[['General', [0, 1]], ['Registration', [2, 3, 5]], ['Events', [6]], ['Stay and travel', [4, 7]]].map(([g, ix]) => `<h2>${g}</h2><div>${ix.filter(i => D.FAQ[i]).map(i => `<details><summary><i>${String(i + 1).padStart(2, '0')}</i>${D.FAQ[i][0]}</summary><p>${D.FAQ[i][1]}</p></details>`).join('')}</div>`).join('')}
  <p class="note">Still stuck? <a href="/contact">Write to the right desk</a> or mail <a href="mailto:${D.CONVENOR_MAIL}">${D.CONVENOR_MAIL}</a>.</p></section>`;

const about = () => hero('About VITopia', 'The annual festival of VIT-AP University, with sports, cultural performances and pro-shows on one campus.', '<a class="btn" href="/events">See the events</a><a class="btn ghost" href="/editions">Previous editions</a>')
  + `<section class="wrap abt"><div>${head('What is VITopia?')}${D.ABOUT.map(p => `<p>${p}</p>`).join('')}
    <div class="pn"><div><b>Sports and stage events</b><span>The headline competitions: ${D.COUNTS.sports[0]}${D.COUNTS.sports[1]} sports events and ${D.COUNTS.stage[0]} stage events.</span></div><div><b>VITopia Carnival</b><span>The informal ones around them, listed once confirmed.</span></div></div></div></section>
  <section class="wrap">${head('VIT-AP University')}<div class="abt2"><p>${D.UNI.about}</p><p>VIT-AP was established in 2017 in Amaravati, near Vijayawada in Andhra Pradesh. Its students run VITopia with faculty coordinators from across the schools.</p><div class="btns">${out(D.UNI.site, 'Visit the university website')}<a class="btn ghost" href="/campus">Walk the campus in 3D</a></div></div></section>
  <section class="wrap">${head('Previous editions')}${editions('aed')}</section>`;

const travel = () => hero('Getting here', 'VIT-AP University is in Amaravati, near Vijayawada in Andhra Pradesh.', `${out(D.LINKS.map, 'Open in Google Maps')}<a class="btn ghost" href="/accommodation">Where to stay</a>`)
  + `<section class="wrap">${head('Ways in')}<ul class="ways">${D.TRAVEL.map(([t, x], i) => `<li data-rise style="--i:${i}"><svg viewBox="0 0 24 24" aria-hidden="true">${['<path d="M2 16 22 8l-2-2-6 2-6-4-2 1 4 4-5 2-2-1-1 1 3 3Z"/>', '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-4M16 21l-2-4"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/>', '<path d="M5 17h14l-1.5-6h-11ZM7 11l2-5h6l2 5"/><circle cx="8" cy="18" r="2"/><circle cx="16" cy="18" r="2"/>', '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M3 11h18M7 17v2M17 17v2"/>'][i]}</svg><b>${t}</b><span>${x}</span></li>`).join('')}</ul>
  <p class="note">Transport desk: ${(D.PEOPLE.find(g => g.group === 'Stay and travel').list.find(p => /Transport/.test(p[1])) || []).slice(0, 1).join('')} · <a href="mailto:${(D.PEOPLE.find(g => g.group === 'Stay and travel').list.find(p => /Transport/.test(p[1])) || [])[2]}">${(D.PEOPLE.find(g => g.group === 'Stay and travel').list.find(p => /Transport/.test(p[1])) || [])[2]}</a></p></section>`;

const gallery = () => hero('Gallery', 'Photos from VITopia, shared by the media desk.')
  + `<section class="wrap">${D.PHOTOS.length ? `<ul class="photos">${D.PHOTOS.map(p => `<li data-rise><img src="${p.src}" alt="${p.alt}" loading="lazy"></li>`).join('')}</ul>` : '<div class="soonbox"><b>Coming soon</b><p>Photos from VITopia will appear here once the media desk shares them.</p></div>'}</section>`;

export const NEWPAGES = { events, itinerary, schedule, artists, editions: editionsPage, faqs, about, travel, gallery };

// ---------- behaviour
// the inner pages' sky: spiked gold rings turning slowly behind the content (template.css)
if (typeof document !== 'undefined') { const sky = document.querySelector('.sky'); if (sky) sky.innerHTML = ring('k1') + ring('k2') + ring('k3'); }

export function mountZones({ reduced, toast, slots }) {
  const offs = [], $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // saved events (stars)
  const paint = () => { const s = new Set(saved()); $$('[data-save]').forEach(b => { const on = s.has(b.dataset.save); b.setAttribute('aria-pressed', on); b.querySelector('span').textContent = on ? 'Saved' : 'Save'; }); };
  const onSave = e => { const b = e.target.closest('[data-save]'); if (!b) return; const s = saved(), id = b.dataset.save, i = s.indexOf(id); i < 0 ? s.push(id) : s.splice(i, 1); keep(s); paint(); toast?.(i < 0 ? 'Saved to your itinerary' : 'Removed from your itinerary'); if ($('#itlist')) itin(); };
  document.addEventListener('click', onSave); offs.push(() => document.removeEventListener('click', onSave));

  // explorer filters
  const ex = $('[data-explore]');
  if (ex) {
    const st = { q: '', cat: '', div: '', entry: '' }, cards = $$('.xcard', ex), cnt = $('.xcount b', ex), none = $('.xnone', ex);
    const apply = () => {
      let n = 0;
      cards.forEach(c => { const d = c.dataset, ok = (!st.q || d.name.includes(st.q)) && (!st.cat || d.cat === st.cat) && (!st.div || d.open === 'Everyone' || d.open.split(', ').some(o => o.startsWith(st.div))) && (!st.entry || d.entry === st.entry || d.entry === 'Both');
        if (ok) { if (c.hidden) { c.hidden = false; c.style.setProperty('--i', n % 12); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } n++; } else c.hidden = true; });
      cnt.textContent = n; none.hidden = n > 0;
    };
    const press = (attr, v) => { $$(`[data-${attr}]`, ex).forEach(b => b.setAttribute('aria-pressed', b.dataset[attr] === v)); st[attr] = v; apply(); };
    ex.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const k of ['cat', 'div', 'entry']) if (k in b.dataset) return press(k, b.dataset[k]); if ('clear' in b.dataset) { $('input', ex).value = ''; st.q = ''; ['cat', 'div', 'entry'].forEach(k => press(k, '')); } });
    $('input', ex).addEventListener('input', e => { st.q = e.target.value.trim().toLowerCase(); apply(); });
    $$('[data-pick]').forEach(a => a.addEventListener('click', () => press('cat', a.dataset.pick)));
  }
  paint();

  // itinerary page
  const itin = () => { const ids = saved(), list = $('#itlist'), ev = ids.map(id => ALL.find(e => e.id === id)).filter(Boolean); list.innerHTML = ev.map(card).join(''); $('#itempty').hidden = ev.length > 0; $('#itact').hidden = !ev.length; paint(); };
  if ($('#itlist')) {
    itin();
    $('#itin').addEventListener('click', e => {
      if (e.target.closest('[data-itclear]')) { keep([]); itin(); }
      if (e.target.closest('[data-itmail]')) { const ev = saved().map(id => ALL.find(x => x.id === id)).filter(Boolean); location.href = `mailto:?subject=${encodeURIComponent('My VITopia 2027 itinerary')}&body=${encodeURIComponent(ev.map(x => `${x.name} (${x.cat}) - 2026 dates ${x.dates}`).join('\n') + `\n\nRegister on ${D.LINKS.internal}`)}`; }
    });
  }

  // schedule tabs (schedule page)
  const tabs = $$('#days [data-day]');
  if (tabs.length) { const show = i => { tabs.forEach((t, j) => { t.setAttribute('aria-selected', i === j); t.tabIndex = i === j ? 0 : -1; }); $('#slots').innerHTML = slots(i); $('#slots').setAttribute('aria-labelledby', 't' + i); };
    tabs.forEach((t, i) => { t.onclick = () => show(i); t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = (i + d + tabs.length) % tabs.length; show(n); tabs[n].focus(); } }; }); show(0); }

  // scoreboard: digits roll up like an LED board
  const leds = $$('[data-led]');
  if (leds.length) { const io = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; io.unobserve(en.target); const b = en.target, to = +b.dataset.led, p = b.dataset.plus, pre = b.textContent.startsWith('₹') ? '₹' : '', t0 = performance.now();
      if (reduced) return; const f = t => { const k = Math.min(1, Math.max(0, t - t0) / 1600); b.textContent = pre + (k < 1 ? Math.floor(Math.random() * 10 ** String(to).length) % (to + 1) : to) + (k === 1 ? p : ''); if (k < 1 && b.isConnected) setTimeout(() => requestAnimationFrame(f), 55); }; requestAnimationFrame(f); }), { threshold: .5 });
    leds.forEach(b => io.observe(b)); offs.push(() => io.disconnect()); }

  // the stages: vertical scroll moves the row sideways while the section is pinned
  const sec = $('.stages');
  if (sec && !reduced) {
    const track = $('.strack', sec), dots = $$('[data-dot]', sec), wide = matchMedia('(min-width: 900px)'); let raf = 0, cur = -1;
    const frame = () => { raf = 0; if (!wide.matches) { track.style.transform = ''; sec.style.height = ''; return; }
      const r = sec.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))), n = D.STAGE.length, f = p * (n - 1), k0 = Math.min(n - 2, Math.floor(f)), t = Math.min(1, Math.max(0, (f - k0 - .38) / .24)), x = k0 + t * t * (3 - 2 * t);   // each stage holds, then a quick slide to the next
      track.style.transform = `translate3d(${(-x * 100 / n).toFixed(3)}%,0,0)`; const k = Math.round(x); if (k !== cur) { cur = k; dots.forEach((d, i) => d.classList.toggle('on', i === k)); $$('.sp', sec).forEach((s, i) => s.classList.toggle('on', i === k)); } };
    const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); frame();
    offs.push(() => { removeEventListener('scroll', ask); removeEventListener('resize', ask); cancelAnimationFrame(raf); });
  } else if (sec) $$('.sp', sec).forEach(s => s.classList.add('on'));
  return () => offs.forEach(f => f());
}
