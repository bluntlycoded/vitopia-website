import { file } from "@/lib/files";
import * as THREE from "three";
import type { Kind } from "@/lib/vote/kinds";
import { bend, FAR, FIELD, type Fit, GRID, type Shape } from "./fit";
import { pictureUrl, RACK } from "./pictures";

/** One graphics canvas for any number of T-shirts and hoodies: each is drawn here and copied to where it belongs on the page.
 *  A design is shown in one of two ways. With a shape, the model takes the outline of the shirt in the designer's picture and shows that picture's own pixels, so nothing on it is redrawn or recoloured. Without one, the picture is a print on a plain one. */
export interface Look { kind: Kind; front: string; back: string | null; frontFit: Fit; backFit: Fit; shape?: Shape | null }
/** fast: it is being turned, so every frame counts */
export interface Pose { yaw: number; pitch?: number; lift?: number; time: number; roll?: number; zoom?: number; sway?: number; fast?: boolean }
/** What a design's pictures are kept under. The kind counts too: a T-shirt and a hoodie can wear the same picture, and each needs its own model. */
const named = (look: Look, w: number) => `${look.kind}|${look.front}|${w}`;
/** The model of a T-shirt or a hoodie, wearing a designer's picture, or (once one is needed) plain cloth */
interface Garment { photo: THREE.Mesh; cloth?: THREE.Mesh }
interface Art { front: THREE.Texture | null; back: THREE.Texture | null; cloth: THREE.Color; backCloth: THREE.Color; bent: THREE.DataTexture | null; last: number }

const ACCEPT = "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8"; // the same as an <img>, so the first picture is not downloaded twice
const PLACE: Record<Kind, Record<Fit, number[]>> = { // where a print sits: x, y, width, height
  tshirt: { full: [-0.665, -1.01, 1.33, 1.773], body: [-0.52, -0.83, 1.04, 1.387], print: [-0.375, -0.5, 0.75, 1], whole: [-0.375, -0.5, 0.75, 1] },
  hoodie: { full: [-0.6, -1.01, 1.2, 1.6], body: [-0.5, -0.85, 1, 1.333], print: [-0.34, -0.52, 0.68, 0.907], whole: [-0.34, -0.52, 0.68, 0.907] },
};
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

