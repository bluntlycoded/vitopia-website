/* The welcome screen without the drone's flight before it. A phone on a slow connection opens on this at once: waiting for
   the flight's 3D and pictures kept "Click here to enter" away for some twenty seconds. It needs nothing but this file. */

/** The silent film behind the words. Its first picture stands there until it can play, and stays on a very slow or metered connection. */
export function welcomeFilm(el) {
  const film = el.querySelector('.wvid'), upright = matchMedia('(max-aspect-ratio: 1 / 1)'), net = navigator.connection; let on = false, wait = 0;
  const file = () => (upright.matches ? '/art/welcome_m.mp4' : '/art/welcome.mp4'), slow = () => net?.saveData || /2g|3g/.test(net?.effectiveType ?? '');
  const open = () => { film.muted = true; film.preload = 'auto'; film.src = file(); film.play().catch(() => {}); }, turned = () => { if (on) open(); };
  upright.addEventListener('change', turned);
  return {
    // only the download. Opening a film makes the graphics chip stop for a moment (0.4 to 1.4 s on a laptop), which froze the drone in mid-flight
    load() { if (!slow()) fetch(file(), { priority: 'low' }).then(r => r.arrayBuffer()).catch(() => {}); },
    // opened once the welcome stands still on its picture, which is the film's own first frame. Never opened when the visitor has already gone in
    play(after = 0) { if (!slow()) wait = setTimeout(() => { on = true; open(); }, after); },
    stop() { clearTimeout(wait); on = false; upright.removeEventListener('change', turned); if (film.src) setTimeout(() => { film.pause(); film.removeAttribute('src'); film.load(); }, 1200); },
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
