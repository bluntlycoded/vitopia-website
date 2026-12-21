"use client";
import { Environment, Lightformer } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { BOX, GARLAND, TRACK, X } from "./letters";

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
function Many({ at, colors, children, ...m }: { at: THREE.Matrix4[]; colors?: string[]; children: ReactNode; color?: string; roughness?: number; metalness?: number; emissive?: string; emissiveIntensity?: number; flatShading?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => { const o = ref.current!; at.forEach((x, i) => { o.setMatrixAt(i, x); if (colors) o.setColorAt(i, new THREE.Color(colors[i % colors.length])); }); o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; o.computeBoundingSphere(); }, [at, colors]);
  return <instancedMesh ref={ref} args={[undefined, undefined, at.length]}>{children}<meshStandardMaterial roughness={0.45} {...m} /></instancedMesh>;
}
const Gold = () => <meshStandardMaterial color={GOLD} metalness={0.85} roughness={0.24} emissive="#5a3300" emissiveIntensity={0.35} />;

interface Flight { f: number; go: boolean; px: number }
type Move = (g: THREE.Group, t: number, hit: number) => void;
/** One letter: it takes over from the drawn letter with a hop, so the name never disappears, idles in its own way, answers a hover or tap, and flies past the visitor on scroll. */
function Letter({ x, width, order, move, fly, children }: { x: number; width: number; order: number; move?: Move; fly: React.RefObject<Flight>; children: ReactNode }) {
  const outer = useRef<THREE.Group>(null), inner = useRef<THREE.Group>(null), hit = useRef(0), born = useRef(0), cx = width / 2;
  useFrame(({ clock }, dt) => {
    const o = outer.current, g = inner.current; if (!o || !g) return;
    if (fly.current.go) born.current += Math.min(dt, 0.15); hit.current = THREE.MathUtils.damp(hit.current, 0, 1.6, dt);
    const k = THREE.MathUtils.clamp((born.current - order * 0.07) / 0.7, 0, 1), hop = Math.sin(k * Math.PI), wob = Math.sin(k * Math.PI * 2.2) * (1 - k) * 0.35;
    const f = fly.current.f, side = order - 4, t = clock.elapsedTime;
    o.position.set(x + cx + side * f * 0.55, 0.55 + hop * 0.3 + Math.sin(t * 0.9 + order) * 0.018 + f * (0.5 + (order % 3) * 0.35), f * (1.6 + (order % 4) * 0.5));
    o.rotation.set(f * (order % 2 ? 1.1 : -0.8), Math.sin(t * 0.55 + order * 0.8) * 0.13 + fly.current.px * 0.32 + f * side * 0.3 + (k > 0 && k < 1 ? k * k * (3 - 2 * k) * Math.PI * 2 : 0) + hit.current ** 2 * Math.PI * 2, wob - f * side * 0.14); o.scale.setScalar((1 + hop * 0.08) * (1 + hit.current * 0.1));
    move?.(g, t, hit.current);
  });
  return <group ref={outer} onPointerOver={() => { hit.current = Math.max(hit.current, 0.45); }} onClick={() => { hit.current = 1; }}><group ref={inner} position={[-cx, -0.55, 0]}>{children}</group></group>;
}
function Bat({ x, turn, grip, z }: { x: number; turn: number; grip: string; z: number }) {
  const blade = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-0.05, 1.12); s.lineTo(-0.15, 0.98); s.lineTo(-0.15, 0.07); s.quadraticCurveTo(-0.15, 0, -0.08, 0); s.lineTo(0.08, 0); s.quadraticCurveTo(0.15, 0, 0.15, 0.07); s.lineTo(0.15, 0.98); s.lineTo(0.05, 1.12); return new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelSize: 0.022, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -0.035); }, []);
  const rings = useMemo(() => Array.from({ length: 9 }, (_, i) => mat4(0, 1.16 + i * 0.055, 0, [1, 1, 1], 0, Math.PI / 2)), []);
  return <group position={[x, 0.03, z]} rotation={[0, 0, turn]}><mesh geometry={blade}><meshStandardMaterial color="#e9c78c" roughness={0.55} /></mesh><mesh position={[0, 0.5, 0]}><boxGeometry args={[0.345, 0.17, 0.155]} /><meshStandardMaterial color={grip} roughness={0.35} /></mesh><mesh position={[0, 1.38, 0]}><cylinderGeometry args={[0.055, 0.055, 0.62, 16]} /><meshStandardMaterial color={grip} roughness={0.7} /></mesh><Many at={rings} color="#1a1233"><torusGeometry args={[0.055, 0.008, 6, 18]} /></Many></group>;
}
/** The nine letters. x positions and heights match the drawing in Title.tsx. */
function Word({ fly, high }: { fly: React.RefObject<Flight>; high: boolean }) {
  const seg = high ? 48 : 28, foot = useMemo(() => paint("foot"), []), basket = useMemo(() => paint("basket"), []);
  useEffect(() => () => { foot.dispose(); basket.dispose(); }, [foot, basket]);
  const ball = useRef<THREE.Mesh>(null), flames = useRef<THREE.Group>(null), drum = useRef<THREE.Group>(null), plume = useRef<THREE.Group>(null), mic = useRef<THREE.Mesh>(null), stick = useRef<THREE.Group>(null), bb = useRef<THREE.Mesh>(null);
  const lamp = useMemo(() => lathe([[0, 0], [0.24, 0], [0.24, 0.04], [0.18, 0.08], [0.08, 0.13], [0.055, 0.2], [0.055, 0.5], [0.1, 0.56], [0.1, 0.62], [0.055, 0.68], [0.05, 1.04], [0.09, 1.09], [0.07, 1.14], [0.18, 1.2], [0.27, 1.31], [0.25, 1.32], [0.14, 1.26], [0, 1.24]]), []);
  const barrel = useMemo(() => lathe([[0.2, -0.56], [0.245, -0.36], [0.275, -0.12], [0.275, 0.12], [0.245, 0.36], [0.2, 0.56]]), []);
  const ropes = useMemo(() => Array.from({ length: 16 }, (_, i) => { const at = (x: number, r: number, a: number) => new THREE.Vector3(x, Math.cos(a) * r, Math.sin(a) * r), a = (i / 16) * Math.PI * 2, d = (i % 2 ? 1 : -1) * 0.2; return [rod(at(-0.54, 0.215, a - d), at(0, 0.283, a)), rod(at(0, 0.283, a), at(0.54, 0.215, a + d))]; }).flat(), []);
  const barbs = useMemo(() => Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * Math.PI * 2; return mat4(Math.cos(a) * 0.44, Math.sin(a) * 0.44, (i % 3) * 0.02 - 0.02, [0.018, 0.12, 0.012], a - Math.PI / 2 + 0.18); }), []);
  const holes = useMemo(() => [-0.28, -0.12, 0.04, 0.2].map((y) => mat4(0.125, y, 0.078, [0.026, 0.038, 0.02])), []), bands = useMemo(() => [1.06, 1.12, -0.46, -0.52].map((y) => mat4(0.125, y, 0, [1, 1, 1], 0, Math.PI / 2)), []);
  const heart = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, 0.17); s.bezierCurveTo(0.24, 0.25, 0.25, -0.08, 0, -0.18); s.bezierCurveTo(-0.25, -0.08, -0.24, 0.25, 0, 0.17); return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 2 }); }, []);
  const stripes = useMemo(() => Array.from({ length: 11 }, (_, i) => mat4(0, 0.055 + i * 0.102, 0)), []);
  return <>
    <Letter x={X.V} width={1.26} order={0} fly={fly} move={(_, t, h) => { const b = ball.current; if (b) { b.position.set(0.63 + Math.sin(t * 2.4) * 0.09, 1.24 + Math.abs(Math.cos(t * 2.4)) * 0.16 + h * 0.4, 0.08); b.rotation.set(t * 3, t * 2, 0); } }}><Bat x={0.54} turn={0.28} grip="#D946EF" z={-0.06} /><Bat x={0.72} turn={-0.28} grip="#00B8AA" z={0.08} /><mesh ref={ball}><sphereGeometry args={[0.14, 24, 18]} /><meshStandardMaterial color="#c4161c" roughness={0.3} /><mesh><torusGeometry args={[0.14, 0.009, 6, 40]} /><meshStandardMaterial color="#fff" /></mesh></mesh></Letter>
    <Letter x={X.I} width={0.46} order={1} fly={fly} move={(_, t, h) => flames.current?.children.forEach((f, i) => f.scale.set(1, 1 + Math.sin(t * 9 + i * 2) * 0.12 + Math.sin(t * 23 + i) * 0.06 + h * 0.9, 1))}><group position={[0.23, 0, 0]}><mesh><latheGeometry args={[lamp, seg]} /><Gold /></mesh><group ref={flames} position={[0, 1.33, 0]}>{[[0, 0, 0.115], [0.2, 0, 0.06], [-0.2, 0, 0.06], [0, 0.2, 0.06], [0, -0.2, 0.06]].map(([x, z, r]) => <group key={`${x}${z}`} position={[x!, 0, z!]}><mesh position={[0, r! * 1.4, 0]} scale={[r! * 0.72, r! * 1.7, r! * 0.72]}><sphereGeometry args={[1, 14, 12]} /><meshBasicMaterial color="#ff9a1f" transparent opacity={0.82} toneMapped={false} /></mesh><mesh position={[0, r!, 0.012]} scale={[r! * 0.42, r!, r! * 0.42]}><sphereGeometry args={[1, 12, 10]} /><meshBasicMaterial color="#fff6c9" toneMapped={false} /></mesh></group>)}</group></group></Letter>
    <Letter x={X.T} width={1.26} order={2} fly={fly} move={(_, t, h) => { const b = Math.max(0, Math.sin(t * 5.2)) ** 8 * 0.07 + h * 0.12; drum.current?.scale.set(1 - b * 0.4, 1 + b, 1 + b); }}><group ref={drum} position={[0.63, 1.41, 0]}><mesh rotation={[0, 0, Math.PI / 2]}><latheGeometry args={[barrel, seg]} /><meshStandardMaterial color="#c8142d" roughness={0.28} side={THREE.DoubleSide} /></mesh><Many at={ropes} color="#ffe9b8"><cylinderGeometry args={[0.008, 0.008, 1, 5]} /></Many>{[-1, 1].map((k) => <group key={k} position={[k * 0.56, 0, 0]} rotation={[0, 0, Math.PI / 2]}><mesh><cylinderGeometry args={[0.2, 0.2, 0.03, seg]} /><meshStandardMaterial color="#fff1d6" /></mesh><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.215, 0.036, 10, seg]} /><Gold /></mesh></group>)}</group>
      <group position={[0.63, 0, 0]}><mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.115, 0.14, 1.1, high ? 14 : 10]} /><meshStandardMaterial color={GOLD} metalness={0.7} roughness={0.32} flatShading /></mesh><mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.2, 0.27, 0.13, 8]} /><Gold /></mesh>{[0.3, 0.62, 0.94].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.14, 0.032, 8, 28]} /><meshStandardMaterial color="#a3176f" roughness={0.35} /></mesh>)}</group></Letter>
    <Letter x={X.o} width={1.12} order={3} fly={fly} move={(g, t, h) => { const b = g.children[0]!; b.rotation.set(0.35, t * 0.6, 0.2 + h * 5); b.position.y = 0.55 + Math.abs(Math.sin(t * 1.5)) * 0.05 + h * 0.3; }}><mesh position={[0.56, 0.55, 0]}><sphereGeometry args={[0.55, seg, seg]} /><meshPhysicalMaterial map={foot} roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.25} /></mesh></Letter>
    <Letter x={X.p} width={1.12} order={4} fly={fly} move={(_, t, h) => { if (plume.current) { plume.current.rotation.z = Math.sin(t * 1.3) * 0.09 + h; plume.current.rotation.y = Math.sin(t * 0.9) * 0.22; } }}><mesh position={[0.125, 0.31, 0]}><cylinderGeometry args={[0.082, 0.082, 1.74, 20]} /><meshStandardMaterial color="#c98f45" roughness={0.42} /></mesh><Many at={bands} color={GOLD} metalness={0.8} roughness={0.25}><torusGeometry args={[0.086, 0.02, 8, 24]} /></Many><Many at={holes} color="#1e0d02"><sphereGeometry args={[1, 10, 8]} /></Many>
      <group position={[0.62, 0.62, 0.02]}><group ref={plume}><Many at={barbs} colors={["#1fae6b", "#8fe36c", "#13936a"]}><sphereGeometry args={[1, 8, 6]} /></Many>{([[0.42, "#18925c", 0], [0.35, "#cf9438", 0.03], [0.265, "#00d6ca", 0.06]] as const).map(([r, c, z]) => <mesh key={r} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r, r + 0.015, 0.05, seg]} /><meshPhysicalMaterial color={c} metalness={0.45} roughness={0.28} iridescence={high ? 1 : 0} iridescenceIOR={1.6} /></mesh>)}<mesh geometry={heart} position={[0, 0, 0.085]}><meshPhysicalMaterial color="#1a20b8" metalness={0.4} roughness={0.22} iridescence={high ? 1 : 0} /></mesh></group></group></Letter>
    <Letter x={X.i} width={0.4} order={5} fly={fly} move={(g, t, h) => { if (mic.current) mic.current.position.y = 1.23 + Math.sin(t * 2.2) * 0.02 + h * 0.3; g.rotation.z = Math.sin(t * 1.1) * 0.03; }}><mesh position={[0.2, 0.43, 0]}><cylinderGeometry args={[0.125, 0.075, 0.82, 24]} /><meshStandardMaterial color="#4a50c8" metalness={0.5} roughness={0.3} /></mesh><mesh position={[0.2, 0.84, 0]}><cylinderGeometry args={[0.145, 0.13, 0.1, 24]} /><Gold /></mesh><mesh position={[0.2, 0.55, 0.115]}><boxGeometry args={[0.05, 0.12, 0.03]} /><meshStandardMaterial color="#00E5D4" emissive="#00E5D4" emissiveIntensity={0.8} /></mesh><mesh ref={mic} position={[0.2, 1.23, 0]}><sphereGeometry args={[0.19, 20, 16]} /><meshStandardMaterial color="#c9cde6" metalness={0.8} roughness={0.35} /><mesh><sphereGeometry args={[0.2, 14, 10]} /><meshStandardMaterial color="#6b70a8" wireframe /></mesh></mesh></Letter>
    <Letter x={X.a} width={1.16} order={6} fly={fly} move={(_, t, h) => { if (bb.current) bb.current.rotation.set(0.2 + h * 4, t * 0.7, 0.3); if (stick.current) stick.current.rotation.z = Math.max(0, Math.sin(t * 2.6)) ** 6 * 0.1 + h * 0.25; }}><mesh ref={bb} position={[0.51, 0.51, 0]}><sphereGeometry args={[0.5, seg, seg]} /><meshStandardMaterial map={basket} roughness={0.62} /></mesh><group ref={stick} position={[1.05, 0, 0.05]}><Many at={stripes} colors={["#D946EF", "#FFD23F", "#00E5D4", "#FF5A36"]} roughness={0.3}><cylinderGeometry args={[0.08, 0.08, 0.102, 20]} /></Many>{[0, 1.15].map((y) => <mesh key={y} position={[0, y, 0]}><sphereGeometry args={[0.095, 18, 14]} /><Gold /></mesh>)}</group></Letter>
  </>;
}
function Year({ fly, high }: { fly: React.RefObject<Flight>; high: boolean }) {
  const runner = useRef<THREE.Mesh>(null);
  const track = useMemo(() => {
    const path = new THREE.CatmullRomCurve3(TRACK.map(([x, y]) => new THREE.Vector3(x, y, 0))), n = 48;
    const off = (d: number) => Array.from({ length: n + 1 }, (_, i) => { const p = path.getPointAt(i / n), t = path.getTangentAt(i / n); return new THREE.Vector2(p.x - t.y * d, p.y + t.x * d); });
    const opts = { depth: 0.16, bevelSize: 0.018, bevelThickness: 0.02, bevelSegments: 2 }, bend = new THREE.ExtrudeGeometry(new THREE.Shape([...off(0.165), ...off(-0.165).reverse()]), opts).translate(0, 0, -0.08);
    const bar = new THREE.Shape(); bar.moveTo(0.01, 0.005); bar.lineTo(0.92, 0.005); bar.lineTo(0.92, 0.335); bar.lineTo(0.01, 0.335);
    const line = (p: THREE.Vector2[]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(q.x, q.y, 0.105))), 60, 0.011, 5);
    const lanes = [-0.15, -0.05, 0.05, 0.15].map((d) => line(off(d).slice(0, d > 0 ? -2 : -5))), flat = [0.02, 0.12, 0.22, 0.32].map((y) => line([new THREE.Vector2(y > 0.2 ? 0.3 : 0.03, y), new THREE.Vector2(0.6, y), new THREE.Vector2(0.9, y)]));
    return { path, bend, bar: new THREE.ExtrudeGeometry(bar, opts).translate(0, 0, -0.079), lines: [...lanes, ...flat] };
  }, []);
  const checks = useMemo(() => Array.from({ length: 12 }, (_, i) => mat4(0.76 + (i % 2) * 0.045, 0.045 + Math.floor(i / 2) * 0.05, 0.104, [0.045, 0.05, 0.004])), []);
  const [petals, tints] = useMemo(() => {
    const m: THREE.Matrix4[] = [], c: string[] = [], up = new THREE.Vector3(0, 1, 0), per = high ? 46 : 26;
    GARLAND.forEach(([x, y], f) => { const z = (f % 2) * 0.05; for (let i = 0; i < per; i++) { const h = 1 - (i + 0.5) / per * 1.25, r = Math.sqrt(1 - h * h), a = i * 2.39996 + f, n = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, h); m.push(new THREE.Matrix4().compose(n.clone().multiplyScalar(0.1).add(new THREE.Vector3(x, y, z)), new THREE.Quaternion().setFromUnitVectors(up, n), new THREE.Vector3(high ? 0.034 : 0.044, 0.062, high ? 0.034 : 0.044))); c.push((f % 2 ? ["#ffb703", "#ffd000", "#f79a00"] : ["#ff6a00", "#ff8c1a", "#e84f00"])[i % 3]!); } });
    return [m, c];
  }, [high]);
  const leaves = useMemo(() => GARLAND.flatMap(([x, y], i) => [mat4(x + 0.12, y - 0.1, -0.05, [0.045, 0.13, 0.014], 0.7 + (i % 3) * 0.2), mat4(x - 0.11, y - 0.1, -0.05, [0.045, 0.13, 0.014], -0.7)]), []);
  return <>
    <Letter x={X.two} width={0.93} order={7} fly={fly} move={(_, t, h) => { const r = runner.current; if (!r) return; const k = (t * (0.28 + h * 0.4)) % 1.35; if (k < 1) { const p = track.path.getPointAt(k); r.position.set(p.x, p.y, 0.17); } else r.position.set(0.15 + ((k - 1) / 0.35) * 0.75, 0.17, 0.17); }}>{[track.bend, track.bar].map((g, i) => <mesh key={i} geometry={g}><meshStandardMaterial color="#d4532f" roughness={0.75} /></mesh>)}{track.lines.map((g, i) => <mesh key={i} geometry={g}><meshBasicMaterial color="#fff3e2" /></mesh>)}<Many at={checks} colors={["#fff", "#16183f", "#16183f", "#fff"]}><boxGeometry /></Many><mesh ref={runner}><sphereGeometry args={[0.055, 16, 12]} /><meshBasicMaterial color="#fff7b0" toneMapped={false} /></mesh></Letter>
    <Letter x={X.seven} width={0.9} order={8} fly={fly} move={(g, t, h) => { g.rotation.z = Math.sin(t * 1.2) * 0.035 + h * 0.2; }}><Many at={leaves} color="#1f9d55"><sphereGeometry args={[1, 8, 6]} /></Many><Many at={petals} colors={tints} roughness={0.75}><sphereGeometry args={[1, 8, 6]} /></Many></Letter>
  </>;
}
/** Finds the drawn title on the page and stands the 3D letters exactly over it, so page layout alone decides where they go. */
export function Title3D({ high, motion }: { high: boolean; motion: number }) {
  const word = useRef<THREE.Group>(null), year = useRef<THREE.Group>(null), fly = useRef<Flight>({ f: 0, go: false, px: 0 }), svgs = useRef<(SVGSVGElement | null)[]>([null, null]), gl = useThree((s) => s.gl);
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
    <group ref={word} visible={false}><Word fly={fly} high={high} /></group><group ref={year} visible={false}><Year fly={fly} high={high} /></group></>;
}
