import * as THREE from "three";
import { pictureUrl, RACK } from "./pictures";

/** One shirt model, one graphics canvas, any number of shirts: each picture is drawn here and copied to where it belongs on the page. */
export interface Look { front: string; back: string | null; frontFull: boolean; backFull: boolean }
export interface Pose { yaw: number; pitch?: number; lift?: number; time: number; roll?: number; zoom?: number }
interface Art { front: THREE.Texture | null; back: THREE.Texture | null; cloth: THREE.Color; backCloth: THREE.Color; last: number }

const ACCEPT = "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8"; // the same as an <img>, so the first picture is not downloaded twice
const FULL = [-0.665, -1.01, 1.33, 1.773], PRINT = [-0.375, -0.5, 0.75, 1]; // where a picture sits on the shirt: x, y, width, height
const blank = () => { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; return t; };

/** The colour around a picture's edge is taken as the shirt's own colour, so the print has no visible box around it. */
function edgeColour(img: ImageBitmap): THREE.Color | null {
  const c = document.createElement("canvas"); c.width = c.height = 24; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(img, 0, 0, 24, 24);
  const d = g.getImageData(0, 0, 24, 24).data, seen = new Map<string, { n: number; s: number[] }>(); let clear = 0;
  for (let i = 0; i < 24; i++) for (const [x, y] of [[i, 0], [i, 23], [0, i], [23, i]]) { const o = (y! * 24 + x!) * 4; if (d[o + 3]! < 128) { clear++; continue; } const k = [0, 1, 2].map((a) => d[o + a]! >> 5).join(), v = seen.get(k) ?? { n: 0, s: [0, 0, 0] }; v.n++; v.s = v.s.map((q, a) => q + d[o + a]!); seen.set(k, v); }
  const top = [...seen.values()].sort((a, b) => b.n - a.n)[0];
  if (!top || clear > 48) return null;
  const [r, gg, b] = top.s.map((q) => q / top.n / 255); return new THREE.Color().setRGB(r!, gg!, b!, THREE.SRGBColorSpace);
}

export class Studio {
  readonly canvas: HTMLCanvasElement;
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(21, 1, 1, 20); private shirt = new THREE.Group();
  private art = new Map<string, Art | Promise<Art>>(); private none = blank();
  private u = { uFront: { value: this.none as THREE.Texture }, uBack: { value: this.none as THREE.Texture }, uFrontAt: { value: new THREE.Vector4() }, uBackAt: { value: new THREE.Vector4() }, uHas: { value: new THREE.Vector2() }, uCloth: { value: new THREE.Color("#101014") }, uClothBack: { value: new THREE.Color("#101014") }, uTime: { value: 0 }, uFine: { value: 1 } };

