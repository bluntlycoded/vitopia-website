/* The festival's film, the second half of the opening: it plays once, by itself, and the site opens when it ends.
   Browsers only allow sound after a visitor's first tap, so it starts with sound where that is allowed and silent where it
   is not; a tap anywhere on it, or its Sound button, turns the sound on. Nobody can be kept here: Skip is always there, a very slow
   or metered connection goes straight in, and so does everybody when the film stands still for some seconds. */

const PATIENCE = 7;   // seconds the picture may stand still, at the start or later, before the site opens without it

export function openingFilm(el, done) {
  const film = el.querySelector('.ofilm'), sound = el.querySelector('.osound'), net = navigator.connection;
  const slow = net?.saveData || /2g/.test(net?.effectiveType ?? ''), file = Math.min(screen.width, screen.height) < 700 ? '/art/opening_m.mp4' : '/art/opening.mp4';
  // ("3g" is not counted: browsers guess it on many a first visit over a good line, and the watch below lets a truly slow one in)
  // the blurred copy behind it on upright screens: the film's middle, 15 times a second, on a canvas of 36 by 64 dots
  const glow = el.querySelector('.oglow'), pen = glow.getContext('2d', { alpha: false }), upright = matchMedia('(max-aspect-ratio: 1 / 1)');
  const paint = () => { if (!upright.matches || film.readyState < 2 || document.hidden) return; const h = film.videoHeight, w = h * innerWidth / innerHeight; pen.drawImage(film, (film.videoWidth - w) / 2, 0, w, h, 0, 0, glow.width, glow.height); };
  let brush = 0, clock = 0, first = null, still = 0, at = -1, over = false;
  const show = () => { sound.setAttribute('aria-pressed', String(!film.muted)); sound.querySelector('span').textContent = film.muted ? 'Tap for sound' : 'Sound on'; };
  const heard = on => { film.muted = !on; if (film.paused && !over) film.play().catch(() => {}); show(); };
  const tapped = e => { if (e.target.closest('.skipb')) return; const on = e.target.closest('.osound') ? film.muted : true; heard(on); el.toggleAttribute('data-hush', !on); };   // turned off by hand: the song stays quiet too (main.js)
  return {
    // its first seconds, fetched during the flight. Opening a film makes the graphics chip stop for a moment (0.4 to 1.4 s on a laptop), which would freeze the drone
    load() { if (slow || first) return; first = new AbortController(); fetch(file, { headers: { Range: 'bytes=0-1199999' }, priority: 'low', signal: first.signal }).then(r => r.arrayBuffer()).catch(() => {}); },
    play() {
      if (over) return; if (slow) return done();
      first?.abort(); el.classList.add('held'); el.dataset.beat = 'film'; film.onended = done; film.onerror = done; film.onplaying = () => { paint(); el.classList.add('rolling'); }; brush = setInterval(paint, 66); el.addEventListener('click', tapped);
      film.preload = 'auto'; film.src = file; film.muted = false; film.play().catch(() => { if (over) return; film.muted = true; show(); film.play().catch(() => {}); }); show();
      clock = setInterval(() => { if (document.hidden) return; if (film.currentTime !== at) { at = film.currentTime; still = 0; } else if (++still >= PATIENCE) done(); }, 1000);
    },
    stop() { over = true; clearInterval(clock); clearInterval(brush); first?.abort(); el.removeEventListener('click', tapped); film.onended = film.onerror = null; if (film.src) { film.muted = true; setTimeout(() => { film.pause(); film.removeAttribute('src'); film.load(); }, 700); } },
  };
}

/** Escape, Enter or Space goes in, except on the opening's own buttons, which do their own work. */
export const keyIn = finish => e => { if (['Escape', 'Enter', ' '].includes(e.key) && (e.key === 'Escape' || !e.target.closest?.('.intro button'))) { e.preventDefault(); finish(); } };

// The film without the flight before it, for a page that arrives slowly: waiting for the flight's 3D and pictures as well kept visitors away for some twenty seconds.
export function showFilm({ el, begun, done }) {
  let over = false; const finish = () => { if (over) return; over = true; removeEventListener('keydown', key); film.stop(); done(); }, key = keyIn(finish), film = openingFilm(el, finish);
  el.querySelector('.skipb').onclick = finish; addEventListener('keydown', key); begun?.(); film.play();
}
