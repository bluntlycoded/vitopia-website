/* The opening, in two beats:
   1. a drone tows the VITopia flag across the dawn sky
   2. "Welcome to the world of VITopia 2027"; the song starts (as soon as the browser allows it) and
      "Click here to enter" opens the site. Skip intro jumps straight to the site. */
import { gpu } from '../../../src/lib/gpu.ts';
import { bitmap } from './picture.js';
import { openFlight } from './thread.js';
import { welcomeFilm } from './welcome.js';

// ready: what to wait for before take-off. wake: start the site's own 3D behind. welcome: the last beat is up. done: show the site.
export async function playIntro({ el, ready, wake, welcome, done, patience }) {
  let flight = null, over = false;
  const size = () => flight?.size(innerWidth, innerHeight);
  const key = e => { if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); finish(); } };
  const tidy = () => { flight?.tidy(); flight = null; };
  const finish = () => { if (over) return; over = true; removeEventListener('keydown', key); removeEventListener('resize', size); setTimeout(() => flight?.halt(), 400); setTimeout(tidy, 1500); clearTimeout(late); film.stop(); done(); };
  const sleep = ms => new Promise(r => setTimeout(r, ms)), beat = b => { el.dataset.beat = b; };
  // the welcome picture is a silent film that repeats until "Click here to enter"; its first frame shows until it can play. The sound is the VITopia song.
  // it downloads during the flight, not before (on one connection it held up everything the flight and the site need), and is opened after it
  const film = welcomeFilm(el);
  const hello = () => { beat('welcome'); film.play(3200); el.classList.add('held'); wake(); welcome?.(); el.querySelector('.enter').focus({ preventScroll: true }); };
  let flying = false, gone = false; const late = setTimeout(() => { if (over || flying) return; gone = true; hello(); }, patience), stop = () => { if (gone) tidy(); return over || gone; };
  el.querySelector('.skipb').onclick = finish; el.querySelector('.enter').onclick = finish; addEventListener('keydown', key);
  try {
    const img = await bitmap('flaglogo-2027', { small: true }); if (stop()) return;   // unpacked beside the page's own work, not in the middle of it
    flight = await openFlight(el.querySelector('canvas'), { w: innerWidth, h: innerHeight, dpr: Math.min(devicePixelRatio, gpu() === 'fine' ? 2 : 1), img }); addEventListener('resize', size); size();
    if (stop()) return; beat('dawn'); await Promise.all([ready, sleep(200)]); if (stop()) return; film.load();
    await flight.still(); await sleep(30); if (stop()) return; flying = true; el.classList.add('flying');   // only now: until the drone has been drawn once, the clock above still leads to the welcome
    await Promise.race([flight.fly(), sleep(15000)]); if (over) return;   // about five seconds; a drawing thread that has gone silent must not keep anybody here
    hello(); setTimeout(tidy, 1000);   // letting go of the 3D costs a few frames: after the welcome has faded in, not during
  } catch (e) { if (gone) return; console.warn('Opening skipped', e); finish(); }
}