  private constructor(model: ArrayBuffer) {
    this.canvas = document.createElement("canvas");
    this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.gl.toneMapping = THREE.ACESFilmicToneMapping; this.gl.toneMappingExposure = 1; this.gl.setPixelRatio(1);
    const [points, corners] = new Uint32Array(model, 0, 2) as unknown as [number, number], g = new THREE.BufferGeometry(); let at = 8;
    g.setAttribute("position", new THREE.BufferAttribute(new Int16Array(model, at, points * 4), 4, true)); at += points * 8;
    g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(model, at, points * 4), 4, true)); at += points * 4;
    g.setAttribute("info", new THREE.BufferAttribute(new Uint8Array(model, at, points * 4), 4, true)); at += points * 4;
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(model, at, corners), 1));
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
        attribute vec4 info; varying vec3 vRest; varying vec2 vInfo; uniform float uTime;`)
        .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        vec3 q = position * 1.25; float loose = smoothstep(.55, -1., q.y) + .8 * smoothstep(.6, .95, abs(q.x));
        float a1 = q.x * 3.1 + q.y * 2.3 + uTime * 1.35, a2 = q.x * -5.2 + q.y * 3.4 + uTime * 1.9;
        objectNormal = normalize(objectNormal - vec3(.05 * cos(a1) - .045 * cos(a2), .035 * cos(a1) + .03 * cos(a2), 0.) * loose * sign(objectNormal.z + .0001));`)
        .replace("#include <begin_vertex>", `vec3 transformed = q; vRest = q; vInfo = info.xy;
        transformed.z += loose * (.016 * sin(a1) + .009 * sin(a2)); transformed.x += loose * .012 * sin(uTime * 1.1 + q.y * 2.);`);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
        varying vec3 vRest; varying vec2 vInfo; uniform sampler2D uFront, uBack; uniform vec4 uFrontAt, uBackAt; uniform vec2 uHas; uniform vec3 uCloth, uClothBack; uniform float uFine; float kShade; float kInside;
        vec4 printAt(sampler2D t, vec4 r, float flip) { vec2 p = vec2(vRest.x * flip, vRest.y); vec2 uv = (p - r.xy) / r.zw; vec2 e = min(uv, 1. - uv) / fwidth(uv); float inside = clamp(min(e.x, e.y), 0., 1.); vec4 c = texture2D(t, uv); return vec4(c.rgb, c.a * inside); }`)
        .replace("#include <map_fragment>", `
        kInside = gl_FrontFacing ? 0. : 1.;
        float isBack = step(vRest.z, 0.);
        vec4 pf = printAt(uFront, uFrontAt, 1.), pb = printAt(uBack, uBackAt, -1.);
        vec4 art = isBack > .5 ? pb * vec4(1., 1., 1., uHas.y) : pf * vec4(1., 1., 1., uHas.x);
        vec3 cloth = mix(uCloth, uClothBack, isBack);
        art.a *= (1. - step(.75, vInfo.y)) * (1. - kInside); // nothing is printed on the collar or the inside
        diffuseColor.rgb = mix(cloth, art.rgb, art.a);
        float rib = step(.75, vInfo.y), ang = atan(vRest.x, vRest.z + .02);
        float ribs = rib * (.5 + .5 * sin(ang * 150.)) * uFine;
        float t = (abs(vRest.x) - .385) * .7 + (vRest.y - .555) * -.714, sleeve = step(-.26, (abs(vRest.x) - .385) * .714 + (vRest.y - .555) * .7) * step(.1, t);
        float stitch = 0.; // two rows of stitching above the hem and the cuffs
        stitch += (1. - sleeve) * (smoothstep(.006, .002, abs(vRest.y + .925)) + smoothstep(.006, .002, abs(vRest.y + .945)));
        stitch += sleeve * (smoothstep(.006, .002, abs(t - .5)) + smoothstep(.006, .002, abs(t - .515)));
        float seam = smoothstep(.007, .002, abs(abs(vRest.x) - .445 - .9 * (vRest.y - .46) * (vRest.y - .46))) * smoothstep(.12, .2, vRest.y); // where the sleeve joins
        float wear = max(max(stitch, ribs), seam);
        float mottle = sin(vRest.x * 61. + 3. * sin(vRest.y * 47.)) * sin(vRest.y * 53. + 2. * sin(vRest.x * 39.));
        diffuseColor.rgb = max(diffuseColor.rgb, vec3(.0095)) * (1. - .3 * wear) * (1. + .025 * mottle); // yarn is never one flat colour
        kShade = vInfo.x * mix(1., .34, kInside);`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec2 k = vRest.xy * 420.; float knit = uFine * (1. - smoothstep(.25, 1.1, fwidth(k.x))); normal = normalize(normal + knit * vec3(.10 * sin(k.x + .6 * sin(k.y)), .08 * sin(k.y), 0.)); normal = normalize(normal - vec3(dFdx(wear), dFdy(wear), 0.) * .35); }`)
        .replace("#include <opaque_fragment>", `
        { float edge = pow(1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.), 2.6); // the soft glow cotton has at its edges
          outgoingLight += edge * (.075 + .3 * diffuseColor.rgb) * vec3(1., .93, .95) * (1. - kInside); outgoingLight *= mix(.2, 1., kShade); }
        #include <opaque_fragment>`);
    };
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.position.y = 0.07; this.shirt.add(mesh); this.scene.add(this.shirt);
    // Soft boxes around the shirt, as in a photo studio, so folds read even on black cloth
    const room = new THREE.Scene(), box = (c: number, i: number, p: [number, number, number], s: [number, number]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); room.add(m); };
    room.background = new THREE.Color(0x2a2430); box(0xfff3e2, 9, [-5, 4, 4], [4, 5]); box(0xffe0f0, 5, [6, 1.5, 2.5], [2, 6]); box(0xffffff, 7, [0, 7, -1], [6, 3]); box(0xd9d4ff, 7, [-5, 1, -5], [2, 6]); box(0xffd9b8, 6, [5, 2, -5], [2, 6]);
    const pm = new THREE.PMREMGenerator(this.gl); this.scene.environment = pm.fromScene(room, 0.03, 0.1, 100, { size: 64 }).texture; /* cotton is matt, so a small one looks the same and is quick to make */ this.scene.environmentIntensity = 0.68; pm.dispose();
    const key = new THREE.DirectionalLight(0xfff1df, 3); key.position.set(-3.2, 3.4, 3.6); const side = new THREE.DirectionalLight(0xffd3e6, 1.1); side.position.set(4, 0.6, 1.2); this.scene.add(key, side);
  }
  static async create(): Promise<Studio> {
    const r = await fetch("/vote/shirt.bin"); if (!r.ok) throw new Error("shirt model");
    const s = new Studio(await new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    await s.gl.compileAsync(s.scene, s.cam); // where the browser can, this happens off the page's own thread
    return s;
  }
  /** Asks to be told, without holding up the page, when everything sent to the graphics chip so far is drawn. */
  mark(): () => boolean { const g = this.gl.getContext() as WebGL2RenderingContext, s = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); return () => !s || g.isContextLost() || g.getSyncParameter(s, g.SYNC_STATUS) === g.SIGNALED; }
  /** Milliseconds this device needs for one shirt, waiting until its graphics chip has really finished. */
  cost(to: CanvasRenderingContext2D, look: Look, w: number, pose: Pose): number {
    const g = this.gl.getContext(), dot = new Uint8Array(4), wait = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, dot); let best = Infinity;
    for (let i = 0; i < 3 && best > 0.3; i++) { const t = performance.now(); this.draw(to, look, w, pose); wait(); const ms = performance.now() - t; if (ms > 25) return ms; best = Math.min(best, ms); }
    return best;
  }
  get lost() { return this.gl.getContext().isContextLost(); }

  /** Whether the sharp picture has arrived. */
  sharp(look: Look, w: number) { const a = this.art.get(`${look.front}|${w}`); return !!a && !(a instanceof Promise); }
  private async texture(url: string, w: number) {
    const get = async (u: string) => { const r = await fetch(u, { headers: { Accept: ACCEPT } }); if (!r.ok) throw new Error(String(r.status)); return createImageBitmap(await r.blob(), { imageOrientation: "flipY", premultiplyAlpha: "none" }); };
    const img = await get(pictureUrl(url, w));
    const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(8, this.gl.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
    return { t, c: edgeColour(img) };
  }
  /** Fetches a shirt's pictures at the given width. The first call for each shirt takes a moment; after that it is instant. */
  load(look: Look, w: number): Promise<Art> {
    const key = `${look.front}|${w}`, had = this.art.get(key);
    if (had) return Promise.resolve(had);
    const p = Promise.all([this.texture(look.front, w), look.back ? this.texture(look.back, w) : null]).then(([f, b]) => { const cloth = f.c ?? b?.c ?? new THREE.Color("#15151a"), a: Art = { front: f.t, back: b?.t ?? null, cloth, backCloth: b?.c ?? cloth, last: performance.now() }; this.art.set(key, a); this.trim(); return a; });
    p.catch(() => this.art.delete(key)); this.art.set(key, p); return p;
  }
  private trim() { const ready = [...this.art].filter((e): e is [string, Art] => !(e[1] instanceof Promise)).sort((a, b) => a[1].last - b[1].last); for (const [k, a] of ready.slice(0, Math.max(0, ready.length - 26))) { a.front?.dispose(); a.back?.dispose(); this.art.delete(k); } }
  /** Draws one shirt and copies it to the canvas. False while its pictures are still coming. */
  draw(to: CanvasRenderingContext2D, look: Look, w: number, pose: Pose): boolean {
    let a = this.art.get(`${look.front}|${w}`);
    if (!a) void this.load(look, w).catch(() => {});
    if (!a || a instanceof Promise) a = this.art.get(`${look.front}|${RACK}`); // the smaller picture stands in until the sharp one arrives
    if (!a || a instanceof Promise) return false;
    a.last = performance.now(); const { width, height } = to.canvas, u = this.u;
    if (this.canvas.width < width || this.canvas.height < height) this.gl.setSize(Math.max(width, this.canvas.width), Math.max(height, this.canvas.height), false);
    const h = this.canvas.height; this.gl.setViewport(0, h - height - (h - height), width, height); this.gl.setScissor(0, 0, width, height); this.gl.setScissorTest(true);
    u.uFront.value = a.front ?? this.none; u.uBack.value = a.back ?? this.none; u.uHas.value.set(a.front ? 1 : 0, a.back ? 1 : 0); u.uCloth.value.copy(a.cloth); u.uClothBack.value.copy(a.backCloth);
    u.uFrontAt.value.fromArray(look.frontFull ? FULL : PRINT); u.uBackAt.value.fromArray(look.backFull ? FULL : PRINT); u.uTime.value = pose.time; u.uFine.value = height > 420 ? 1 : 0.5;
    this.shirt.rotation.set(pose.pitch ?? 0, pose.yaw, pose.roll ?? 0); this.shirt.position.y = pose.lift ?? 0;
    this.cam.aspect = width / height; this.cam.position.set(0, 0.12, (this.cam.aspect < 1 ? 6.5 / Math.max(this.cam.aspect, 0.6) : 6.5) / (pose.zoom ?? 1)); this.cam.lookAt(0, 0, 0); this.cam.updateProjectionMatrix();
    this.gl.render(this.scene, this.cam);
    to.clearRect(0, 0, width, height); to.drawImage(this.canvas, 0, h - height, width, height, 0, 0, width, height);
    return true;
  }
  dispose() { for (const a of this.art.values()) if (!(a instanceof Promise)) { a.front?.dispose(); a.back?.dispose(); } this.gl.dispose(); }
}
