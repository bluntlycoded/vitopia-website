import * as THREE from 'three';
import { gpu } from '../../../src/lib/gpu.ts';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* The golden armillary from web2.0, set inside a heavy gold ring.
   It works like a gimbal and never stops: the outer ring turns about the vertical axis, the second
   ring inside it about the horizontal, and the core inside that about the third axis and its own rod. */
export async function mountEmblem(canvas, reduced) {
  const rest = () => new Promise(r => setTimeout(r, 40)); // built in short steps with a pause between, so scrolling never waits for it
  const box = canvas.parentElement, renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const chip = gpu(), phone = matchMedia('(pointer: coarse)').matches || chip !== 'fine'; if (chip === 'none') reduced = true; /* one still picture */ renderer.setPixelRatio(Math.min(devicePixelRatio || 1, chip !== 'fine' ? 1 : phone ? 1.5 : 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer), env = phone ? null : pm.fromScene(new RoomEnvironment(), .04).texture; scene.environment = env;
  const warm = new THREE.DirectionalLight(0xffb35c, 2.2); warm.position.set(-2, 2, 3); const pink = new THREE.DirectionalLight(0xff4f9a, 2.4); pink.position.set(3, -1, 2); scene.add(warm, pink);
  const cam = new THREE.PerspectiveCamera(28, 1, 1, 4000), root = new THREE.Group(); scene.add(root);
  // phones use a ready-made picture of the same gold (art-src/emblem-gold.html) instead of working out the reflections
  const ball = phone && await new THREE.TextureLoader().loadAsync('/art/gold.webp'); if (ball) { ball.colorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; }
  const metal = (color, roughness, tint) => (phone ? new THREE.MeshMatcapMaterial({ matcap: ball, color: tint }) : new THREE.MeshStandardMaterial({ color, metalness: 1, roughness })), gold = metal(0xf0c978, .2, 0xffffff), deep = metal(0xd9ae5a, .28, 0xeeddd0);
  const torus = (r, t, m) => new THREE.Mesh(new THREE.TorusGeometry(r, t, phone ? 16 : 28, phone ? 110 : 180), m);

  // the outer ring the armillary turns in (no edition number on it)
  const dial = new THREE.Group(); root.add(dial); dial.add(torus(130, 15, gold));

  const meridian = new THREE.Group(); meridian.add(torus(102, 5.5, gold)); dial.add(meridian);
  for (const y of [102, -102]) { const k = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), gold); k.position.y = y; meridian.add(k); }
  const second = new THREE.Group(); second.rotation.x = 1.1; second.add(torus(85, 4.6, deep)); meridian.add(second);
  for (const x of [93, -93]) { const k = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), gold); k.position.x = x; meridian.add(k); }
  const tilt = new THREE.Group(), spin = new THREE.Group(); tilt.rotation.z = -.7; tilt.add(spin); second.add(tilt);
  tilt.add(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 154, 20), gold));
  const ecl = torus(62, 4.6, gold); ecl.rotation.x = Math.PI / 2 - .41; const eq = torus(50, 4, deep); eq.rotation.set(Math.PI / 2 + .38, .5, 0);
  spin.add(ecl, eq, new THREE.Mesh(new THREE.SphereGeometry(21, 48, 32), gold));

  await rest(); await renderer.compileAsync(scene, cam); await rest();
  let visible = true, last = performance.now(), raf = 0, t = 0, slow = 0;
  const draw = () => renderer.render(scene, cam);
  const size = () => { const w = box.clientWidth || 1, h = box.clientHeight || 1; renderer.setSize(w, h, false); cam.aspect = w / h; cam.position.z = 330 / 2 / Math.tan(14 * Math.PI / 180) / Math.min(1, w / h); cam.updateProjectionMatrix(); draw(); };
  const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }); ro.observe(box); io.observe(box); size();
  const tick = now => { raf = requestAnimationFrame(tick); if (!visible || document.hidden) { last = now; return; } if (phone && now - last < 28) return; if (now - last > 70 && ++slow > 25) return cancelAnimationFrame(raf); /* this device cannot keep up: it stays as a still */ const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt; meridian.rotation.y += dt * .8; second.rotation.x += dt * .62; tilt.rotation.z += dt * .5; spin.rotation.y += dt * 1.1; root.rotation.y = Math.sin(t * .5) * .32; draw(); };
  if (!reduced) raf = requestAnimationFrame(tick);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); env?.dispose(); if (ball) ball.dispose(); pm.dispose(); renderer.dispose(); renderer.forceContextLoss(); };
}
