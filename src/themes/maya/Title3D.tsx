"use client";
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BOX, KINDS, TRACK, W, WORD, YEAR, type Glyph, type Kind, type P, type Put } from "./letters";

const DEPTH = 7, GOLD = "#f0bd55";
const mat4 = (x: number, y: number, z: number, s: [number, number, number] = [1, 1, 1], rz = 0, rx = 0, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...s));
/** A unit cylinder stretched between two points. */
const rod = (a: THREE.Vector3, b: THREE.Vector3) => { const d = b.clone().sub(a); return new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, d.length(), 1)); };
const lathe = (p: [number, number][]) => p.map(([x, y]) => new THREE.Vector2(x, y));

// Balls are painted once onto a small canvas, direction by direction, so seams have no distortion at the poles.
const PHI = (1 + Math.sqrt(5)) / 2;
const PENT = [[0, 1, PHI], [0, -1, PHI], [0, 1, -PHI], [0, -1, -PHI], [1, PHI, 0], [-1, PHI, 0], [1, -PHI, 0], [-1, -PHI, 0], [PHI, 0, 1], [-PHI, 0, 1], [PHI, 0, -1], [-PHI, 0, -1]].map((v) => new THREE.Vector3(...(v as [number, number, number])).normalize());
const Q = 1 / PHI;
const HEX = [...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => [a, b, c]))), ...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [[0, a * PHI, b * Q], [a * Q, 0, b * PHI], [a * PHI, b * Q, 0]]))].map((v) => new THREE.Vector3(...(v as [number, number, number])).normalize());
function paint(kind: "foot" | "basket") {
  const w = 512, h = 256, c = document.createElement("canvas"), g = c.getContext("2d")!, img = g.createImageData(w, h), d = new THREE.Vector3(); c.width = w; c.height = h;
  const edge = (v: number, t: number) => THREE.MathUtils.clamp((v - t) / 0.012, 0, 1);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i / w) * Math.PI * 2, v = (j / h) * Math.PI; d.set(-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v));
    let rgb: [number, number, number];
    if (kind === "foot") {
      let a = -1, b = -1, pent = false;
      for (const p of PENT) { const k = d.dot(p) / 0.9393; if (k > a) { b = a; a = k; pent = true; } else if (k > b) b = k; }
      for (const p of HEX) { const k = d.dot(p) / 0.9149; if (k > a) { b = a; a = k; pent = false; } else if (k > b) b = k; }
      const e = edge(a - b, 0.008); rgb = pent ? [18, 20, 58] : [60 + 192 * e, 62 + 190 * e, 96 + 159 * e];
    } else { const e = edge(Math.min(Math.abs(d.y), Math.abs(d.x), Math.abs(Math.abs(d.x) - 0.42 - 0.42 * d.y * d.y)), 0.018); rgb = [40 + 196 * e, 18 + 88 * e, 8 + 16 * e]; }
    img.data.set([...rgb, 255], (j * w + i) * 4);
  }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

