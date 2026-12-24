/* The welcome screen without the drone's flight before it. A phone on a slow connection opens on this at once: waiting for
   the flight's 3D and pictures kept "Click here to enter" away for some twenty seconds. It needs nothing but this file. */

/** The silent film behind the words. Its first picture stands there until it can play, and stays on a very slow or metered connection. */
export function welcomeFilm(el) {
  const film = el.querySelector('.wvid'), upright = matchMedia('(max-aspect-ratio: 6 / 5)'), net = navigator.connection; let on = false, playing = false;
  const load = () => { film.muted = true; film.src = upright.matches ? '/art/welcome_m.mp4' : '/art/welcome.mp4'; film.preload = 'auto'; if (playing) film.play().catch(() => {}); }, turned = () => { if (on) load(); };
  upright.addEventListener('change', turned);
  return {
    load() { if (on || net?.saveData || /2g|3g/.test(net?.effectiveType ?? '')) return; on = true; load(); },
    play() { this.load(); playing = true; if (on) film.play().catch(() => {}); },
    stop() { upright.removeEventListener('change', turned); setTimeout(() => { film.pause(); film.removeAttribute('src'); film.load(); }, 1200); },
  };
}

// after: what the film waits for (the site's own pictures come first). The rest as in intro.js.
export function showWelcome({ el, after, wake, welcome, done }) {
  const film = welcomeFilm(el), enter = el.querySelector('.enter'); let over = false;
  const key = e => { if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); finish(); } };
  const finish = () => { if (over) return; over = true; removeEventListener('keydown', key); film.stop(); done(); };
  el.querySelector('.skipb').onclick = finish; enter.onclick = finish; addEventListener('keydown', key);
  el.dataset.beat = 'welcome'; el.classList.add('held'); welcome?.(); enter.focus({ preventScroll: true });
  after.then(() => { if (!over) { wake(); film.play(); } });
}
