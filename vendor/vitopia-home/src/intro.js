/* The opening, in two beats:
   1. a drone tows the VITopia flag across the dawn sky, for two seconds
   2. the festival's film (welcome.js), once; the site opens when it ends. Skip intro jumps straight to the site. */
import { gpu } from '../../../src/lib/gpu.ts';
import { bitmap } from './picture.js';
import { openFlight, thread } from './thread.js';
import { openingFilm, keyIn } from './welcome.js';

// ready: what to wait for before take-off. begun: the film is up. done: show the site.
export async function playIntro({ el, ready, begun, done, patience }) {
  let flight = null, over = false;
  const size = () => flight?.size(innerWidth, innerHeight);
  const tidy = () => { flight?.tidy(); flight = null; };
  const finish = () => { if (over) return; over = true; removeEventListener('keydown', key); removeEventListener('resize', size); setTimeout(() => flight?.halt(), 400); setTimeout(tidy, 1500); clearTimeout(late); film.stop(); done(); };
  const key = keyIn(finish), film = openingFilm(el, finish);
  const sleep = ms => new Promise(r => setTimeout(r, ms)), beat = b => { el.dataset.beat = b; };
  const hello = () => { if (over) return; begun?.(); film.play(); };
  let flying = false, gone = false; const late = setTimeout(() => { if (over || flying) return; gone = true; hello(); }, patience), stop = () => { if (gone) tidy(); return over || gone; };
  el.querySelector('.skipb').onclick = finish; addEventListener('keydown', key);
  try {
    const img = await bitmap('flaglogo-2027', { small: true }); if (stop()) return;   // unpacked beside the page's own work, not in the middle of it
    await thread();   // it knows the chip by then
    if (stop()) return; flight = await openFlight(el.querySelector('canvas'), { w: innerWidth, h: innerHeight, dpr: Math.min(devicePixelRatio, gpu() === 'fine' ? 2 : 1), img }); addEventListener('resize', size); size();
    if (stop()) return; beat('dawn'); await Promise.all([ready, sleep(200)]); if (stop()) return; film.load();
    await flight.still(); await sleep(30); if (stop()) return; flying = true; el.classList.add('flying');   // only now: until the drone has been drawn once, the clock above still leads to the film
    await Promise.race([flight.fly(), sleep(15000)]); if (over) return;   // a drawing thread that has gone silent must not keep anybody here
    hello(); setTimeout(tidy, 1000);   // letting go of the 3D costs a few frames: after the film has begun
  } catch (e) { if (gone || over) return; console.warn('Flight skipped', e); gone = true; hello(); tidy(); }
}