/** A colour as the numbers in its hex code, with no conversion. */
const raw = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);
const f = (n: number) => n.toFixed(4);
/** The designer's own picture on the bent model. Each point knows where it is in the front picture and in the back one. The light only changes by as much as the shirt has turned since its picture was taken: facing the viewer, the picture is untouched. */
const PHOTO = {
  vertex: `attribute vec4 info; uniform sampler2D uBent; uniform float uTurn, uTime, uSway; varying vec2 vFront, vBack; varying vec4 vLining; varying vec3 vNow, vWas, vRest; varying float vHood, vHid;
    vec4 bent(vec2 p) { vec2 g = clamp((p - vec2(${f(FIELD[0])}, ${f(FIELD[1])})) / vec2(${f(FIELD[2])}, ${f(FIELD[3])}), 0., 1.) * ${f(GRID - 1)}; vec2 c = min(floor(g), ${f(GRID - 2)}), k = g - c; ivec2 i = ivec2(c);
      return mix(mix(texelFetch(uBent, i, 0), texelFetch(uBent, i + ivec2(1, 0), 0), k.x), mix(texelFetch(uBent, i + ivec2(0, 1), 0), texelFetch(uBent, i + ivec2(1, 1), 0), k.x), k.y); }
    void main() {
      vec3 q = position * 1.25; float df = (${f(FAR)} - q.z) / ${f(FAR)}, db = (${f(FAR)} + q.z) / ${f(FAR)};
      vec2 pf = q.xy / df, pb = vec2(-q.x, q.y) / db; vFront = pf + bent(pf).xy; vBack = pb + bent(pb).zw; vRest = q; vHood = info.z;
      vec2 o = pf - vec2(0., .77); float e = o.y > 0. ? 1.8 : 1.45; vHid = pow(pow(abs(o.x) / .276, e) + pow(abs(o.y) / (o.y > 0. ? .118 : .184), e), 1. / e); vLining = vec4(vec2(0., .81) + bent(vec2(0., .81)).xy, vec2(0., .72) + bent(vec2(0., .72)).xy); // over 1: behind the edge of a hood's opening, seen from the front
      vec3 at = vec3(mix(vFront * df, vec2(-vBack.x, vBack.y) * db, uTurn), q.z), n = normal;
      float loose = (smoothstep(.55, -1., q.y) + .8 * smoothstep(.6, .95, abs(q.x))) * uSway, a1 = q.x * 3.1 + q.y * 2.3 + uTime * 1.35, a2 = q.x * -5.2 + q.y * 3.4 + uTime * 1.9;
      at.z += loose * (.016 * sin(a1) + .009 * sin(a2)); at.x += loose * .012 * sin(uTime * 1.1 + q.y * 2.); vWas = n;
      vNow = normalMatrix * normalize(n - vec3(.05 * cos(a1) - .045 * cos(a2), .035 * cos(a1) + .03 * cos(a2), 0.) * loose * .7 * sign(n.z + .0001));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.); }`,
  fragment: `uniform sampler2D uFront, uBack; uniform vec4 uFrontAt, uBackAt; uniform vec3 uLining, uLiningBack; varying vec2 vFront, vBack; varying vec4 vLining; varying vec3 vNow, vWas, vRest; varying float vHood, vHid;
    float light(vec3 n) { return .67 + .3 * max(0., dot(n, vec3(-.543, .577, .611))) + .12 * max(0., dot(n, vec3(.948, .142, .284))) + .05 * n.y; }
    float edge(vec3 n) { return pow(1. - min(abs(n.z), 1.), 2.6); }
    void main() {
      float turned = gl_FrontFacing ? 1. : -1., inside = gl_FrontFacing ? 0. : 1.; vec3 now = normalize(vNow) * turned, was = normalize(vWas) * turned, behind = vec3(-was.x, was.y, -was.z);
      float neck = inside * max(vHood, step(vRest.z, 0.) * step(.5, vRest.y)); // through the neck or the opening of the hood you see the inside, and that is in the front picture
      float front = max(neck, smoothstep(-.1, .1, was.z + 1.5 * vRest.z * smoothstep(.6, .45, vRest.y))); // which picture shows this piece of cloth: at the sides they meet along the seam, at the collar and shoulders the one it faces
      float spread = abs(now.z) / max(mix(abs(behind.z), abs(was.z), front), .02), thin = clamp(log2(spread), 0., 5.) * 1.2; // cloth a picture only caught edge-on is spread out here, so it is softened instead of streaked
      float drift = .035 * (1. - 1. / max(spread, 1.)) * smoothstep(.6, .15, mix(abs(behind.z), abs(was.z), front)) * (1. - inside) * (1. - vHood * front * smoothstep(1.7, 1.2, vHid)); // and it is taken from a little further in, past the light that lines the edge in many pictures, but not across the edge of a hood
      vec2 out2 = normalize(was.xy + vec2(1e-5)), pa = vFront - out2 * drift, pb = vBack - vec2(-out2.x, out2.y) * drift;
      vec3 a = texture2D(uFront, (pa - uFrontAt.xy) / uFrontAt.zw, thin).rgb, b = texture2D(uBack, (pb - uBackAt.xy) / uBackAt.zw, thin).rgb, c = mix(b, a, front);
      // the lining of a hood that the front picture does not show takes its colour from the part that it does show
      float hid = vHood * smoothstep(0., .3, dot(was, normalize(vec3(0., .66, -.05) - vRest))) * max(smoothstep(0., -.25, was.z), inside * smoothstep(1., 1.06, vHid)), soft = log2(float(textureSize(uFront, 0).x) * .016);
      vec3 lining = .5 * (textureLod(uFront, (vLining.xy - uFrontAt.xy) / uFrontAt.zw, soft).rgb + textureLod(uFront, (vLining.zw - uFrontAt.xy) / uFrontAt.zw, soft).rgb) * mix(1.12, .62, smoothstep(1., 1.9, vHid));
      float open = smoothstep(.03, .3, 1. - dot(now, normalize(mix(behind, was, front)))); c = mix(c, mix(uLiningBack, uLining, front) * .4, inside * (1. - neck) * open); // the inside of a cuff or the hem darkens as it opens towards the viewer
      c *= light(now) / mix(light(behind), light(was), front); c = mix(c, lining * light(now), hid); c += max(0., edge(now) - edge(was)) * (.11 + .2 * c) * vec3(1., .94, .97) * (1. - inside);
      gl_FragColor = vec4(c, 1.); }`,
};

