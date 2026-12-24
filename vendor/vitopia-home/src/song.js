/* The VITopia song: VIT-AP's own VITopia film (VIDEOS.song in data.js), played through YouTube's player in a
   small card at the corner of the screen, looping, with a mute button. Browsers only let sound start after a
   click or a key, so the opening's "Click here to enter" (or Skip) starts it; without the opening, the card's
   Play button does. YouTube asks that its player stay visible, so the card shows the film while it plays. */
const API = 'https://www.youtube.com/iframe_api';

// one loader for YouTube's player API, shared by the song and the muted films
let ytApi = null;
export const loadYT = () => ytApi ??= new Promise((res, rej) => {
  if (window.YT?.Player) return res();
  const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev?.(); res(); };
  const s = document.createElement('script'); s.src = API; s.async = true; s.onerror = () => { ytApi = null; rej(new Error('YouTube did not load')); }; document.head.appendChild(s);
});
// a film that plays without its own sound, from `start` seconds, and loops back to `start` (the VITopia song is its music)
export function mutedFilm(el, id, start = 0, title = '') {
  return loadYT().then(() => new window.YT.Player(el, { videoId: id, host: 'https://www.youtube-nocookie.com', width: '100%', height: '100%',
    playerVars: { start, autoplay: 1, mute: 1, controls: 0, disablekb: 1, rel: 0, playsinline: 1, iv_load_policy: 3, fs: 0 },
    events: { onReady: e => { const p = e.target; p.mute(); p.seekTo(start, true); p.playVideo(); const f = p.getIframe(); f.tabIndex = -1; if (title) f.title = title; },
      onStateChange: e => { if (e.data === 0) e.target.seekTo(start, true); if (e.data === 0 || e.data === 2 || e.data === 5) e.target.playVideo(); } } }));   // nobody can pause it, so a pause is YouTube's: carry on
}

export function createSong(id) {
  try { const P = window.parent !== window && window.parent.__vx?.song; if (P) { const b = document.getElementById('song'); if (b) b.hidden = true; return P; } } catch {}
  const box = document.getElementById('song'), btn = box.querySelector('.mute');
  let player = null, made = null, api = null, playing = false, muted = false, held = false, want = false;
  const load = loadYT;
  const show = () => { btn.textContent = !playing ? 'Play' : muted ? 'Unmute' : 'Mute'; btn.setAttribute('aria-pressed', playing && muted); box.classList.toggle('on', playing && !muted); };
  // the player is made early, under the opening, so the click that ends the opening can start it at once
  function prepare() {
    if (!id) return Promise.reject(new Error('no song set'));
    box.hidden = false;
    return made ??= load().then(() => new Promise(res => {
      const pl = new window.YT.Player('ytp', { videoId: id,   // usable only once ready: until then `player` stays null
        width: 200, height: 113, host: 'https://www.youtube-nocookie.com',
        playerVars: { loop: 1, playlist: id, controls: 0, rel: 0, playsinline: 1, disablekb: 1, iv_load_policy: 3 },
        events: { onReady: () => { player = pl; res(pl); }, onStateChange: e => { const p = e.target; playing = e.data === 1 || (playing && e.data === 3); if (e.data === 0) p.playVideo(); show(); if (playing && (!want || held)) p.pauseVideo(); } } });
    }));
  }
  const go = p => { want = true; if (held) return; p.setVolume(80); muted ? p.mute() : p.unMute(); p.playVideo(); };
  function play() { if (player) go(player); else prepare().then(go).catch(() => { box.hidden = true; }); }
  btn.addEventListener('click', () => {
    if (!playing) { muted = false; return play(); }
    muted = !muted; muted ? player.mute() : player.unMute(); show();
  });
  // minimise to a slim bar (the choice is kept on this device; phones start minimised)
  const mini = box.querySelector('.smin'), setMin = v => { box.classList.toggle('min', v); mini.setAttribute('aria-expanded', !v); mini.setAttribute('aria-label', v ? 'Show the song player' : 'Minimise the song player'); };
  let saved = null; try { saved = localStorage.getItem('vitopia-song-min'); } catch {}
  setMin(false); mini.hidden = true; void saved;   // audio card only: the film itself is not shown
  mini.addEventListener('click', () => { const v = !box.classList.contains('min'); setMin(v); try { localStorage.setItem('vitopia-song-min', v ? '1' : '0'); } catch {} });
  show();
  return {
    prepare: () => prepare().catch(() => { box.hidden = true; }),
    // try to start; browsers that block sound until a click leave it waiting for the click
    play,
    // something else wants the speakers (the radio, the Vasudaikam film); hold the song, then give it back
    hold(v) { held = v; if (!player) return; if (v) player.pauseVideo(); else if (want) go(player); },
    get ready() { return !!id; },
  };
}