interface Flight { f: number; go: boolean; px: number }
/** One letter: it takes over from the drawn letter with a hop, so the name never disappears, idles in its own way, answers a hover or tap, and flies past the visitor on scroll. */
function Letter({ x, width, order, fly, children }: { x: number; width: number; order: number; fly: React.RefObject<Flight>; children: ReactNode }) {
  const outer = useRef<THREE.Group>(null), hit = useRef(0), born = useRef(0), cx = width / 2;
  useFrame(({ clock }, dt) => {
    const o = outer.current; if (!o) return;
    if (fly.current.go) born.current += Math.min(dt, 0.15); hit.current = THREE.MathUtils.damp(hit.current, 0, 1.6, dt);
    const k = THREE.MathUtils.clamp((born.current - order * 0.07) / 0.7, 0, 1), hop = Math.sin(k * Math.PI), wob = Math.sin(k * Math.PI * 2.2) * (1 - k) * 0.2;
    const f = fly.current.f, side = order - 4, t = clock.elapsedTime;
    o.position.set(x + cx + side * f * 0.55, 0.55 + hop * 0.3 + Math.sin(t * 0.9 + order) * 0.018 + f * (0.5 + (order % 3) * 0.35), f * (1.6 + (order % 4) * 0.5));
    o.rotation.set(f * (order % 2 ? 1.1 : -0.8), Math.sin(t * 0.55 + order * 0.5) * 0.1 + fly.current.px * 0.24 + f * side * 0.3 + hit.current ** 2 * Math.PI * 2, wob - f * side * 0.14); o.scale.setScalar((1 + hop * 0.08) * (1 + hit.current * 0.1));
  });
  return <group ref={outer} onPointerOver={() => { hit.current = Math.max(hit.current, 0.45); }} onClick={() => { hit.current = 1; }}><group position={[-cx, -0.55, 0]}>{children}</group></group>;
}
/** A stroke as a solid with round ends and round corners. */
function solid(lines: P[][], width: number, depth: number, z: number, high: boolean) {
  const opts = { depth, bevelSize: 0.022, bevelThickness: 0.03, bevelSegments: high ? 2 : 1, curveSegments: high ? 14 : 8 }, r = width / 2 - 0.022, out: THREE.BufferGeometry[] = [];
  const add = (sh: THREE.Shape) => out.push(new THREE.ExtrudeGeometry(sh, opts).translate(0, 0, z));
  for (const p of lines) {
    const n = p.length, closed = n > 3 && Math.hypot(p[0]![0] - p[n - 1]![0], p[0]![1] - p[n - 1]![1]) < 1e-6;
    if (closed) { const cx = 0.6, cy = 0.6, R = p[0]![0] - cx, sh = new THREE.Shape(), hole = new THREE.Path(); sh.absarc(cx, cy, R + r, 0, Math.PI * 2, false); hole.absarc(cx, cy, R - r, 0, Math.PI * 2, true); sh.holes.push(hole); add(sh); continue; }
    const dot = ([x, y]: P) => { const sh = new THREE.Shape(); sh.absarc(x, y, r, 0, Math.PI * 2, false); add(sh); };
    if (n <= 3) for (let i = 1; i < n; i++) { const [ax, ay] = p[i - 1]!, [bx, by] = p[i]!, a = Math.atan2(by - ay, bx - ax), sh = new THREE.Shape(); sh.absarc(bx, by, r, a - Math.PI / 2, a + Math.PI / 2, false); sh.absarc(ax, ay, r, a + Math.PI / 2, a + Math.PI * 1.5, false); add(sh); }
    else { const side = offset(p, r), other = offset(p, -r).reverse(); add(new THREE.Shape([...side, ...other])); dot(p[0]!); dot(p[n - 1]!); }
  }
  const all = mergeGeometries(out)!; out.forEach((g) => g.dispose()); return all;
}
const offset = (p: readonly P[], d: number) => p.map(([x, y], i) => { const a = p[Math.max(i - 1, 0)]!, b = p[Math.min(i + 1, p.length - 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return new THREE.Vector2(x - ((b[1] - a[1]) / l) * d, y + ((b[0] - a[0]) / l) * d); });
interface Part { geo: THREE.BufferGeometry; mat: THREE.Material; at: THREE.Matrix4[]; tints?: string[]; flame?: boolean }
const ONE = [new THREE.Matrix4()];
/** Every object once, as a few shapes and materials shared by all its copies. */
function makeKit(high: boolean) {
  const q = high ? 18 : 12, std = (color: string, roughness = 0.45, metalness = 0, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more }), glow = (color: string) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const gold = std(GOLD, 0.24, 0.85, { emissive: "#5a3300", emissiveIntensity: 0.35 }), pink = std("#ff5fd2", 0.4), ball = new THREE.SphereGeometry(1, q, Math.round(q * 0.75)), bead = new THREE.SphereGeometry(1, 8, 6), tube = new THREE.CylinderGeometry(1, 1, 1, q), hoop = new THREE.TorusGeometry(1, 0.14, 6, q);
  const blade = new THREE.Shape(); blade.moveTo(-0.03, 0.17); blade.lineTo(-0.11, 0.08); blade.lineTo(-0.11, -0.44); blade.quadraticCurveTo(-0.11, -0.48, -0.06, -0.48); blade.lineTo(0.06, -0.48); blade.quadraticCurveTo(0.11, -0.48, 0.11, -0.44); blade.lineTo(0.11, 0.08); blade.lineTo(0.03, 0.17);
  const heart = new THREE.Shape(); heart.moveTo(0, 0.054); heart.bezierCurveTo(0.08, 0.08, 0.08, -0.026, 0, -0.06); heart.bezierCurveTo(-0.08, -0.026, -0.08, 0.08, 0, 0.054);
  const bowl = new THREE.LatheGeometry(lathe([[0, -0.18], [0.07, -0.18], [0.13, -0.12], [0.175, -0.02], [0.165, -0.015], [0.12, -0.08], [0, -0.1]]), q), barrel = new THREE.LatheGeometry(lathe([[0.125, -0.18], [0.155, -0.07], [0.155, 0.07], [0.125, 0.18]]), q);
  const flat = (r: number, d: number, z: number) => mat4(0, 0, z, [r, d, r], 0, Math.PI / 2), upright = (r: number, len: number, y = 0) => mat4(0, y, 0, [r, len, r]), collar = (r: number, y: number) => mat4(0, y, 0, [r, r, r], 0, Math.PI / 2);
  const ropes = Array.from({ length: 10 }, (_, i) => { const at = (x: number, r: number, a: number) => new THREE.Vector3(x, Math.cos(a) * r, Math.sin(a) * r), a = (i / 10) * Math.PI * 2, d = (i % 2 ? 1 : -1) * 0.3; return [rod(at(-0.17, 0.135, a - d), at(0, 0.165, a)), rod(at(0, 0.165, a), at(0.17, 0.135, a + d))]; }).flat();
  const petals: THREE.Matrix4[] = [], tints: string[] = [], up = new THREE.Vector3(0, 1, 0), per = high ? 42 : 24;
  for (let i = 0; i < per; i++) { const z = 1 - ((i + 0.5) / per) * 1.1, r = Math.sqrt(1 - z * z), a = i * 2.39996, n = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z); petals.push(new THREE.Matrix4().compose(n.clone().multiplyScalar(0.108), new THREE.Quaternion().setFromUnitVectors(up, n), new THREE.Vector3(high ? 0.038 : 0.05, 0.07, high ? 0.038 : 0.05))); tints.push(z > 0.8 ? "#ffe06b" : z > 0.45 ? "#ffb703" : i % 2 ? "#ff7a12" : "#f05a00"); }
  const barbs = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2; return mat4(Math.cos(a) * 0.15, Math.sin(a) * 0.15, (i % 2) * 0.012, [0.014, 0.045, 0.01], a - Math.PI / 2); });
  const kit: Record<Kind, Part[]> = {
    bat: [{ geo: new THREE.ExtrudeGeometry(blade, { depth: 0.05, bevelSize: 0.018, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -0.025), mat: std("#efcf95", 0.55), at: ONE }, { geo: new THREE.BoxGeometry(0.262, 0.12, 0.112), mat: pink, at: [mat4(0, -0.14, 0)] }, { geo: tube, mat: pink, at: [upright(0.042, 0.34, 0.33)] }, { geo: hoop, mat: std("#3a1233"), at: [0.2, 0.27, 0.34, 0.41].map((y) => collar(0.043, y)) }],
    ball: [{ geo: ball, mat: std("#d01c22", 0.28), at: [mat4(0, 0, 0, [0.16, 0.16, 0.16])] }, { geo: new THREE.TorusGeometry(0.16, 0.007, 4, q * 2), mat: std("#fff"), at: [mat4(-0.02, 0, 0, [1, 1, 1], 0, 0, 1), mat4(0.02, 0, 0, [1, 1, 1], 0, 0, 1)] }],
    lamp: [{ geo: bowl, mat: gold, at: [mat4(0, 0, 0, [1, 1, 0.8])] }, { geo: ball, mat: glow("#ff9a1f"), at: [mat4(0, 0.08, 0.03, [0.062, 0.125, 0.06])], flame: true }, { geo: bead, mat: glow("#fff6c9"), at: [mat4(0, 0.045, 0.075, [0.033, 0.072, 0.03])], flame: true }],
    drum: [{ geo: barrel, mat: std("#d3172f", 0.28, 0, { side: THREE.DoubleSide }), at: [mat4(0, 0, 0, [1, 1, 1], Math.PI / 2)] }, { geo: new THREE.CylinderGeometry(0.007, 0.007, 1, 5), mat: std("#ffe9b8"), at: ropes }, { geo: tube, mat: std("#fff1d6"), at: [-0.182, 0.182].map((x) => mat4(x, 0, 0, [0.135, 0.035, 0.135], Math.PI / 2)) }, { geo: hoop, mat: gold, at: [-0.17, 0.17].map((x) => mat4(x, 0, 0, [0.132, 0.132, 0.132], 0, 0, Math.PI / 2)) }],
    foot: [{ geo: new THREE.SphereGeometry(0.175, q * 1.5, q), mat: std("#fff", 0.35), at: ONE }],
    basket: [{ geo: new THREE.SphereGeometry(0.175, q * 1.5, q), mat: std("#fff", 0.62), at: ONE }],
    flute: [{ geo: tube, mat: std("#d69a4c", 0.42), at: [upright(0.07, 1.46)] }, { geo: hoop, mat: gold, at: [0.64, 0.55, -0.62].map((y) => collar(0.072, y)) }, { geo: bead, mat: std("#1e0d02"), at: [0.36, 0.22, 0.08, -0.06, -0.2, -0.34].map((y) => mat4(0, y, 0.066, [0.025, 0.036, 0.014])) }],
    plume: [{ geo: new THREE.OctahedronGeometry(1), mat: std("#fff", 0.45), at: barbs, tints: ["#1fae6b", "#9be86c", "#13936a"] }, ...([[0.142, "#18925c", 0], [0.116, "#e0a23f", 0.02], [0.084, "#00d6ca", 0.04]] as const).map(([r, c, z]) => ({ geo: tube, mat: std(c, 0.28, 0.35), at: [flat(r, 0.04, z)] })), { geo: new THREE.ExtrudeGeometry(heart, { depth: 0.012, bevelSize: 0.005, bevelThickness: 0.008, bevelSegments: 1 }), mat: std("#2228d8", 0.25, 0.3), at: [mat4(0, 0, 0.062)] }],
    mic: [{ geo: new THREE.CylinderGeometry(0.1, 0.06, 0.74, q), mat: std("#4a50c8", 0.3, 0.5), at: [mat4(0, -0.15, 0)] }, { geo: tube, mat: gold, at: [upright(0.12, 0.09, 0.22)] }, { geo: new THREE.BoxGeometry(0.05, 0.12, 0.03), mat: glow("#00E5D4"), at: [mat4(0, 0, 0.09)] }, { geo: ball, mat: std("#d5d9ee", 0.35, 0.8), at: [mat4(0, 0.38, 0, [0.17, 0.17, 0.17])] }, { geo: new THREE.SphereGeometry(0.175, 12, 9), mat: std("#6b70a8", 0.5, 0, { wireframe: true }), at: [mat4(0, 0.38, 0)] }],
    disco: [{ geo: new THREE.SphereGeometry(0.175, 14, 10), mat: std("#efeaff", 0.2, 0.35, { flatShading: true, emissive: "#8f7bff", emissiveIntensity: 0.35 }), at: ONE }],
    stick: [{ geo: new THREE.CylinderGeometry(0.066, 0.066, 0.112, q), mat: std("#fff", 0.3), at: Array.from({ length: 9 }, (_, i) => upright(1, 1, -0.448 + i * 0.112)), tints: ["#ff5fd2", "#FFD23F", "#00E5D4", "#FF5A36"] }, { geo: bead, mat: gold, at: [-0.51, 0.51].map((y) => mat4(0, y, 0, [0.075, 0.075, 0.075])) }],
    flower: [{ geo: new THREE.SphereGeometry(1, 6, 4), mat: std("#fff", 0.75), at: petals, tints }],
  };
  const foot = paint("foot"), basket = paint("basket"); (kit.foot[0]!.mat as THREE.MeshStandardMaterial).map = foot; (kit.basket[0]!.mat as THREE.MeshStandardMaterial).map = basket;
  return { kit, gold, dispose: () => { foot.dispose(); basket.dispose(); gold.dispose(); for (const k of KINDS) for (const p of kit[k]) { p.geo.dispose(); p.mat.dispose(); } } };
}
type Kit = ReturnType<typeof makeKit>;
const SPIN: Partial<Record<Kind, number>> = { ball: 1.1, foot: 0.6, basket: 0.7, disco: 0.9 }, tmp = new THREE.Matrix4(), turn = new THREE.Matrix4();
/** All copies of one kind of object in a letter, drawn together. Balls roll and flames flicker. */
function Things({ parts, puts, spin = 0 }: { parts: Part[]; puts: Put[]; spin?: number }) {
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]), base = useMemo(() => puts.map((p) => mat4(p.x, p.y, 0.15, [p.s ?? 1, p.s ?? 1, p.s ?? 1], p.r ?? 0)), [puts]);
  const place = (o: THREE.InstancedMesh, p: Part, t: number) => { base.forEach((b, i) => p.at.forEach((l, j) => { tmp.copy(b); if (spin) tmp.multiply(turn.makeRotationY(t * spin + i * 0.9)); if (p.flame) tmp.multiply(turn.makeScale(1, 1 + Math.sin(t * 9 + i * 2) * 0.12 + Math.sin(t * 23 + i) * 0.06, 1)); o.setMatrixAt(i * p.at.length + j, tmp.multiply(l)); })); o.instanceMatrix.needsUpdate = true; };
  useLayoutEffect(() => { parts.forEach((p, k) => { const o = refs.current[k]; if (!o) return; place(o, p, 0); if (p.tints) { base.forEach((_, i) => p.at.forEach((__, j) => o.setColorAt(i * p.at.length + j, new THREE.Color(p.tints![j % p.tints!.length])))); o.instanceColor!.needsUpdate = true; } o.computeBoundingSphere(); }); });
  useFrame(({ clock }) => parts.forEach((p, k) => { const o = refs.current[k]; if (o && (spin || p.flame)) place(o, p, clock.elapsedTime); }));
  return parts.map((p, k) => <instancedMesh key={k} ref={(o) => { refs.current[k] = o; }} args={[p.geo, p.mat, puts.length * p.at.length]} dispose={null} />);
}
/** A normal letter: gold edge behind, coloured face in front, objects standing on the face. */
function Built({ g, kit, high, order, fly, children }: { g: Glyph; kit: Kit; high: boolean; order: number; fly: React.RefObject<Flight>; children?: ReactNode }) {
  const edge = useMemo(() => solid(g.lines, W + 0.06, 0.13, -0.1, high), [g, high]), face = useMemo(() => solid(g.lines, W - 0.03, 0.12, -0.05, high), [g, high]);
  const sets = useMemo(() => KINDS.map((k) => ({ k, puts: g.put.filter((p) => p.k === k) })).filter((x) => x.puts.length), [g]);
  useEffect(() => () => { edge.dispose(); face.dispose(); }, [edge, face]);
  return <Letter x={g.x} width={g.w} order={order} fly={fly}><mesh geometry={edge} material={kit.gold} dispose={null} /><mesh geometry={face}><meshStandardMaterial color={g.fill} roughness={0.5} /></mesh>{sets.map((x) => <Things key={x.k} parts={kit.kit[x.k]} puts={x.puts} spin={SPIN[x.k]} />)}{children}</Letter>;
}
/** Painted lanes for the 2, with a light that runs them. */
function Lanes() {
  const runner = useRef<THREE.Mesh>(null);
  const { path, lines } = useMemo(() => {
    const tube = (p: THREE.Vector2[]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(v.x, v.y, 0.103))), 48, 0.011, 4), home: P[] = [[0.24, W / 2], [0.6, W / 2], [1.04, W / 2]];
    return { path: new THREE.CatmullRomCurve3([...TRACK.filter((_, i) => i % 3 === 0), ...home.slice(1)].map(([x, y]) => new THREE.Vector3(x, y, 0))), lines: [-0.14, -0.047, 0.047, 0.14].flatMap((d) => [tube(offset(TRACK, d).slice(0, d > 0 ? -2 : undefined)), tube(offset(home, d))]) };
  }, []);
  useEffect(() => () => lines.forEach((l) => l.dispose()), [lines]);
  useFrame(({ clock }) => { const p = path.getPointAt((clock.elapsedTime * 0.24) % 1); runner.current?.position.set(p.x, p.y, 0.15); });
  return <>{lines.map((l, i) => <mesh key={i} geometry={l}><meshBasicMaterial color="#fff3e2" /></mesh>)}{Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[0.98 + (i % 2) * 0.05, 0.075 + Math.floor(i / 2) * 0.05, 0.112]} scale={[0.05, 0.05, 0.006]}><boxGeometry /><meshBasicMaterial color={(i + Math.floor(i / 2)) % 2 ? "#16183f" : "#ffffff"} /></mesh>)}<mesh ref={runner}><sphereGeometry args={[0.065, 16, 12]} /><meshBasicMaterial color="#fff7b0" toneMapped={false} /></mesh></>;
}
/** Finds the drawn title on the page and stands the 3D letters exactly over it, so page layout alone decides where they go. */
export function Title3D({ high, motion }: { high: boolean; motion: number }) {
  const word = useRef<THREE.Group>(null), year = useRef<THREE.Group>(null), fly = useRef<Flight>({ f: 0, go: false, px: 0 }), svgs = useRef<(SVGSVGElement | null)[]>([null, null]), gl = useThree((s) => s.gl);
  const kit = useMemo(() => makeKit(high), [high]); useEffect(() => () => kit.dispose(), [kit]);
  useEffect(() => () => { delete document.documentElement.dataset.title3d; }, []);
  useFrame(({ camera, pointer }, dt) => {
    const root = document.documentElement, cam = camera as THREE.PerspectiveCamera, view = gl.domElement.getBoundingClientRect(), perPx = (2 * DEPTH * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))) / view.height, fl = fly.current;
    fl.f = Math.min(scrollY / innerHeight, 1.3) ** 1.6 * motion; fl.px = THREE.MathUtils.damp(fl.px, pointer.x * motion, 4, dt);
    let shown = false;
    [word, year].forEach((ref, i) => {
      const g = ref.current; if (!g) return;
      if (!svgs.current[i]?.isConnected) svgs.current[i] = document.querySelector<SVGSVGElement>(`[data-title="${i ? "year" : "word"}"]`);
      const r = svgs.current[i]?.getBoundingClientRect(), box = i ? BOX.year : BOX.word;
      if (!r || !r.width || r.bottom < -r.height * 1.5) { g.visible = false; return; }
      shown = true; g.visible = fl.go; const u = r.width / box.w;
      g.position.set((r.left - view.left - box.x * u - view.width / 2) * perPx, (view.height / 2 - (r.top - view.top + BOX.top * u)) * perPx, -DEPTH).applyQuaternion(cam.quaternion).add(cam.position);
      g.quaternion.copy(cam.quaternion); g.scale.setScalar(u * perPx);
    });
    if (!shown) return;
    if (!fl.go && (root.classList.contains("intro-seen") || !document.querySelector(".intro"))) fl.go = true;
    if (fl.go && root.dataset.title3d !== "on") root.dataset.title3d = "on";
  });
  return <><Environment frames={1} resolution={high ? 256 : 64} environmentIntensity={0.7}><color attach="background" args={["#0d0a2c"]} /><Lightformer intensity={5} color="#fff0cf" position={[0, 5, 4]} scale={[9, 2.5, 1]} /><Lightformer intensity={3} color="#8f6bff" position={[-6, 0, 3]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} /><Lightformer intensity={3} color="#19e6d6" position={[6, -1, 3]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} /><Lightformer form="ring" intensity={4} color="#ffffff" position={[0, 1, 8]} scale={2.4} /></Environment>
    <group ref={word} visible={false}>{WORD.map((g, i) => <Built key={g.name} g={g} kit={kit} high={high} order={i} fly={fly} />)}</group><group ref={year} visible={false}>{YEAR.map((g, i) => <Built key={g.name} g={g} kit={kit} high={high} order={i + 7} fly={fly}>{g.name === "track" && <Lanes />}</Built>)}</group></>;
}
