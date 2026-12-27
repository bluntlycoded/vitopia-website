/* The thread that draws the home page's painting (scene.js) and the drone's flight (flight.js). See thread.js for the page's side. */
import { SIGNS, WHO } from './routes.js';

const say = (part, d) => postMessage({ part, ...d }), now = {}, SPOTS = [...Object.values(SIGNS).flatMap(([l, t, r, b]) => [[l, t], [r, b]]), ...Object.values(WHO).map(p => [...p, true])];
let page = null, scene = null, flight = null, calm, sized = null; const quiet = new Promise(r => { calm = r; });

const PARTS = {
  scene: {
    async open({ canvas, reduced, env, size, hidden }) {
      Object.assign(now, { size, hidden, audio: null, seen: true, pointer: null }); page = env;
      for (const k of ['webglcontextlost', 'webglcontextrestored']) canvas.addEventListener(k, () => say('scene', { does: k }));
      const { createScene } = await import('./scene.js');
      scene = await createScene(canvas, {
        reduced, calm: quiet, getAudio: () => now.audio,
        env: { ...page, size: () => now.size, hidden: () => now.hidden, onPointer: f => { now.move = f; }, onVisible: f => { now.see = f; f(now.seen); }, onResize: f => { sized = f; } },
        onFrame(project, ballAt, view, { centre, wide }) { const spots = {}; for (const [x, y, still] of SPOTS) spots[`${x},${y},${still ? 1 : 0}`] = project(x, y, still); say('scene', { does: 'frame', view, centre, wide, spots, ball: ballAt() }); },
      });
      scene.onLayout(({ k, x, y, wide }) => { const { w, h } = now.size; say('scene', { does: 'layout', k, wide, w, h, cx: (w / 2 - x(0)) / k, cy: (h / 2 - y(0)) / k }); });
    },
    size(v) { now.size = v; sized?.(); }, pointer(v) { now.move?.(...v); }, seen(v) { now.seen = v; now.see?.(v); }, hidden(v) { now.hidden = v; }, audio(v) { now.audio = v; }, calm() { calm(); },
    start: () => { scene.start(); sized?.(); }, sleep: v => scene.sleep(v), hover: v => scene.hover(v), pan: v => scene.panBy(v), fly: async v => { await scene.flyTo(...v); },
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
let able = false; try { const gl = typeof requestAnimationFrame === 'function' && new OffscreenCanvas(1, 1).getContext('webgl2'); able = !!gl; gl && gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* it cannot */ }
postMessage({ able });
