/* VITopia Radio: three original loops, synthesised in the browser. No audio files, nothing to license.
   Notes are semitones from the station root. Patterns are 16 steps to the bar. */
const p = s => [...s].map(c => (c === '.' ? 0 : c === 'x' ? 1 : .5));
export const STATIONS = [
  { name: 'Amaravati Sunset Beats', mood: 'Slow synths for golden hour', bpm: 96, root: 45, chords: [[0, 3, 7, 10], [-4, 0, 3, 7], [-7, -4, 0, 3], [-2, 2, 5, 8]],
    kick: p('x.....x.x.......'), snare: p('....x.......x...'), hat: p('o.x.o.x.o.x.o.xo'), bass: p('x..x..x.x..x..x.'), lead: [12, 0, 15, 0, 0, 19, 0, 15, 0, 12, 0, 10, 0, 7, 0, 0] },
  { name: 'Arena Warm-up', mood: 'Four to the floor, no sitting down', bpm: 124, root: 43, chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
    kick: p('x...x...x...x...'), snare: p('....x.......x..o'), hat: p('..x...x...x...xo'), bass: p('..x...x...x...x.'), lead: [0, 0, 12, 0, 0, 15, 0, 0, 12, 0, 0, 10, 0, 0, 7, 0] },
  { name: 'Dhol Drive', mood: 'Drums first, everything else after', bpm: 108, root: 38, chords: [[0, 7, 12], [0, 7, 12], [-2, 5, 10], [0, 7, 12]], dhol: true,
    kick: p('x..x..x.x..x..x.'), snare: p('..o.xo....o.xo.o'), hat: p('x.o.x.o.x.o.x.o.'), bass: p('x.......x..x....'), lead: [12, 0, 13, 12, 0, 16, 0, 17, 0, 16, 13, 0, 12, 0, 0, 0] },
];
const hz = n => 440 * 2 ** ((n - 69) / 12);

function kit(ctx, out) {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const env = (t, a, peak, dur, to = out) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); g.connect(to); return g; };
  const osc = (type, f, t, dur, dest) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(dest); o.start(t); o.stop(t + dur + .05); return o; };
  const hiss = (t, dur, peak, type, f) => { const s = ctx.createBufferSource(); s.buffer = noise; const q = ctx.createBiquadFilter(); q.type = type; q.frequency.value = f; s.connect(q).connect(env(t, .001, peak, dur)); s.start(t, Math.random() * .5, dur + .05); };
  return {
    kick(t, v, dhol) { const o = osc('sine', dhol ? 130 : 150, t, .35, env(t, .002, .85 * v, dhol ? .34 : .28)); o.frequency.exponentialRampToValueAtTime(dhol ? 58 : 44, t + .11); },
    snare(t, v, dhol) { if (dhol) { osc('triangle', 330, t, .09, env(t, .001, .42 * v, .09)).frequency.exponentialRampToValueAtTime(230, t + .06); hiss(t, .05, .28 * v, 'bandpass', 2600); } else { hiss(t, .17, .36 * v, 'highpass', 1500); osc('triangle', 190, t, .1, env(t, .001, .22 * v, .1)); } },
    hat(t, v) { hiss(t, .045, .12 * v, 'highpass', 7500); },
    bass(t, n, dur) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(160, t + dur); f.connect(env(t, .006, .34, dur)); osc('sawtooth', hz(n), t, dur, f); },
    lead(t, n, dur, send) { const g = env(t, .006, .12, dur); g.connect(send); osc('triangle', hz(n), t, dur, g); const h = env(t, .004, .03, dur * .6); osc('square', hz(n + 12), t, dur * .6, h); },
    pad(t, notes, dur) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100; const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + dur * .3); g.gain.linearRampToValueAtTime(.0001, t + dur * 1.05); f.connect(g).connect(out); for (const n of notes) for (const de of [-5, 6]) { osc('sawtooth', hz(n + 24), t, dur * 1.05, f).detune.value = de; } },
  };
}
export function buildGraph(ctx) {
  const bus = ctx.createGain(), comp = ctx.createDynamicsCompressor(), master = ctx.createGain(), an = ctx.createAnalyser();
  comp.threshold.value = -16; comp.ratio.value = 4; an.fftSize = 256; an.smoothingTimeConstant = .78;
  const delay = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(); fb.gain.value = .34; wet.gain.value = .5;
  delay.connect(fb).connect(delay); delay.connect(wet).connect(bus);
  bus.connect(comp).connect(master).connect(an).connect(ctx.destination);
  return { bus, master, an, delay, kit: kit(ctx, bus) };
}
export function playStep(g, s, step, t) {
  const i = step % 16, bar = Math.floor(step / 16), ch = s.chords[bar % 4], six = 60 / s.bpm / 4, k = g.kit;
  if (i === 0) { k.pad(t, ch.map(n => s.root + n), six * 16); g.delay.delayTime.value = six * 3; }
  if (s.kick[i]) k.kick(t, s.kick[i], s.dhol);
  if (s.snare[i]) k.snare(t, s.snare[i], s.dhol);
  if (s.hat[i]) k.hat(t, s.hat[i]);
  if (s.bass[i]) k.bass(t, s.root + ch[0], six * 1.8);
  const l = s.lead[(i + (bar % 2 ? 4 : 0)) % 16]; if (l && bar % 8 > 1) k.lead(t, s.root + 24 + l, six * 2.6, g.delay);
}

