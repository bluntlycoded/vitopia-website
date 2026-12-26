/* The opening, in two beats:
   1. a drone tows the VITopia flag across the dawn sky
   2. "Welcome to the world of VITopia 2027"; the song starts (as soon as the browser allows it) and
      "Click here to enter" opens the site. Skip intro jumps straight to the site. */
import { gpu } from '../../../src/lib/gpu.ts';
import * as THREE from 'three';
import { TOW, LEN, TALL, NU, NV, flagTexture, buildDrone } from './intro-model.js';
import { welcomeFilm } from './welcome.js';

const TIME = 4.2;   // seconds in the air
const EASE = .62;    // how much slower it goes past the middle, where the name is read (0 is one speed all the way)

const REACH = 2.6;   // how far outside the left edge it starts, nose and rotors included: nothing of it shows before it flies in

// ready: what to wait for before take-off. wake: start the site's own 3D behind. welcome: the last beat is up. done: show the site.
export async function playIntro({ el, ready, wake, welcome, done, patience }) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 80); let gl, raf = 0, over = false, half = 8, fit = 1;
  const size = () => { gl?.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.position.z = 15; cam.updateProjectionMatrix(); half = Math.tan(cam.fov * Math.PI / 360) * 15 * cam.aspect; fit = Math.min(1.42, half / 4.1); };
  const key = e => { if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); finish(); } };
  const tidy = () => { cancelAnimationFrame(raf); if (!gl) return; scene.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); gl.dispose(); gl.forceContextLoss(); gl = null; };
  const finish = () => { if (over) return; over = true; removeEventListener('keydown', key); removeEventListener('resize', size); setTimeout(() => cancelAnimationFrame(raf), 400); setTimeout(tidy, 1500); clearTimeout(late); film.stop(); done(); };
  const sleep = ms => new Promise(r => setTimeout(r, ms)), beat = b => { el.dataset.beat = b; };
  // the welcome picture is a silent film that repeats until "Click here to enter"; its first frame shows until it can play. The sound is the VITopia song.
  // it downloads during the flight, not before (on one connection it held up everything the flight and the site need), and is opened after it
  const film = welcomeFilm(el);
  const hello = () => { beat('welcome'); film.play(3200); el.classList.add('held'); wake(); welcome?.(); el.querySelector('.enter').focus({ preventScroll: true }); };
  let flying = false, gone = false; const late = setTimeout(() => { if (over || flying) return; gone = true; hello(); }, patience), stop = () => { if (gone) tidy(); return over || gone; };
  el.querySelector('.skipb').onclick = finish; el.querySelector('.enter').onclick = finish; addEventListener('keydown', key);
  let flown; const flight = new Promise(r => { flown = r; });
  try {
    const img = await fetch('/art/flaglogo-2027.webp').then(r => r.blob()).then(createImageBitmap); if (stop()) return;   // unpacked beside the page's own work, not in the middle of it
    gl = new THREE.WebGLRenderer({ canvas: el.querySelector('canvas'), alpha: true, antialias: true }); gl.setPixelRatio(Math.min(devicePixelRatio, gpu() === 'fine' ? 2 : 1)); gl.toneMapping = THREE.NeutralToneMapping; size(); addEventListener('resize', size);
    scene.add(new THREE.HemisphereLight('#f4fbff', '#6d8fb0', 1.9)); const sun = new THREE.DirectionalLight('#fff0d6', 2.9), rim = new THREE.DirectionalLight('#4fd8c8', 2.2); sun.position.set(9, 4, 5); rim.position.set(-6, 3, -5); scene.add(sun, rim);
    const { g: drone, props } = buildDrone(); scene.add(drone);
    const geo = new THREE.PlaneGeometry(LEN, TALL, NU, NV), pos = geo.attributes.position, uv = geo.attributes.uv; // u runs from the mast to the fly end
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    const flag = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: flagTexture(img), side: THREE.DoubleSide, alphaTest: .5 })), mast = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, TALL + .3, 10), new THREE.MeshLambertMaterial({ color: '#0b1730' }));
    const ropeG = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)), rope = new THREE.LineSegments(ropeG, new THREE.LineBasicMaterial({ color: '#0b1730' }));
    const N = 80, petals = new THREE.InstancedMesh(new THREE.CircleGeometry(.075, 6), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), N), D = new THREE.Object3D();
    const seed = Array.from({ length: N }, (_, i) => { petals.setColorAt(i, new THREE.Color(['#ffb43c', '#ff9a2b', '#3fd0c0', '#ffe08a'][i % 4])); return { at: Math.random(), y: Math.random() - .5, z: Math.random() - .3, s: .6 + Math.random(), r: Math.random() * 6 }; });
    for (const o of [flag, rope, petals, mast]) o.frustumCulled = false; drone.traverse(o => { o.frustumCulled = false; });   // the graphics chip gets all of it before the flight, though it is still outside the picture
    scene.add(flag, mast, rope, petals);

    // the flight line, by distance along x; the flag follows exactly where the drone has been
    const line = (d, v) => { const u = d / (half + 2); return v.set(d, (.75 - u * .35 + .5 * Math.sin(u * 2.1 + .5)) * fit + .1, -2.2 * Math.max(0, -u) + .9 * Math.sin(u * 1.4)); };
    const P = new THREE.Vector3(), Q = new THREE.Vector3(); let t = 0, last = 0, woke = false;
    const frame = now => {
      if (!gl) return; if (now) raf = requestAnimationFrame(frame);
      const a = -half + 1.25 * fit, b = half + (TOW + LEN + 1.6) * fit, from = -half * 1.17 - REACH * fit, lead = (a - from) / ((b - a) * (1 + EASE));   // the run-in from outside, at the speed the crossing begins with
      const dt = last ? Math.min(t < lead * TIME ? .05 : .3, (now - last) / 1000) : 0; last = now; t += dt; const k = Math.min(1, t / TIME - lead);   // a slow first moment holds it back outside, it never jumps in
      const x = a + (b - a) * (k < 0 ? k * (1 + EASE) : k + EASE * Math.sin(k * Math.PI * 2) / (Math.PI * 2)), pace = 1 + EASE * Math.cos(Math.max(0, k) * Math.PI * 2);   // quick in, unhurried past the middle, quick out
      line(x, P); line(x + .2, Q); drone.position.copy(P); drone.position.y += Math.sin(t * 9) * .025; drone.scale.setScalar(fit * 1.3);
      drone.rotation.set(Math.sin(t * 3.1) * .07 + .2, -.34 + Math.sin(t * 1.7) * .06, -.1 - pace * .11 + Math.atan2(Q.y - P.y, .2)); for (const [p, dir] of props) p.rotation.y = t * 47 * dir;
      for (let i = 0; i < pos.count; i++) {
        const u = (i % (NU + 1)) / NU, v = .5 - Math.floor(i / (NU + 1)) / NV, amp = .07 + .5 * Math.sqrt(u), ph = u * 11 - t * 13;
        line(x - (TOW + u * LEN) * fit, Q);
        pos.setXYZ(i, Q.x + Math.cos(ph) * amp * .12, Q.y + (-.25 + v * TALL * (1 + .05 * u * Math.sin(ph * .6)) + Math.sin(ph * .55 + 1) * amp * .34 - u * u * .22) * fit, Q.z + (Math.sin(ph + v * 1.1) * amp + Math.sin(ph * 1.9 + v * 2.4) * amp * .22) * fit);
      }
      pos.needsUpdate = true; geo.computeVertexNormals();
      line(x - TOW * fit, Q); Q.y -= .25 * fit; mast.position.copy(Q); mast.scale.setScalar(fit);
      const hook = [P.x - .6 * fit, P.y - .1 * fit, P.z], h = (TALL / 2 + .1) * fit; ropeG.attributes.position.array.set([...hook, Q.x, Q.y + h, Q.z, ...hook, Q.x, Q.y - h, Q.z]); ropeG.attributes.position.needsUpdate = true;
      seed.forEach((p, i) => { // marigold petals shaken off the fly end
        const born = a + (b - a) * p.at, age = Math.max(0, (x - (TOW + LEN * .6) * fit - born) / 7); line(born, Q);
        D.position.set(born - age * .5, Q.y + p.y * 2.4 * fit - age * age * 1.1 - age * .7, Q.z + p.z); D.rotation.set(p.r + age * 5, age * 4, p.r); D.scale.setScalar(p.s * Math.min(1, age * 5)); D.updateMatrix(); petals.setMatrixAt(i, D.matrix);
      }); petals.instanceMatrix.needsUpdate = true;
      gl.render(scene, cam);
      if (k >= 1 && !woke) { woke = true; cancelAnimationFrame(raf); flown(); }
    };
    await gl.compileAsync(scene, cam); if (stop()) return;
    // one unseen frame hands the flag to the graphics chip; the sky waits until the chip has taken it (half a second on a phone)
    frame(0); for (let i = 0, was = performance.now(); i < 12; i++) { const now = await new Promise(requestAnimationFrame); if (i > 3 && now - was < 40) break; was = now; }
    if (stop()) return; beat('dawn'); await Promise.all([ready, sleep(200)]); if (stop()) return; flying = true; film.load();
    frame(0); await sleep(30); if (over) return; last = 0; el.classList.add('flying'); raf = requestAnimationFrame(frame);
    await flight; if (over) return;
    hello(); setTimeout(tidy, 1000);   // letting go of the 3D costs a few frames: after the welcome has faded in, not during
  } catch (e) { if (gone) return; console.warn('Opening skipped', e); finish(); }
}
