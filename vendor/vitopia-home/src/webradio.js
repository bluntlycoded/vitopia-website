/* VITopia web radio: the festival's own channel for news, on top of the music stations.
   Two parts, both set in src/data.js (RADIO):
   - Bulletins: short updates typed in the dashboard under Radio updates (or any URL in RADIO.feed). The site checks
     every minute; a new bulletin pops up on screen, and if the radio is playing it is announced on air:
     a chime, the music dips, the bulletin is read out, the music comes back.
   - Live show: when RADIO.stream holds an internet-radio address (Icecast, AzuraCast, Zeno.fm and the
     like), "Listen live" plays it, so the festival desk can talk to everyone on the site in real time. */
import { RADIO } from './data.js';

export function createWebRadio({ radio, toast, onNews, onLive }) {
  let items = [], first = true, live = false, audio = null, speaking = false;
  const seen = new Set((() => { try { const v = JSON.parse(localStorage.getItem('vitopia-seen') || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } })());
  const save = () => { try { localStorage.setItem('vitopia-seen', JSON.stringify([...seen].slice(-200))); } catch {} };
  const unread = () => items.filter(n => !seen.has(n.id)).length;

  const voice = () => { const v = speechSynthesis.getVoices(); return v.find(x => /en-IN/i.test(x.lang)) || v.find(x => /^en-GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || null; };
  const say = text => new Promise(done => { const u = new SpeechSynthesisUtterance(text); u.voice = voice(); u.lang = u.voice?.lang || 'en-IN'; u.rate = 1; u.onend = u.onerror = done; speechSynthesis.speak(u); setTimeout(done, 30000); });
  // read bulletins on air: chime, music down, voice, music up
  async function announce(list) {
    if (!list.length || speaking || !('speechSynthesis' in window)) return; speaking = true; speechSynthesis.cancel();
    radio.duck(true); if (audio && live) audio.volume = .25; await radio.chime();
    for (const n of list) await say(`VITopia Radio. ${n.title}. ${n.text}`);
    radio.duck(false); if (audio) audio.volume = 1; speaking = false;
  }
  async function load() {
    try { const r = await fetch(`${RADIO.feed}${RADIO.feed.includes('?') ? '&' : '?'}t=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' }); if (!r.ok) return; items = (await r.json()).filter(n => n.id && n.title).sort((a, b) => String(b.time).localeCompare(String(a.time))); }
    catch { return; }
    const fresh = items.filter(n => !seen.has(n.id) && !n.quiet);
    if (!first && fresh.length) { toast(`Radio update: ${fresh[0].title}`); if (radio.on || live) announce(fresh.slice(0, 3)); }
    first = false; onNews(items, unread());
  }
  const api = {
    get live() { return live; }, get items() { return items; }, hasStream: !!RADIO.stream,
    markSeen() { items.forEach(n => seen.add(n.id)); save(); onNews(items, 0); },
    readLatest() { api.markSeen(); return announce(items.slice(0, 3)); },
    stopVoice() { if (speaking) { speechSynthesis.cancel(); radio.duck(false); speaking = false; } },
    async toggleLive() {
      if (!RADIO.stream) return;
      if (live) { audio.pause(); live = false; onLive(false); return; }
      radio.stop(); audio ??= Object.assign(new Audio(), { preload: 'none' }); audio.src = RADIO.stream;
      try { await audio.play(); live = true; onLive(true); if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: 'VITopia Live', artist: 'VITopia Radio', artwork: [{ src: '/art/icon.png', sizes: '512x512' }] }); }
      catch { live = false; onLive(false, 'The live show is off air right now.'); }
    },
    stopLive() { if (live) { audio.pause(); live = false; onLive(false); } },
  };
  load(); setInterval(() => { if (!document.hidden) load(); }, (RADIO.poll || 60) * 1000);
  return api;
}