export class Studio {
  readonly canvas: HTMLCanvasElement;
  private gl: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(21, 1, 1, 20); private shirt = new THREE.Group();
  private garments: Partial<Record<Kind, Garment>> = {}; private coming: Partial<Record<Kind, Promise<Garment>>> = {}; private woven: Partial<Record<Kind, Promise<void>>> = {}; private plain?: THREE.Material;
  private art = new Map<string, Art | Promise<Art>>(); private none = blank(); private wait = new Map<string, { tries: number; until: number }>(); private sent = 0; // sent: pictures handed to the graphics chip so far
  private u = { uFront: { value: this.none as THREE.Texture }, uBack: { value: this.none as THREE.Texture }, uFrontAt: { value: new THREE.Vector4() }, uBackAt: { value: new THREE.Vector4() }, uHas: { value: new THREE.Vector2() }, uCloth: { value: new THREE.Color("#101014") }, uClothBack: { value: new THREE.Color("#101014") }, uTime: { value: 0 }, uFine: { value: 1 }, uHoodie: { value: 0 } };
  private own = { uFront: this.u.uFront, uBack: this.u.uBack, uFrontAt: this.u.uFrontAt, uBackAt: this.u.uBackAt, uTime: this.u.uTime, uBent: { value: null as THREE.Texture | null }, uTurn: { value: 0 }, uSway: { value: 1 }, uLining: { value: new THREE.Color() }, uLiningBack: { value: new THREE.Color() } };

  private paper = new THREE.ShaderMaterial({ uniforms: this.own, side: THREE.DoubleSide, vertexShader: PHOTO.vertex, fragmentShader: PHOTO.fragment });

