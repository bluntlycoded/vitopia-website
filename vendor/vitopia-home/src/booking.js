/* Book sports passes (Sports Arena page). Visitors pick events, enter their details and get a booking
   reference with the total entry fee. Payment happens on the VIT-AP events portal; the booking can also be
   mailed to the sports desk. Bookings are kept on the device so they can be found again. */
import { SPORTS, LINKS, SPORTS_MAIL, DATES } from './data.js';

const rupees = n => '₹' + n.toLocaleString('en-IN');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const EVENTS = SPORTS.flatMap((g, gi) => g.rows.map(([name, open, squad, fee], i) => ({ id: `${gi}-${i}`, group: g.title, name, open, squad, fee })));
const opens = (e, cat) => !cat || e.open.startsWith('Men, Women') || e.open.startsWith(cat);
const KEY = 'vitopia-bookings';
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

export const bookingSection = () => `
<section class="wrap book" id="book" aria-labelledby="bookh"><div class="rule"><h2 id="bookh">Book sports passes</h2></div>
  <p class="lede2">Pick your events, add your details and get a booking reference. Your place is confirmed when the entry fee is paid on the VIT-AP events portal.</p>
  <form id="bookf" novalidate>
    <fieldset class="bstep"><legend><b>1</b>Who is playing</legend>
      <div class="bgrid">
        <label>Category<select name="cat" required><option value="">Choose</option><option>Men</option><option>Women</option></select></label>
        <label>You are<select name="who" required><option value="internal">A VIT-AP student</option><option value="external">From another college</option></select></label>
      </div>
    </fieldset>
    <fieldset class="bstep"><legend><b>2</b>Pick your events</legend>
      ${SPORTS.map((g, gi) => `<div class="bgroup"><h3>${g.title}</h3><div class="bev">${g.rows.map(([n, o, s, f], i) => `
        <label class="ev"><input type="checkbox" name="ev" value="${gi}-${i}"><span><b>${n}</b><i>${s} · ${o}</i></span><em>${rupees(f)}</em></label>`).join('')}</div></div>`).join('')}
    </fieldset>
    <fieldset class="bstep"><legend><b>3</b>Your details</legend>
      <div class="bgrid">
        <label>Captain or player name<input name="name" required maxlength="40" autocomplete="name" placeholder="Ananya Reddy"></label>
        <label>College<input name="college" required maxlength="80" autocomplete="organization" placeholder="VIT-AP University"></label>
        <label>Phone<input name="phone" required type="tel" inputmode="tel" autocomplete="tel" pattern="[0-9 +]{10,16}" placeholder="98765 43210"></label>
        <label>Email<input name="email" required type="email" autocomplete="email" placeholder="you@college.edu"></label>
        <label>Team name <small>(team events)</small><input name="team" maxlength="40" placeholder="Optional"></label>
        <label>Players coming<input name="players" type="number" inputmode="numeric" min="1" max="40" value="1"></label>
      </div>
    </fieldset>
    <div class="bsum" aria-live="polite"><p><span id="bcount">No events picked</span><b id="btotal">₹0</b></p><button class="btn" type="submit">Book passes</button></div>
    <p class="note">Entry fees are the 2026 figures until the 2027 rule book is out. Fees are per team for team events and per entry otherwise.</p>
  </form>
  <div id="bdone" class="bdone" hidden tabindex="-1"></div>
  <div id="bmine"></div>
</section>`;

export function initBooking(toast) {
  const f = document.getElementById('bookf'); if (!f) return;
  const done = document.getElementById('bdone'), mine = document.getElementById('bmine');
  const picked = () => [...f.querySelectorAll('[name=ev]:checked')].map(c => EVENTS.find(e => e.id === c.value));
  const sync = () => {
    const cat = f.cat.value;
    for (const c of f.querySelectorAll('[name=ev]')) { const ok = opens(EVENTS.find(e => e.id === c.value), cat); c.disabled = !ok; if (!ok) c.checked = false; c.closest('.ev').classList.toggle('off', !ok); }
    const p = picked(), sum = p.reduce((a, e) => a + e.fee, 0);
    document.getElementById('bcount').textContent = p.length ? `${p.length} event${p.length > 1 ? 's' : ''} picked` : 'No events picked';
    document.getElementById('btotal').textContent = rupees(sum);
  };
  const ref = b => { let h = 2166136261; for (const ch of b.name + b.phone + b.events.join()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return 'VIT27-SP-' + (h >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6); };
  const mail = b => `mailto:${SPORTS_MAIL}?subject=${encodeURIComponent(`VITopia 2027: sports booking ${b.ref}`)}&body=${encodeURIComponent(
    `Booking ${b.ref}\n\nName: ${b.name}\nCollege: ${b.college}\nPhone: ${b.phone}\nEmail: ${b.email}\nCategory: ${b.cat}\nTeam: ${b.team || '-'}\nPlayers: ${b.players}\n\nEvents:\n${b.events.map(n => '- ' + n).join('\n')}\n\nTotal entry fee: ${rupees(b.total)}`)}`;
  const card = (b, open) => `<article class="bcard"><header><span>Booking reference</span><b>${b.ref}</b></header>
    <ul>${b.events.map(n => `<li>${esc(n)}</li>`).join('')}</ul>
    <p class="btot"><span>${esc(b.name)} · ${esc(b.college)}</span><b>${rupees(b.total)}</b></p>
    ${open ? `<p>Next: pay the entry fee on the events portal, then show this reference at the sports desk on ${DATES.split('–')[0]} February.</p>` : ''}
    <div class="btns"><a class="btn" href="${LINKS[b.who] || LINKS.internal}" target="_blank" rel="noopener noreferrer">Pay on the events portal</a><a class="btn ghost" href="${mail(b)}">Email the sports desk</a></div></article>`;
  const list = () => { const s = saved(); mine.innerHTML = s.length ? `<h3>Your bookings on this device</h3>${s.slice(-3).reverse().map(b => card(b, false)).join('')}` : ''; };
  f.addEventListener('change', sync);
  f.addEventListener('submit', e => {
    e.preventDefault(); const p = picked();
    if (!f.cat.value) { toast('Choose a category first.'); f.cat.focus(); return; }
    if (!p.length) { toast('Pick at least one event.'); f.querySelector('[name=ev]:not(:disabled)')?.focus(); return; }
    for (const n of ['name', 'college', 'phone', 'email']) if (!f[n].checkValidity()) { f[n].reportValidity(); return; }
    const b = { name: f.name.value.trim(), college: f.college.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), cat: f.cat.value, who: f.who.value, team: f.team.value.trim(), players: +f.players.value || 1, events: p.map(e => e.name), total: p.reduce((a, e) => a + e.fee, 0), at: Date.now() };
    b.ref = ref(b); const s = saved().filter(x => x.ref !== b.ref); s.push(b); try { localStorage.setItem(KEY, JSON.stringify(s.slice(-10))); } catch {}
    done.innerHTML = `<h3>Booked. Keep this reference.</h3>${card(b, true)}`; done.hidden = false; done.focus(); done.scrollIntoView({ block: 'start', behavior: 'smooth' }); list();
  });
  sync(); list();
}
