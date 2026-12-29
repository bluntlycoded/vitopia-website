/* The thread that draws the home page's painting (scene.js) and the drone's flight (flight.js). See thread.js for the page's side. */
import { gpuOf } from '../../../src/lib/gpu.ts';
import { ahead } from './picture.js';
import { PICTURES, HOW } from './scene-pictures.js';
const say = (part, d) => postMessage({ part, ...d }), now = {};
let page = null, scene = null, flight = null, sized = null;

const PARTS = {
  scene: {
    async open({ canvas, reduced, env, size, hidden }) {
      Object.assign(now, { size, hidden, audio: null, seen: true, pointer: null }); page = env;
      const p = PICTURES(env.small, env.people); ahead([size.w / Math.max(1, size.h) < 1.15 ? p.up : p.wide, ...p.cast], HOW);   // beside the 3D, not after it
      for (const k of ['webglcontextlost', 'webglcontextrestored']) canvas.addEventListener(k, () => say('scene', { does: k }));
      const { createScene } = await import('./scene.js');
      scene = await createScene(canvas, {
        reduced, getAudio: () => now.audio,
        env: { ...page, size: () => now.size, hidden: () => now.hidden, onPointer: f => { now.move = f; }, onVisible: f => { now.see = f; f(now.seen); }, onResize: f => { sized = f; } },
        onFrame(shows) { say('scene', { does: 'frame', shows }); },
      });
    },
    size(v) { now.size = v; sized?.(); }, pointer(v) { now.move?.(...v); }, seen(v) { now.seen = v; now.see?.(v); }, hidden(v) { now.hidden = v; }, audio(v) { now.audio = v; },
    start: () => { scene.start(); sized?.(); }, sleep: v => scene.sleep(v),
  },
  flight: {
    async open({ canvas, ...o }) { flight = await (await import('./flight.js')).createFlight(canvas, o); },
    size: v => flight?.size(...v), still: () => flight.still(), fly: async () => { await flight.fly(); }, halt: () => flight?.halt(), tidy: () => { flight?.tidy(); flight = null; },
  },
};
addEventListener('message', async ({ data: { part, does, value, n } }) => {
  try { await PARTS[part][does](value); if (n) say(part, { re: n }); } catch (e) { if (n) say(part, { re: n, error: String(e?.message ?? e) }); else console.warn('3D', part, does, e); }
});

// the page hands over its canvases only after this: can this browser draw 3D here at all?
let able = false, chip = null;
try {
  const open = o => (typeof requestAnimationFrame === 'function' ? new OffscreenCanvas(1, 1).getContext('webgl2', o) : null), good = open({ failIfMajorPerformanceCaveat: true }), gl = good ?? open();
  able = !!gl; if (able) chip = gpuOf(good); gl?.getExtension('WEBGL_lose_context')?.loseContext();
} catch { /* it cannot */ }
postMessage({ able, chip }); if (able) import('./scene.js').catch(() => {});   // on its way before it is asked for