  constructor() {
    this.canvas = document.createElement("canvas");
    this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
    this.gl.toneMapping = THREE.ACESFilmicToneMapping; this.gl.toneMappingExposure = 1; this.gl.setPixelRatio(1); this.scene.add(this.shirt);
  }
  /** Fetches the model of a T-shirt or a hoodie when the first one is to be drawn. */
  private garment(kind: Kind): Promise<Garment> {
    return (this.coming[kind] ??= (async () => {
      const r = await fetch(file(`/vote/${kind === "hoodie" ? "hoodie" : "shirt"}.bin`)); if (!r.ok) throw new Error("model");
      const model = await new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), [points, corners] = new Uint32Array(model, 0, 2) as unknown as [number, number], g = new THREE.BufferGeometry(); let at = 8;
      g.setAttribute("position", new THREE.BufferAttribute(new Int16Array(model, at, points * 4), 4, true)); at += points * 8;
      g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(model, at, points * 4), 4, true)); at += points * 4;
      g.setAttribute("info", new THREE.BufferAttribute(new Uint8Array(model, at, points * 4), 4, true)); at += points * 4;
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(model, at, corners), 1));
      const photo = new THREE.Mesh(g, this.paper); photo.frustumCulled = photo.visible = false; this.shirt.add(photo); await this.gl.compileAsync(this.scene, this.cam);
      return (this.garments[kind] = { photo });
    })().catch((e) => { delete this.coming[kind]; throw e; })); // the next one asks again
  }
  async warm(kind: Kind) { await this.garment(kind); }
  /** Plain cloth under studio lights, for designs that are only a print. It takes a moment to make, so it waits until one is needed. */
  private async weave(kind: Kind) {
    const { photo } = await this.garment(kind), mesh = new THREE.Mesh(photo.geometry, (this.plain ??= this.spin())); mesh.frustumCulled = mesh.visible = false; mesh.position.y = 0.07;
    this.shirt.add(mesh); await this.gl.compileAsync(this.scene, this.cam); this.garments[kind]!.cloth = mesh; // where the browser can, this happens off the page's own thread
  }
  /** The cloth itself, and the lights it needs. The same for both. */
  private spin() {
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
        varying vec3 vRest; varying vec2 vInfo; uniform sampler2D uFront, uBack; uniform vec4 uFrontAt, uBackAt; uniform vec2 uHas; uniform vec3 uCloth, uClothBack; uniform float uFine, uHoodie; float kShade; float kInside;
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
        rib = max(rib, uHoodie * step(vRest.y, -.885) * step(abs(vRest.x), .52)); // a hoodie's band is ribbed
        float ribs = rib * (.5 + .5 * sin(ang * 150.)) * uFine;
        float t = (abs(vRest.x) - .385) * .7 + (vRest.y - .555) * -.714, sleeve = step(-.26, (abs(vRest.x) - .385) * .714 + (vRest.y - .555) * .7) * step(.1, t);
        float stitch = 0.; // two rows of stitching above the hem and the cuffs
        stitch += (1. - sleeve) * (smoothstep(.006, .002, abs(vRest.y + .925)) + smoothstep(.006, .002, abs(vRest.y + .945)));
        stitch += sleeve * (smoothstep(.006, .002, abs(t - .5)) + smoothstep(.006, .002, abs(t - .515)));
        float seam = smoothstep(.007, .002, abs(abs(vRest.x) - .445 - .9 * (vRest.y - .46) * (vRest.y - .46))) * smoothstep(.12, .2, vRest.y); // where the sleeve joins
        float wear = max(max(stitch, seam) * (1. - uHoodie), ribs);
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
    // Soft boxes around the shirt, as in a photo studio, so folds read even on black cloth
    const room = new THREE.Scene(), box = (c: number, i: number, p: [number, number, number], s: [number, number]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); room.add(m); };
    room.background = new THREE.Color(0x2a2430); box(0xfff3e2, 9, [-5, 4, 4], [4, 5]); box(0xffe0f0, 5, [6, 1.5, 2.5], [2, 6]); box(0xffffff, 7, [0, 7, -1], [6, 3]); box(0xd9d4ff, 7, [-5, 1, -5], [2, 6]); box(0xffd9b8, 6, [5, 2, -5], [2, 6]);
    const pm = new THREE.PMREMGenerator(this.gl); this.scene.environment = pm.fromScene(room, 0.03, 0.1, 100, { size: 64 }).texture; /* cotton is matt, so a small one looks the same and is quick to make */ this.scene.environmentIntensity = 0.68; pm.dispose();
    const key = new THREE.DirectionalLight(0xfff1df, 3); key.position.set(-3.2, 3.4, 3.6); const side = new THREE.DirectionalLight(0xffd3e6, 1.1); side.position.set(4, 0.6, 1.2); this.scene.add(key, side);
    return mat;
  }
  /** Asks to be told, without holding up the page, when the graphics chip has finished all it was given. A picture that arrives meanwhile is waited for too. */
  mark(): () => boolean {
    const g = this.gl.getContext() as WebGL2RenderingContext; let s: WebGLSync | null = null, upTo = -1;
    return () => { if (g.isContextLost()) return true; if (upTo !== this.sent) { upTo = this.sent; s = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); return !s; } return !s || g.getSyncParameter(s, g.SYNC_STATUS) === g.SIGNALED; };
  }
  /** Milliseconds this device needs for one shirt. In some browsers the wait for the graphics chip alone takes a whole frame, so several shirts are timed together and that wait is taken off. */
  cost(to: CanvasRenderingContext2D, look: Look, w: number, pose: Pose): number {
    const g = this.gl.getContext(), dot = new Uint8Array(4), time = (n: number) => { const t = performance.now(); for (let i = 0; i < n; i++) this.draw(to, look, w, pose); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, dot); return performance.now() - t; };
    const first = time(1); if (first > 60) return first; // far too slow to try again
    const one = Math.min(first, time(1)), more = one > 9 ? 2 : 4; return one < 1 ? one : Math.min(one, Math.max(0.3, (time(1 + more) - one) / more));
  }
  get lost() { return this.gl.getContext().isContextLost(); }

  /** Makes the drawing canvas as large as the largest shirt in use and no larger, since all of it is copied each time. */
  room(px: number) { if (px > 1 && this.canvas.width !== px) this.gl.setSize(px, px, false); }
  /** Whether the sharp picture has arrived. */
  sharp(look: Look, w: number) { const a = this.art.get(named(look, w)); return !!a && !(a instanceof Promise); }
  private async texture(url: string, w: number, exact: boolean) {
    const get = async (u: string) => { const r = await fetch(u, { headers: { Accept: ACCEPT } }); if (!r.ok) throw new Error(String(r.status)); return createImageBitmap(await r.blob(), { imageOrientation: "flipY", premultiplyAlpha: "none" }); };
    const img = await get(pictureUrl(url, w));
    const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = exact ? THREE.NoColorSpace : THREE.SRGBColorSpace; /* exact: the numbers in the file reach the screen as they are */ t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(8, this.gl.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
    this.gl.initTexture(t); this.sent++; // handed to the graphics chip now, one at a time, and not in the middle of a turn
    return { t, c: exact ? null : edgeColour(img) };
  }
  /** Fetches a shirt's pictures at the given width. The first call for each shirt takes a moment; after that it is instant. */
  load(look: Look, w: number): Promise<Art> {
    const key = named(look, w), had = this.art.get(key);
    if (had) return Promise.resolve(had);
    const s = look.shape, p = Promise.all([this.texture(look.front, w, !!s), look.back ? this.texture(look.back, w, !!s) : null, s ? this.garment(look.kind) : (this.woven[look.kind] ??= this.weave(look.kind).catch((e) => { delete this.woven[look.kind]; throw e; }))]).then(([f, b]) => {
      const cloth = s ? raw(s.f.c) : (f.c ?? b?.c ?? new THREE.Color("#15151a")), a: Art = { front: f.t, back: b?.t ?? null, cloth, backCloth: s ? raw(s.b.c) : (b?.c ?? cloth), bent: null, last: performance.now() };
      if (s) { a.bent = new THREE.DataTexture(bend(s, look.kind), GRID, GRID, THREE.RGBAFormat, THREE.FloatType); a.bent.needsUpdate = true; }
      this.art.set(key, a); this.trim(); return a; });
    // a picture that did not come is asked for again after 2 seconds, then 4, 8 and so on up to a minute: the drawing asks 60 times a second
    p.then(() => this.wait.delete(key), () => { this.art.delete(key); const tries = (this.wait.get(key)?.tries ?? 0) + 1; this.wait.set(key, { tries, until: performance.now() + Math.min(60_000, 1000 * 2 ** tries) * (0.75 + Math.random() / 2) }); });
    this.art.set(key, p); return p;
  }
  private trim() { const ready = [...this.art].filter((e): e is [string, Art] => !(e[1] instanceof Promise)).sort((a, b) => a[1].last - b[1].last); for (const [k, a] of ready.slice(0, Math.max(0, ready.length - 26))) { a.front?.dispose(); a.back?.dispose(); a.bent?.dispose(); this.art.delete(k); } }
  /** Draws one shirt and copies it to the canvas, which is given its new size (px) only now, since that empties it. False while its pictures are still coming. */
  draw(to: CanvasRenderingContext2D, look: Look, w: number, pose: Pose, px = to.canvas.width): boolean {
    let a = this.art.get(named(look, w));
    if (!a && performance.now() >= (this.wait.get(named(look, w))?.until ?? 0)) void this.load(look, w).catch(() => {});
    if (!a || a instanceof Promise) a = this.art.get(named(look, RACK)); // the smaller picture stands in until the sharp one arrives
    if (!a || a instanceof Promise) return false;
    a.last = performance.now(); const width = px, height = px, u = this.u;
    if (this.canvas.width < width || this.canvas.height < height) this.gl.setSize(Math.max(width, this.canvas.width), Math.max(height, this.canvas.height), false);
    const h = this.canvas.height; this.gl.setViewport(0, h - height - (h - height), width, height); this.gl.setScissor(0, 0, width, height); this.gl.setScissorTest(true);
    u.uFront.value = a.front ?? this.none; u.uBack.value = a.back ?? this.none; u.uHas.value.set(a.front ? 1 : 0, a.back ? 1 : 0); u.uCloth.value.copy(a.cloth); u.uClothBack.value.copy(a.backCloth);
    const s = look.shape, wears = this.garments[look.kind], mesh = s ? wears?.photo : wears?.cloth; if (!mesh) return false; for (const m of this.shirt.children) m.visible = m === mesh; u.uTime.value = pose.time; u.uHoodie.value = look.kind === "hoodie" ? 1 : 0;
    if (s) {
      const o = this.own, half = 0.5 - 0.5 * Math.cos(pose.yaw); o.uBent.value = a.bent; o.uTurn.value = half * half * (3 - 2 * half); o.uSway.value = pose.sway ?? 1; o.uLining.value.copy(a.cloth); o.uLiningBack.value.copy(a.backCloth);
      u.uFrontAt.value.fromArray(s.f.at).divideScalar(1000); u.uBackAt.value.fromArray(s.b.at).divideScalar(1000);
    } else { u.uFrontAt.value.fromArray(PLACE[look.kind][look.frontFit]); u.uBackAt.value.fromArray(PLACE[look.kind][look.backFit]); u.uFine.value = height > 420 ? 1 : 0.5; }
    this.shirt.rotation.set(pose.pitch ?? 0, pose.yaw, pose.roll ?? 0); this.shirt.position.y = pose.lift ?? 0;
    const zoom = pose.zoom ?? 1; this.cam.aspect = width / height; this.cam.zoom = s ? zoom : 1; // a photograph keeps its perspective, so the lens moves and not the camera
    this.cam.position.set(0, s ? 0 : 0.12, s ? FAR : (this.cam.aspect < 1 ? 6.5 / Math.max(this.cam.aspect, 0.6) : 6.5) / zoom); this.cam.lookAt(0, 0, 0); this.cam.updateProjectionMatrix();
    this.gl.render(this.scene, this.cam);
    if (to.canvas.width !== px) to.canvas.width = to.canvas.height = px; else to.clearRect(0, 0, width, height);
    to.drawImage(this.canvas, 0, h - height, width, height, 0, 0, width, height);
    return true;
  }
  dispose() { for (const a of this.art.values()) if (!(a instanceof Promise)) { a.front?.dispose(); a.back?.dispose(); a.bent?.dispose(); } this.gl.dispose(); }
}
