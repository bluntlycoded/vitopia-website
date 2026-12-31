import * as D from './data.js';
import { TRACKS } from './pass.js';
import { rallyPage } from './vasudaikam.js';
import { bookingSection } from './booking.js';
import { guest, glance, editions } from './showcase.js';
import { NEWPAGES, sportsTop, explorer, stages, vasuMore } from './zones.js';

// kept here so the 3D code loads only on its own page; keys match campus.js
const STOPS = { overview: 'Whole campus', stage: 'Main stage', crowd: 'In the crowd', parade: 'The parade', gate: 'Main gate', central: 'Central Block', entrance: 'CB entrance', academic: 'Academic blocks', hostels: "Men's hostels", ladies: "Ladies' hostels", sports: 'Sports grounds', food: 'Food Street' };
const Z = D.ZONES, ART = [2576, 1061];
// a window onto the painted scene, centred on [x, y] and w artwork pixels wide
const crop = ([x, y, w], ratio = 4 / 3) => {
  const h = w / ratio, px = Math.min(1, Math.max(0, (x - w / 2) / (ART[0] - w))), py = Math.min(1, Math.max(0, (y - h / 2) / (ART[1] - h)));
  return `aspect-ratio:${ratio};background-size:${(ART[0] / w * 100).toFixed(1)}% auto;background-position:${(px * 100).toFixed(2)}% ${(py * 100).toFixed(2)}%`;
};
// the festival by its own numbers, counted from the lists on this site
const nEv = g => g.reduce((a, x) => a + x.rows.length, 0);
const FEST = () => [[D.DAYS, 'days', D.DATES, '/schedule'], [D.COUNTS.sports[0], 'sports events', D.KEYDATES?.[0].long ?? 'team and solo', '/sports', D.COUNTS.sports[1]], [D.COUNTS.stage[0], 'stage events', 'dance, music and more', '/stage', D.COUNTS.stage[1]], [D.SHOWS.length, 'pro-show nights', 'artists revealing soon', '/pro-shows'], [3, 'zones', 'Sports Arena, Dance &amp; Stage, Vasudaikam', '#zones']].filter(f => f[0] > 0);
const EVENTS = () => D.MARQUEE ?? [...new Set([...D.SPORTS, ...D.STAGE].flatMap(g => g.rows.map(r => r[0])).concat(['Vasudaikam', 'Pro-shows']))];
const rupees = n => '₹' + n.toLocaleString('en-IN');
// words joined by a hyphen or a dash (VIT-AP, MH-7, state-wise) stay on one line; tags, addresses and very long words are left alone
export const keep = s => String(s).replace(/(<[^>]*>)|([^\s<>\u2013-]+(?:[\u2013-][^\s<>\u2013-]+)+)/g, (m, tag, w) => tag || w.length > 23 || /@|\/\//.test(w) ? m : `<span class="nw">${w}</span>`);
const head = t => `<div class="rule"><h2>${t}</h2></div>`;

const zoneCards = not => Object.entries(Z).filter(([k, z]) => z.path && k !== not).map(([k, z]) => `
  <a class="zcard" href="${z.path}" data-zone="${k}" style="--ac:${z.accent}"><img src="/art/card${['sports', 'stage', 'vasudaikam'].indexOf(k)}.webp" alt="" width="1040" height="455" loading="lazy">
    <span><b>${z.card}</b><i>${z.sub}</i></span></a>`).join('');

// on the home page each zone also says what happens there
const zoneBig = () => [['sports', D.COUNTS.sports.join(''), 'sports events', 'See all sports'], ['stage', D.COUNTS.stage[0], 'stage events', 'See the culturals'], ['vasudaikam', 0, '', 'See the culturals']].map(([k, n, what, go]) => { const z = Z[k]; return `
  <a class="zbig" href="${z.path}" data-zone="${k}" style="--ac:${z.accent}"><img src="/art/card${['sports', 'stage', 'vasudaikam'].indexOf(k)}.webp" alt="" width="1040" height="455" loading="lazy">
    <span class="zt"><b>${z.card}</b><i>${z.sub}</i></span><span class="zd">${z.lead}</span><span class="zn">${n ? `<b>${n}</b> ${what}` : '<b>1</b> rally, state by state'}<em>${go}</em></span></a>`; }).join('');

const zoneHero = (key, extra = '') => `<section class="hero zhero"><div class="htext"><h1>${Z[key].name}</h1><p>${Z[key].lead}</p>${extra}</div></section>`;

// when the sports are and when the festival is, straight under the opening picture
const keydates = () => !D.KEYDATES ? '' : `<section class="wrap keydates" aria-label="Festival dates">${D.KEYDATES.map(k => `<a class="kd ${k.kind}" href="${k.go}" data-rise>${k.pose}<span class="kt">${k.title}</span><b>${k.days}<i>${k.month}</i></b><span class="ks">${k.says}</span></a>`).join('')}</section>`;

// VITOPIA with the artists of past years: a title laid across the foot of the opening picture, half on it and half on the page below.
// The letters and the artists are two sheets that lie exactly over each other (scripts/sign-pictures.mjs); each artist is a slice of theirs, so that they can come forward alone.
const PAST = [['Darshan Raval', 0, 17.75, 10], ['Hesham Abdul Wahab', 17.75, 26.9, 22], ['Armaan Malik', 26.9, 41.1, 35], ['Karthik', 41.1, 58.25, 50.1], ['Thaman SS', 58.25, 73.75, 64.8], ['Jonita Gandhi', 73.75, 84, 77.4], ['Devi Sri Prasad', 84, 100, 89.4]];
const sheet = (n, more = '') => `<picture><source type="image/avif" media="(max-width: 760px)" srcset="${n}_m.avif"><source type="image/avif" srcset="${n}.avif"><img src="${n}.webp" alt="" width="1400" height="540" decoding="async"${more}></picture>`;
const title = () => `<section class="wordmark" aria-label="Artists who have performed at VITOPIA"><div class="wm">
  <div class="wword">${sheet('/art/word1')}</div>${PAST.map(([, a, b], i) => `<div class="wman" style="--a:${a}%;--b:${(100 - b).toFixed(2)}%;--m:${((a + b) / 2).toFixed(1)}%;--i:${i}">${sheet('/art/cast2')}</div>`).join('')}
  <ul>${PAST.map(([n, , , m]) => `<li style="--m:${m}%">${n.split(' ').join('<br>').replace('Thaman<br>', 'Thaman ').replace('Devi<br>', 'Devi ')}</li>`).join('')}</ul></div>
  <p>Artists who have performed at VITOPIA</p></section>`;

const home = () => `
<section class="hero home" id="hero">
  <h1 class="skytitle" aria-level="2">VITopia 27, the annual festival of VIT-AP University, Amaravati</h1>
  <p class="skysay" id="countdown" data-count="short" role="timer">--D : --H : --M</p>
</section>
${title()}
${keydates()}
<section class="wrap about" id="about" aria-labelledby="abouth">${head('<span id="abouth">About VITopia</span>')}
  <div class="agrid"><div>${D.ABOUT.map(p => `<p>${p}</p>`).join('')}<div class="btns"><a class="btn" href="/events">See the events</a><a class="btn ghost" href="#legacy">The VITopia story</a></div></div>
  <ul class="tally" aria-label="VITopia in numbers">${FEST().map(([n, a, b, go, p = '']) => `<li><a href="${go}"><b data-to="${n}" data-plus="${p}">${n}${p}</b><span>${a}</span><i>${b}</i></a></li>`).join('')}</ul></div></section>
<div class="marquee loop" aria-hidden="true"><div>${EVENTS().map(e => `<span>${e}</span>`).join('').repeat(2)}</div></div>
<section class="zones wrap" id="zones">${head('Campus Zones &amp; Events')}<div class="zgrid">${zoneBig()}</div></section>
${guest()}
${glance()}

<section class="wrap days" aria-labelledby="daysh"><h2 id="daysh">${D.COUNT_TITLE}</h2>
  <div class="wrist"><p>VIT-AP campus, Amaravati</p><ul class="coins">${D.DAYLIST.map(([d, w]) => `<li><b>${d}</b><span>${w}</span></li>`).join('')}</ul><a class="clasp" href="/passes">Get passes</a></div>
  <p class="dline">One registration, for VIT-AP students and guests from other colleges. ${D.KEYDATES ? `Sports are from ${D.KEYDATES[0].long}.` : 'Sports begin in the weeks before.'} <a href="/schedule">Open the schedule</a></p></section>

${!D.SCHEDULE.length ? '' : `<section class="wrap" id="schedule">${head('Three days on campus')}
  <div class="tabs" role="tablist" aria-label="Festival day">${D.SCHEDULE.map((d, i) => `<button role="tab" id="t${i}" aria-controls="slots" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-day="${i}">${d.day}<i>${d.date}</i></button>`).join('')}</div>
  <div id="slots" role="tabpanel" aria-labelledby="t0"></div>${D.SCHEDULE_NOTE ? `<p class="note">${D.SCHEDULE_NOTE}</p>` : ''}</section>`}

<section class="legacy" id="legacy"><div class="wrap story"><header><div class="emblem" role="img" aria-label="2027, with a golden armillary sphere turning in place of the zero"><div class="y27" aria-hidden="true"><img src="/art/gold_2.webp" alt="" width="400" height="660" loading="lazy" decoding="async"><i><img src="/art/gold_0.webp" alt="" width="660" height="660" loading="lazy" decoding="async"><canvas id="emblem"></canvas></i><img src="/art/gold_2.webp" alt="" width="400" height="660" loading="lazy" decoding="async"><img src="/art/gold_7.webp" alt="" width="400" height="660" loading="lazy" decoding="async"></div></div>
  <div><h2>The VITopia story</h2><p>VIT-AP sits on 200 acres in Amaravati, with more than 21,000 students. For three days in February the whole campus turns into this.</p>${D.HISTORY.length ? '<p class="pick">Pick a year to see who came and what happened.</p>' : ''}</div></header>
  ${D.HISTORY.length ? editions('hed') : ''}</div></section>

<section class="host"><div class="wrap">${head('Hosted at <span class="nw">VIT-AP</span>, Amaravati')}
  <div class="post"><a class="pcard" href="/campus"><img src="/art/campus-card.webp" alt="The Central Block of VIT-AP, drawn in 3D" width="1200" height="675" loading="lazy" decoding="async"><b>${D.UNI.motto}</b><span>Walk the campus in 3D</span></a>
  <ul class="stamps">${D.UNI.stats.map(([n, p, a, , d]) => `<li><div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg><b data-to="${n}" data-plus="${p}">${n}${p}</b><span>${a}</span></div></li>`).join('')}</ul></div>
  <div class="pmore"><details><summary>More about VIT-AP</summary><div><p>${D.UNI.about}</p><p><b>Vision</b> ${D.UNI.vision}</p><p><b>Eight schools</b> ${D.UNI.schools.join(', ')}</p><p><b>In numbers</b> ${D.UNI.stats.map(([n, p, a, b]) => `${n}${p} ${a} ${b}`).join('; ')}</p></div></details>${out(D.UNI.site, 'Visit vitap.ac.in')}</div></div></section>
` + touch();

const board = (groups, cols, row) => groups.map(g => `
  <section class="board wrap"><div class="art" style="${crop(g.art)}" role="presentation"></div>
    <div><h2>${g.title}${g.note ? `<small>${g.note}</small>` : ''}</h2>
    <table><thead><tr>${cols.map(c => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${g.rows.map(row).join('')}</tbody></table></div></section>`).join('');
// three pro-show nights; the artists are kept back until they are announced
const bill = () => `<ol class="bill soon">${D.SHOWS.map((s, i) => `<li style="--i:${i}"><span>${s.day}<i>${s.date}, ${s.time}</i></span><div class="q" aria-hidden="true">?</div><h3>${s.name}</h3><p>${s.genre}</p></li>`).join('')}</ol><p class="note">${D.SHOWS_NOTE}</p>`;
const cta = (title, text, btns) => `<section class="cta"><div class="wrap"><h2>${title}</h2><p>${text}</p><div class="btns">${btns}</div></div></section>`;
const onward = k => `<section class="wrap onward">${head('Next zone')}<div class="zgrid two">${zoneCards(k)}</div></section>`;
const out = (href, label, cls = '') => `<a class="btn ${cls}" href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;

const sports = () => zoneHero('sports', `<div class="btns"><a class="btn" href="#book">Book sports passes</a>${out(D.LINKS.rules, 'Rule book (PDF)', 'ghost')}</div>`)
  + sportsTop() + explorer('sports', 'Every sport')
  + bookingSection()
  + cta('Bring your college', 'Pick an event, fill a squad and register through the VIT-AP events portal.', '<a class="btn" href="#book">Book passes</a><a class="btn ghost" href="/contact">Ask the sports desk</a>') + onward('sports');

const stage = () => zoneHero('stage', '<div class="btns"><a class="btn" href="/passes">Register to perform</a><a class="btn ghost" href="#nights">See the pro-shows</a></div>')
  + stages()
  + `<section class="shows" id="nights"><div class="wrap">${head('After dark')}${bill()}</div></section>`
  + `<section class="wrap lineups" id="lineups">${head('Who played before')}${editions('sed')}</section>` + onward('stage');

const vasudaikam = () => zoneHero('vasudaikam', `<div class="btns"><a class="btn" href="mailto:${D.CULTURAL_MAIL}?subject=${encodeURIComponent('Vasudaikam 2027: our state contingent')}">Enter your state</a><a class="btn ghost" href="#parade">Walk the rally</a></div>`)
  + rallyPage() + vasuMore() + onward('vasudaikam');

const passes = () => `<section class="hero zhero"><div class="htext"><h1>Passes</h1><p>Register on the VIT-AP events portal, then make a pass to share.</p></div></section>
<section class="wrap doors"><a href="${D.LINKS.internal}" target="_blank" rel="noopener noreferrer"><h2>VIT-AP students</h2><p>For everyone enrolled on the Amaravati campus.</p><b>Open the portal</b></a>
  <a href="${D.LINKS.external}" target="_blank" rel="noopener noreferrer"><h2>Other colleges</h2><p>Register as an external participant.</p><b>Open the portal</b></a></section>
<section class="wrap">${head('How registration works')}<ol class="howto">${D.STEPS.map(([t, x]) => `<li><b>${t}</b><span>${x}</span></li>`).join('')}</ol>
  <p class="note">This website never takes payments and never asks for your university login.</p></section>
<section class="wrap maker"><div><h2>Make your pass</h2><p>It is drawn on this device and nothing is sent anywhere. It is a keepsake: entry is by portal registration.</p>
  <form id="pass"><label for="pn">Name</label><input id="pn" name="name" maxlength="26" autocomplete="name" placeholder="Ananya Reddy">
  <fieldset><legend>Pass</legend>${Object.keys(TRACKS).map((t, i) => `<label class="chip"><input type="radio" name="track" value="${t}" ${i ? '' : 'checked'}><span>${t}</span></label>`).join('')}</fieldset>
  <button class="btn">Download pass</button></form></div><div class="tilt"><canvas id="passcv" width="800" height="1180" role="img" aria-label="Preview of your pass"></canvas></div></section>`;

const tee = (c, i) => `<svg viewBox="0 0 400 400" aria-hidden="true"><path d="M128 48 60 84 24 168l58 24 14-26v196h208V166l14 26 58-24-36-84-68-36c-14 24-40 36-72 36s-58-12-72-36Z" fill="${c}" stroke="#070d15" stroke-width="6" stroke-linejoin="round"/><path d="M128 48c14 24 40 36 72 36s58-12 72-36" fill="none" stroke="#070d15" stroke-opacity=".5" stroke-width="10"/><image href="/art/${i ? 'logo' : 'mark'}.webp" x="${i ? 112 : 122}" y="138" width="${i ? 176 : 156}" height="90"/></svg>`;
const merch = () => `<section class="hero zhero"><div class="htext"><h1>Merchandise</h1><p>Festival T-shirts, sold through the VIT-AP events portal.</p></div></section>
<section class="wrap tees">${D.TEES.map((t, i) => `<article>${tee(t.base, i)}<div><h2>${t.title}</h2><p>${t.text}</p><p><b>${t.price}</b> in sizes S to XXL</p>${out(D.LINKS.shop, 'Buy on the portal')}</div></article>`).join('')}</section>
<p class="wrap note">Prices are from the 2026 collection. The shirts shown are illustrations, not final designs.</p>`;

const ini = n => n.replace(/^(Dr|Mr|Ms|Mrs|Miss)\.?\s+/i, '').split(/\s+/).filter(w => /^[A-Z]/.test(w)).map(w => w[0]).slice(-2).join('');
const hero = (h, p, btns = '') => `<section class="hero zhero"><div class="htext"><h1>${h}</h1><p>${p}</p>${btns ? `<div class="btns">${btns}</div>` : ''}</div></section>`;
const card = ([n, r, m]) => `<li class="person"><i aria-hidden="true">${ini(n)}</i><b>${n}</b><span>${r}</span>${m ? `<a href="mailto:${m}">${m}</a>` : ''}</li>`;

const touch = () => `<section class="touch" id="contact"><div class="wrap">${head('Get in touch')}<p class="tline">${D.CONVENOR.tagline}</p>
  <dl>${D.CONVENOR.name ? `<div><dt>${D.CONVENOR.role}</dt><dd>${D.CONVENOR.name}</dd></div>` : ''}<div><dt>Enquiries</dt><dd><a href="mailto:${D.CONVENOR.mail}" target="_top">${D.CONVENOR.mail}</a></dd></div></dl><p><a class="btn" href="mailto:${D.CONVENOR.mail}" target="_top" data-write>Write to us</a></p></div></section>`;
const team = () => hero('The team', 'The people behind VITopia.', '<a class="btn" href="#join">Join a student team</a><a class="btn ghost" href="#contact">Get in touch</a>')
  + `<section class="wrap crew"><p class="lede2">VITopia 2027 is organised by faculty coordinators, working with student teams on every desk to bring three days of sport, music and culture to the VIT-AP campus.</p>
    <div><h2>Convenor</h2><div class="conv"><i aria-hidden="true">${ini(D.CONVENOR.name)}</i><div><span>${D.CONVENOR.role}</span><b>${D.CONVENOR.name}</b><a href="mailto:${D.CONVENOR.mail}">Enquiries · ${D.CONVENOR.mail}</a></div></div></div></section>`
  + `<section class="wrap crew"><div><h2>Core committee</h2><ul class="people2">${D.CORE.filter(p => p[0] !== D.CONVENOR.name).map(card).join('')}</ul></div>
    <p class="note">Co-convenors as listed for 2027; to be confirmed by the festival office.</p></section>`
  + `<section class="wrap crew">${D.PEOPLE.map(g => ({ ...g, list: g.list.filter(p => p[2] !== D.CONVENOR.mail) })).filter(g => g.list.length).map(g => `<div><h2>${g.group === 'Convenors' ? 'Coordinators' : g.group}</h2><ul class="people2">${g.list.map(card).join('')}</ul></div>`).join('')}
    <p class="note">Faculty roles are the 2026 list. The 2027 committee will be confirmed by the festival office.</p></section>`
  + `<section class="wrap">${head('Student teams')}<ul class="desks">${D.DESKS.map(([n, t]) => `<li><b>${n}</b><span>${t}</span><i>2027 team announced soon</i></li>`).join('')}</ul></section>`
  + `<section class="wrap maker msg" id="join"><div><h2>Join a student team</h2><p>VIT-AP students: tell us which desk you want and what you can do. This opens your email app with the message filled in.</p></div>
    <form id="joinf" data-mail="${D.CONVENOR_MAIL}"><label for="jd">Desk</label><select id="jd" name="desk">${D.DESKS.map(([n]) => `<option>${n}</option>`).join('')}</select>
    <label for="jn">Name and registration number</label><input id="jn" name="who" required autocomplete="name"><label for="jb">What you can do</label><textarea id="jb" name="body" rows="4" required></textarea><button class="btn">Write the email</button></form></section>` + touch();

const nEvents = () => D.COUNTS.sports[0] + D.COUNTS.stage[0];
// the partner train: carriages roll sideways in a loop, stop when pointed at, and can be swiped on phones
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const partnerTrain = () => {
  const cars = (D.SPONSORS.length ? D.SPONSORS : D.OPEN_SLOTS.map(tier => ({ tier, open: true }))).map((s, i) => {
    const body = s.logo ? `<img src="${esc(s.logo)}" alt="${esc(s.name)}" loading="lazy">` : `<b>${esc(s.open ? 'Your brand here' : s.name)}</b>`;
    const href = s.open ? '#partner' : s.url;
    return `<li class="car${s.open ? ' open' : ''}" style="--i:${i}">${href ? `<a href="${esc(href)}"${s.open ? '' : ' target="_blank" rel="noopener noreferrer"'}>` : '<div>'}<span>${esc(s.tier || 'Partner')}</span>${body}${href ? '</a>' : '</div>'}<i class="wl"></i><i class="wr"></i></li>`;
  }).join('');
  const engine = '<li class="engine" aria-hidden="true"><div><span>VITopia</span><b>Express</b></div><i class="wl"></i><i class="wr"></i></li>';
  const set = hidden => `<ul class="cars"${hidden ? ' aria-hidden="true" inert' : ' aria-label="Partners"'}>${engine}${cars}</ul>`;
  return `<section class="trainsec" aria-labelledby="trainh"><div class="wrap">${head(`<span id="trainh">${D.SPONSORS.length ? 'Our partners' : '2027 partners'}</span>`)}</div>
  <div class="train"><div class="track">${set(false)}${set(true)}</div><div class="rail" aria-hidden="true"></div></div>
  <p class="wrap note">${D.SPONSORS.length ? 'Thank you to every partner of VITopia 2027.' : 'Every carriage is a partner slot for 2027. Tap one to claim it. Partners will be announced here.'}</p></section>`;
};
const sponsors = () => hero('Sponsorship &amp; Partners', 'Put your brand in front of a campus of 21,000+ students for three days in February.', '<a class="btn" href="#partner">Partner with us</a><a class="btn ghost" href="#tiers">See the tiers</a>')
  + `<section class="wrap">${head('Why VITopia')}<ul class="nums uni">${[[21000, '+', 'students', 'on the VIT-AP campus'], [D.DAYS, '', 'days', D.DATES], [nEvents(), '+', 'events', 'sports and stage'], [D.SHOWS.length, '', 'pro-show nights', 'the biggest crowds of the year'], [3, '', 'zones', 'Sports Arena, Dance &amp; Stage, Vasudaikam'], [200, '', 'acres', 'of campus in Amaravati']].map(([n, p, a, b]) => `<li><b data-to="${n}" data-plus="${p}">${n.toLocaleString('en-IN')}${p}</b><span>${a}</span><i>${b}</i></li>`).join('')}</ul></section>`
  + `<section class="wrap" id="tiers">${head('Ways to partner')}<div class="tiers">${D.TIERS.map(([t, s, l], i) => `<article style="--i:${i}"><h3>${t}</h3><p>${s}</p><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></article>`).join('')}</div>
    <p class="note">Every package is shaped with you. Ask for the deck with audience details and prices.</p></section>`
  + partnerTrain()
  + `<section class="wrap maker msg" id="partner"><div><h2>Partner with VITopia</h2><p>Tell us about your brand and what you have in mind. This opens your email app with the message filled in, addressed to the festival convenor.</p><p class="pmail">Partnership enquiries<a href="mailto:${D.SPONSOR_MAIL}">${D.SPONSOR_MAIL}</a></p></div>
    <form id="partnerf" data-mail="${D.SPONSOR_MAIL}"><label for="po">Organisation</label><input id="po" name="org" required autocomplete="organization"><label for="pt">Interested in</label><select id="pt" name="tier">${D.TIERS.map(([t]) => `<option>${t}</option>`).join('')}<option>Not sure yet</option></select>
    <label for="pb">Message</label><textarea id="pb" name="body" rows="4" required></textarea><button class="btn">Write the email</button></form></section>` + touch();

const accommodation = () => hero('Accommodation', 'Stay on campus in the VIT-AP hostels for the festival. Two kinds of room, booked through the hospitality desk.', '<a class="btn" href="#rooms">See the rooms</a><a class="btn ghost" href="#stay">How to book</a>')
  + `<section class="wrap" id="rooms">${head('Pick your room')}<div class="rooms">${D.ROOMS.map((r, i) => `<article class="${i ? 'ac' : 'nonac'}"><span class="kind">${i ? 'AC' : 'Non-AC'}</span><h3>${r.name}</h3><p class="price"><b>${rupees(r.price)}</b><i>per person, per day</i></p><ul>${r.perks.map(x => `<li>${x}</li>`).join('')}</ul><a class="btn${i ? '' : ' ghost'}" href="#stay">Book ${i ? 'AC' : 'non-AC'}</a></article>`).join('')}</div>
    <p class="note">${D.ROOMS_NOTE}</p></section>`
  + `<section class="wrap" id="stay">${head('How to book')}<ol class="howto"><li><b>Register</b><span>Register for your events on the VIT-AP events portal first.</span></li><li><b>Write to the desk</b><span>Mail the accommodation desk with your name, college, days of stay and AC or non-AC.</span></li><li><b>Pay and check in</b><span>Pay as the desk tells you, then check in at the hostel office with your college ID.</span></li></ol>
    <ul class="people2">${D.PEOPLE.find(g => g.group === 'Stay and travel').list.map(card).join('')}</ul></section>`
  + `<section class="wrap" id="travel">${head('Getting here')}<ol class="howto plain">${D.TRAVEL.map(([t, x]) => `<li><b>${t}</b><span>${x}</span></li>`).join('')}</ol>
    <p class="btns">${out(D.LINKS.map, 'Open in Google Maps')}</p></section>` + touch();

const contact = () => `<section class="hero zhero"><div class="htext"><h1>Contact</h1><p>Write to the desk you need. Festival questions go to the convenor.</p></div></section>
<section class="wrap people">${D.PEOPLE.map(g => `<div><h2>${g.group}</h2><ul>${g.list.map(([n, r, m]) => `<li><b>${n}</b><span>${r}</span><a href="mailto:${m}">${m}</a></li>`).join('')}</ul></div>`).join('')}</section>
<section class="wrap maker msg"><div><h2>Send a message</h2><p>This opens your email app with the message filled in.</p></div><form id="mail"><label for="ms">Subject</label><select id="ms" name="subject"><option>General question</option><option>Registration issue</option><option>Sponsorship</option><option>Technical support</option></select><label for="mb">Message</label><textarea id="mb" name="body" rows="5" required></textarea><button class="btn">Write the email</button></form></section>`;

const campus = () => `<section class="campus"><canvas id="campus" role="img" aria-label="A 3D model of the whole VIT-AP campus in morning sun, built from map data. Drag to look around."></canvas>
  <p class="cload" role="status">Loading the campus</p><div class="ctext"><h2>The campus in 3D</h2><p><span class="nw">Drag to look around.</span> <span class="nw">Pick a place to fly there.</span></p></div>
  ${['sports', 'stage', 'vasudaikam'].map(k => `<a class="flag" href="${Z[k].path}" data-flag="${k}" style="--ac:${Z[k].accent}">${Z[k].name}</a>`).join('')}
  <div class="stops"><div role="group" aria-label="Fly to">${Object.entries(STOPS).map(([k, n]) => `<button type="button" data-stop="${k}" aria-pressed="${k === 'overview'}">${n}</button>`).join('')}</div><div class="cside"><div><button type="button" class="cwalk" data-walk><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5.2a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4M8 22l2.5-6L9 12.5V8.5l4-1.5 2 3.5 3 1M12.5 14l2.5 3 1 5M9 8.5 6.500 10 6 13"/></svg>Walk the campus</button></div><div role="group" aria-label="Zoom"><button type="button" data-zoom=".75" aria-label="Zoom in">+</button><button type="button" data-zoom="1.33" aria-label="Zoom out">−</button></div></div></div></section>
<p class="wrap note cfact" aria-live="polite">${keep(D.PLACES.overview)}</p>
<p class="wrap note camp">Modelled in Blender from OpenStreetMap footprints, roads and courts (© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>, ODbL) and checked against Google Earth imagery. Heights follow mapped floor counts; where none is mapped they are estimated. The stage, crowd, rally, gate and cars are illustrative. People: Microsoft Rocketbox. Trees: EZ-Tree. Sky and ground textures: Poly Haven. <a href="${D.LINKS.map}" target="_blank" rel="noopener noreferrer">Directions on Google Maps</a></p>`;

export const PAGES = { home, campus, sports, stage, vasudaikam, passes, merch, contact, team, sponsors, accommodation, ...NEWPAGES };
export const slots = i => `<ol class="slots">${D.SCHEDULE[i].slots.map(([t, n, v, z]) => `<li style="--ac:${Z[z]?.accent || 'var(--cream)'}"><time>${t}</time><b>${n}</b><span>${v}</span>${!Z[z] ? '<i>Everyone</i>' : Z[z].path ? `<a href="${Z[z].path}">${Z[z].name}</a>` : `<i>${Z[z].name}</i>`}</li>`).join('')}</ol>`;
export const footer = () => `<div class="marquee" aria-hidden="true"><div>${`<span>VITopia Radio</span><span>${D.DATES_SHORT}</span><span>Register your team</span><span>Sports // Stage // Vasudaikam</span>`.repeat(6)}</div></div>
<div class="wrap fgrid"><div><picture><source type="image/avif" srcset="/art/mark-2027_s.avif"><img src="/art/mark-2027.webp" alt="VITopia" width="180" height="71" loading="lazy"></picture><p>The annual sports and cultural festival of VIT-AP University, Amaravati.</p><address>VIT-AP University<br>${D.UNI.address}<br><a href="mailto:${D.UNI.mail}">${D.UNI.mail}</a></address><p class="fconv">${D.CONVENOR.role}<br>${D.CONVENOR.name ? `<b>${D.CONVENOR.name}</b><br>` : ''}<a href="mailto:${D.CONVENOR.mail}">${D.CONVENOR.mail}</a></p><p class="fcopy">© ${D.START.getFullYear()} VITopia, VIT-AP University. All rights reserved.</p></div>
  <nav aria-label="Explore"><h2>Explore</h2><a href="/sports">Sports Arena</a><a href="/stage">Dance &amp; Stage</a><a href="/vasudaikam">Vasudaikam</a><a href="/campus">Campus in 3D</a><a href="/accommodation">Accommodation</a><a href="/merchandise">Merchandise</a><a href="/sponsors">Sponsorship</a><a href="/team">The team</a></nav>
  <nav aria-label="Festival"><h2>Festival</h2><a href="/events">All events</a><a href="/schedule">Schedule</a><a href="/artists">Artists</a><a href="/editions">Previous editions</a><a href="/gallery">Gallery</a><a href="/about">About VITopia</a><a href="/itinerary">My itinerary</a></nav>
  <nav aria-label="Help"><h2>Help</h2><a href="/passes">Passes</a><a href="/faqs">FAQs</a><a href="/travel">Getting here</a><a href="/contact">Contact</a><a href="${D.LINKS.rules}" target="_blank" rel="noopener noreferrer">Rule book (PDF)</a><a href="${D.LINKS.map}" target="_blank" rel="noopener noreferrer">Find the campus</a><a href="${D.UNI.site}" target="_blank" rel="noopener noreferrer">VIT-AP University</a></nav>
  <nav aria-label="Follow"><h2>Follow</h2><a href="${D.LINKS.instagram}" target="_blank" rel="noopener noreferrer">Instagram</a><a href="${D.LINKS.facebook}" target="_blank" rel="noopener noreferrer">Facebook</a><a href="${D.LINKS.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a><a href="${D.LINKS.youtube}" target="_blank" rel="noopener noreferrer">YouTube</a></nav></div>`;
