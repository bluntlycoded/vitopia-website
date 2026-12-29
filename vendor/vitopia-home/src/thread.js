/* Drawing on a thread of its own. The home page's painting and the drone's flight are drawn by thread-worker.js where the browser can do that, so
   the page never waits for a frame: with everything on one thread it stood still for up to 0.6 s at a time on a slow machine. Browsers without it
   (Safari before 17) run the very same scene.js and flight.js on the page, as before. */
import { gpu, tellGpu } from '../../../src/lib/gpu.ts';

let started = null;
/** The thread, or null where the browser cannot draw 3D off the page. */
export const thread = () => started ??= new Promise(res => {
  if (typeof Worker === 'undefined' || !HTMLCanvasElement.prototype.transferControlToOffscreen) return res(null);
  // the thread asks for the chip's name, so the page does not stand still while the driver starts. Nobody else opens 3D meanwhile: two threads that open their first 3D at the same moment can lock each other out (seen in Chromium with ten pages open)
  let w; try { w = new Worker(new URL('./thread-worker.js', import.meta.url), { type: 'module' }); } catch { return res(null); }
  const end = able => { clearTimeout(late); w.onmessage = w.onerror = null; if (!able) w.terminate(); res(able ? w : null); }, late = setTimeout(() => end(false), 6000);
  w.onmessage = e => { if (e.data.chip) tellGpu(e.data.chip); end(e.data.able); }; w.onerror = e => { e.preventDefault?.(); end(false); };
});

/** Calls to one part of the thread, answered in order of their number. */
function line(w, part, heard) {
  let n = 0; const waiting = new Map();
  const on = ({ data: d }) => {
    if (d.part !== part) return;
    if (d.re) { const p = waiting.get(d.re); waiting.delete(d.re); if (d.error) p?.[1](new Error(d.error)); else p?.[0](d.value); } else heard?.(d);
  };
  w.addEventListener('message', on);
  return { tell: (does, value, move) => w.postMessage({ part, does, value }, move ?? []), ask: (does, value, move) => new Promise((yes, no) => { waiting.set(++n, [yes, no]); w.postMessage({ part, does, value, n }, move ?? []); }), end: () => w.removeEventListener('message', on) };
}

/** What the painting needs to know about the page around it. */
function around(canvas) {
  const box = canvas.parentElement, phone = matchMedia('(pointer: coarse)').matches, plain = gpu() === 'none', weak = gpu() === 'weak';
  return {
    phone, plain, weak, dpr: devicePixelRatio || 1, small: plain || phone || Math.min(screen.width, screen.height) < 700 || screen.width * devicePixelRatio < 1300,   // the small copies only on phones and very small screens: stretched over a laptop's screen they look blurred
    size: () => ({ w: box.clientWidth, h: box.clientHeight }), hidden: () => document.hidden,
    onPointer: f => addEventListener('pointermove', e => { if (e.pointerType === 'mouse') f(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true }),
    onVisible: f => new IntersectionObserver(([en]) => f(en.intersectionRatio > .12), { threshold: [0, .12, .2] }).observe(canvas),
    onResize: f => new ResizeObserver(f).observe(box),
  };
}

/** scene.js, on the thread or on the page: the same calls either way. */
export async function openScene(canvas, { onFrame, reduced, getAudio, start, people }) {
  const w = await thread(), env = { ...around(canvas), start, people };
  if (!w) {
    const s = await (await import('./scene.js')).createScene(canvas, { onFrame, reduced, getAudio, env });
    return { ...s, start() { s.start(); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); } };
  }
  let drawn, heard = false; const first = new Promise(r => { drawn = r; });
  const c = line(w, 'scene', d => {
    if (d.does === 'frame') {
      drawn(); onFrame(d.shows);
      const a = getAudio(); if (a || heard) c.tell('audio', a); heard = !!a;
    }
    else canvas.dispatchEvent(new Event(d.does));   // the graphics chip was taken away, or came back
  });
  const { phone, plain, weak, small, dpr } = env, off = canvas.transferControlToOffscreen();
  const ready = c.ask('open', { canvas: off, reduced, env: { phone, plain, weak, small, dpr, start, people }, size: env.size(), hidden: document.hidden }, [off]);
  env.onPointer((x, y) => c.tell('pointer', [x, y])); env.onVisible(v => c.tell('seen', v)); env.onResize(() => c.tell('size', env.size()));
  document.addEventListener('visibilitychange', () => c.tell('hidden', document.hidden));
  await ready;
  return {
    start() { c.tell('start'); return Promise.race([first, new Promise(r => setTimeout(r, 2500))]); },
    sleep: v => c.tell('sleep', !!v),
  };
}

/** flight.js, on the thread or on the page. */
export async function openFlight(canvas, o) {
  const w = await thread(); if (!w) return (await import('./flight.js')).createFlight(canvas, o);
  const c = line(w, 'flight'), off = canvas.transferControlToOffscreen(); await c.ask('open', { canvas: off, ...o }, [off, o.img]);
  return { size: (w, h) => c.tell('size', [w, h]), still: () => c.ask('still'), fly: () => c.ask('fly'), halt: () => c.tell('halt'), tidy() { c.tell('tidy'); c.end(); } };
}
