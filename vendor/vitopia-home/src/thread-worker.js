/* The thread that draws the home page's painting (scene.js) and the drone's flight (flight.js). See thread.js for the page's side. */
const say = (part, d) => postMessage({ part, ...d }), now = {};
let page = null, scene = null, flight = null, sized = null;

const PARTS = {
  scene: {
    async open({ canvas, reduced, env, size, hidden }) {
      Object.assign(now, { size, hidden, audio: null, seen: true, pointer: null }); page = env;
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
let able = false; try { const gl = typeof requestAnimationFrame === 'function' && new OffscreenCanvas(1, 1).getContext('webgl2'); able = !!gl; gl && gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* it cannot */ }
postMessage({ able });