export function createRadio(onChange) {
  let ctx, g, timer, step = 0, next = 0, on = false, st = 0, vol = .7, bins;
  const pump = () => { const s = STATIONS[st]; while (next < ctx.currentTime + .18) { playStep(g, s, step++, next); next += 60 / s.bpm / 4; } };
  const api = {
    get on() { return on; }, get station() { return st; }, get volume() { return vol; },
    async play() {
      if (!ctx) { ctx = new AudioContext(); g = buildGraph(ctx); bins = new Uint8Array(g.an.frequencyBinCount); }
      await ctx.resume(); if (on) return; on = true; next = ctx.currentTime + .06; step = 0;
      g.master.gain.cancelScheduledValues(0); g.master.gain.setValueAtTime(0, ctx.currentTime); g.master.gain.linearRampToValueAtTime(vol, ctx.currentTime + .5);
      timer = setInterval(pump, 60); pump(); onChange(api);
    },
    stop() { if (!on) return; on = false; clearInterval(timer); g.master.gain.cancelScheduledValues(0); g.master.gain.setTargetAtTime(0, ctx.currentTime, .12); onChange(api); },
    toggle() { on ? api.stop() : api.play(); },
    duck(d) { if (on) g.master.gain.setTargetAtTime(d ? vol * .18 : vol, ctx.currentTime, .15); },
    async chime() {
      if (!ctx) { ctx = new AudioContext(); g = buildGraph(ctx); bins = new Uint8Array(g.an.frequencyBinCount); } await ctx.resume();
      if (!on) g.master.gain.setValueAtTime(vol, ctx.currentTime);
      const t = ctx.currentTime + .05; [76, 81, 88].forEach((n, i) => { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'sine'; o.frequency.value = 440 * 2 ** ((n - 69) / 12); e.gain.setValueAtTime(.0001, t + i * .16); e.gain.linearRampToValueAtTime(.22, t + i * .16 + .01); e.gain.exponentialRampToValueAtTime(.0001, t + i * .16 + .7); o.connect(e).connect(ctx.destination); o.start(t + i * .16); o.stop(t + i * .16 + .75); });
      await new Promise(r => setTimeout(r, 1000));
    },
    tune(i) { st = (i + STATIONS.length) % STATIONS.length; step = 0; onChange(api); },
    setVolume(v) { vol = v; if (on) g.master.gain.setTargetAtTime(v, ctx.currentTime, .05); },
    levels(n) { if (!on) return Array(n).fill(0); g.an.getByteFrequencyData(bins); return Array.from({ length: n }, (_, i) => bins[Math.floor((i / n) ** 1.6 * 70) + 1] / 255); },
    // for the scene: loudness of the low end, or null when off
    audio() { if (!on) return null; g.an.getByteFrequencyData(bins); return { bpm: STATIONS[st].bpm, energy: Math.min(1, (bins[1] + bins[2] + bins[3]) / 640) }; },
  };
  return api;
}
