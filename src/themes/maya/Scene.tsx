"use client";
import { Float, Sparkles } from "@react-three/drei";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { SceneProps } from "@/components/effects/SceneSlot";
import { median, nextPace, type Pace } from "@/lib/pace";
import { BEAM_FRAG, HUSH_FRAG, NEBULA_FRAG, NEBULA_VERT, PORTAL_FRAG, UV_VERT } from "@/shaders/nebula";

const END = -46; // the camera flies from z = 9 to here as the page scrolls
/** Small seeded generator, so the sky is the same on every visit. */
function seeded(seed: number) { const state = { s: seed }; return () => { state.s = (state.s * 16807) % 2147483647; return state.s / 2147483647; }; }

function Rig({ motion }: { motion: number }) {
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => { const m = (e: PointerEvent) => { pointer.current = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }; }; window.addEventListener("pointermove", m, { passive: true }); return () => window.removeEventListener("pointermove", m); }, []);
  useFrame(({ camera }, dt) => {
    const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? Math.min(scrollY / max, 1) : 0, d = Math.min(dt, 0.05);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, 9 + (END - 9) * p * motion, 2.6, d);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, Math.sin(p * 7) * 1.1 * motion + pointer.current.x * 1.4 * motion, 2, d);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, Math.cos(p * 5) * 0.4 - pointer.current.y * 0.9 * motion, 2, d);
    camera.lookAt(camera.position.x * 0.4, camera.position.y * 0.3, camera.position.z - 12);
  });
  return null;
}
function Nebula({ colors, detail }: { colors: string[]; detail: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const { size } = useThree();
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uScroll: { value: 0 }, uAspect: { value: 1 }, uDetail: { value: detail }, uC: { value: [0, 2, 4, 3].map((i) => new THREE.Color(colors[i]).convertLinearToSRGB()) } }), [colors, detail]);
  useFrame((s, dt) => { const u = mat.current?.uniforms; if (!u) return; u.uTime!.value += dt; u.uAspect!.value = size.width / size.height; u.uScroll!.value = (9 - s.camera.position.z) / 55; });
  return <mesh frustumCulled={false} renderOrder={-10}><planeGeometry args={[2, 2]} /><shaderMaterial ref={mat} vertexShader={NEBULA_VERT} fragmentShader={NEBULA_FRAG} uniforms={uniforms} depthTest={false} depthWrite={false} /></mesh>;
}
function Stars({ count }: { count: number }) {
  const geo = useMemo(() => {
    const r = seeded(77), pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { const a = r() * 6.283, d = 7 + r() * 34; pos.set([Math.cos(a) * d, Math.sin(a) * d * 0.7, 6 - r() * 84], i * 3); const t = r(); const b = 0.45 + r() * 0.55; col.set(t > 0.85 ? [b, b * 0.78, b * 0.45] : t > 0.7 ? [b * 0.5, b, b] : [b, b, b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); return g;
  }, [count]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <points geometry={geo}><pointsMaterial size={0.09} sizeAttenuation vertexColors transparent depthWrite={false} blending={THREE.AdditiveBlending} /></points>;
}
/** Many small parts, one draw call. */
function Parts({ matrices, children, gold, flat }: { matrices: THREE.Matrix4[]; children: React.ReactNode; gold: string; flat?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => { matrices.forEach((m, i) => ref.current!.setMatrixAt(i, m)); ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere(); }, [matrices]);
  return <instancedMesh ref={ref} args={[undefined, undefined, matrices.length]}>{children}<meshStandardMaterial color={gold} roughness={0.38} metalness={0.35} emissive={gold} emissiveIntensity={0.16} flatShading={flat} /></instancedMesh>;
}
const at = (x: number, y: number, z: number, s: [number, number, number] = [1, 1, 1], rz = 0, ry = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...s));
const ring = (n: number, r: number, f: (a: number, i: number) => THREE.Matrix4) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2, i)).map((m) => m.setPosition(new THREE.Vector3().setFromMatrixPosition(m).multiplyScalar(r)));

/** Rings the camera flies through. They open only once the page scrolls, so the hero shows its one carved chakra alone. */
function Portal({ z, r, colors, turn }: { z: number; r: number; colors: string[]; turn: number }) {
  const all = useRef<THREE.Group>(null);
  const g = useRef<THREE.Group>(null), mat = useRef<THREE.ShaderMaterial>(null), gold = colors[1]!;
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uAlpha: { value: 1 }, uA: { value: new THREE.Color(colors[2]) }, uB: { value: new THREE.Color(colors[3]) } }), [colors]);
  const petals = useMemo(() => ring(28, r + 0.42, (a) => at(Math.cos(a), Math.sin(a), 0, [0.13, 0.36, 0.06], a - Math.PI / 2)), [r]);
  const beads = useMemo(() => ring(56, r - 0.26, (a) => at(Math.cos(a), Math.sin(a), 0.04, [0.045, 0.045, 0.045])), [r]);
  useFrame((s, dt) => { const open = THREE.MathUtils.smoothstep(8.4 - s.camera.position.z, 0, 4); if (all.current) { all.current.visible = open > 0; all.current.scale.setScalar(Math.max(open, 0.001)); } if (g.current) g.current.rotation.z += dt * turn; const u = mat.current?.uniforms; if (u) { u.uTime!.value += dt; u.uAlpha!.value = THREE.MathUtils.clamp((s.camera.position.z - z) / 5, 0, 1); } });
  return <group ref={all} position={[0, 0, z]} visible={false}><group ref={g}><mesh><torusGeometry args={[r, 0.13, 14, 90]} /><meshStandardMaterial color={gold} roughness={0.3} metalness={0.4} emissive={gold} emissiveIntensity={0.3} /></mesh><mesh><torusGeometry args={[r + 0.86, 0.035, 8, 90]} /><meshStandardMaterial color={gold} emissive={gold} emissiveIntensity={0.4} /></mesh>
    <Parts matrices={petals} gold={gold}><sphereGeometry args={[1, 10, 8]} /></Parts><Parts matrices={beads} gold="#fff1c9"><sphereGeometry args={[1, 8, 6]} /></Parts></group>
    <mesh><circleGeometry args={[r, 64]} /><shaderMaterial ref={mat} vertexShader={UV_VERT} fragmentShader={PORTAL_FRAG} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} /></mesh></group>;
}
/** A gopuram broken off its foundations: tiers of niches under a barrel roof and a row of kalashas. */
function Gopuram({ position, rotation, scale, stone, gold }: { position: [number, number, number]; rotation: [number, number, number]; scale: number; stone: string; gold: string }) {
  const { slabs, niches, finials, rubble } = useMemo(() => {
    const slabs: THREE.Matrix4[] = [], niches: THREE.Matrix4[] = [], finials: THREE.Matrix4[] = [], r = seeded(Math.round(scale * 991) + 5);
    for (let t = 0; t < 7; t++) { const w = 3.1 - t * 0.33, y = t * 0.72; slabs.push(at(0, y, 0, [w, 0.5, w * 0.56]), at(0, y + 0.31, 0, [w + 0.26, 0.13, w * 0.56 + 0.26])); const n = 7 - Math.floor(t / 2); for (let k = 0; k < n; k++) { const x = ((k + 0.5) / n - 0.5) * w * 0.94; niches.push(at(x, y + 0.02, w * 0.28 + 0.02, [w / n * 0.5, 0.36, 0.09]), at(x, y + 0.02, -w * 0.28 - 0.02, [w / n * 0.5, 0.36, 0.09])); } }
    for (let k = 0; k < 5; k++) finials.push(at((k - 2) * 0.24, 5.55, 0, [0.075, 0.24, 0.075]));
    const rubble = Array.from({ length: 7 }, () => at((r() - 0.5) * 3.4, -0.6 - r() * 1.9, (r() - 0.5) * 2, [0.12 + r() * 0.42, 0.12 + r() * 0.36, 0.12 + r() * 0.4], r() * 3, r() * 3));
    return { slabs, niches, finials, rubble };
  }, [scale]);
  return <Float speed={1.1} rotationIntensity={0.14} floatIntensity={0.7}><group position={position} rotation={rotation} scale={scale}>
    <Parts matrices={slabs} gold={stone} flat><boxGeometry /></Parts><Parts matrices={rubble} gold={stone} flat><dodecahedronGeometry args={[0.6]} /></Parts><Parts matrices={niches} gold={gold}><boxGeometry /></Parts><Parts matrices={finials} gold={gold}><sphereGeometry args={[1, 10, 8]} /></Parts>
    <mesh position={[0, 5.08, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.32, 0.72, 6, 18]} /><meshStandardMaterial color={stone} flatShading /></mesh></group></Float>;
}
/** Artefacts answer the pointer: hover brightens, a click sets them spinning. */
function Artefact({ kind, position, scale = 1, colors }: { kind: "lotus" | "chakra" | "kalasha"; position: [number, number, number]; scale?: number; colors: string[] }) {
  const g = useRef<THREE.Group>(null), spin = useRef(0.25), [hot, setHot] = useState(false), gold = colors[1]!;
  useFrame((_, dt) => { if (!g.current) return; spin.current = THREE.MathUtils.damp(spin.current, hot ? 1.2 : 0.25, 1.2, dt); if (kind === "chakra") g.current.rotation.z += dt * spin.current; else g.current.rotation.y += dt * spin.current; const s = THREE.MathUtils.damp(g.current.scale.x, scale * (hot ? 1.12 : 1), 6, dt); g.current.scale.setScalar(s); });
  const petals = useMemo(() => [0, 1, 2].flatMap((k) => Array.from({ length: 8 + k * 4 }, (_, i) => { const n = 8 + k * 4, a = (i / n) * Math.PI * 2 + k * 0.3; return new THREE.Matrix4().makeRotationY(-a).multiply(new THREE.Matrix4().makeTranslation(0.22 + k * 0.3, 0.42 - k * 0.2, 0)).multiply(new THREE.Matrix4().makeRotationZ(-0.25 - k * 0.42)).multiply(new THREE.Matrix4().makeScale(0.06, 0.5, 0.2)); })), []);
  const spokes = useMemo(() => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return at(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0, [0.03, 0.4, 0.03], a - Math.PI / 2); }), []);
  const pot = useMemo(() => [[0, 0], [0.34, 0], [0.38, 0.06], [0.24, 0.14], [0.52, 0.36], [0.62, 0.62], [0.5, 0.88], [0.24, 1.02], [0.22, 1.12], [0.36, 1.2], [0.3, 1.25], [0, 1.25]].map(([x, y]) => new THREE.Vector2(x, y! - 0.6)), []);
  const over = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHot(true); };
  return <Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.9}><group position={position}><group ref={g} scale={scale} onPointerOver={over} onPointerOut={() => setHot(false)} onClick={() => { spin.current = 14; }}>
    <mesh visible={false}><sphereGeometry args={[1.25, 8, 8]} /></mesh>
    {kind === "lotus" && <><Parts matrices={petals} gold={colors[4]!}><sphereGeometry args={[1, 14, 10]} /></Parts><mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.2, 0.12, 0.26, 18]} /><meshStandardMaterial color={gold} emissive={gold} emissiveIntensity={0.5} /></mesh></>}
    {kind === "chakra" && <><Parts matrices={spokes} gold={gold}><cylinderGeometry args={[1, 1, 1, 6]} /></Parts><mesh><torusGeometry args={[0.82, 0.07, 12, 60]} /><meshStandardMaterial color={gold} emissive={gold} emissiveIntensity={0.3} metalness={0.4} roughness={0.3} /></mesh><mesh><torusGeometry args={[0.24, 0.08, 12, 30]} /><meshStandardMaterial color={colors[3]} emissive={colors[3]} emissiveIntensity={0.5} /></mesh></>}
    {kind === "kalasha" && <><mesh><latheGeometry args={[pot, 36]} /><meshStandardMaterial color={gold} metalness={0.4} roughness={0.28} emissive={gold} emissiveIntensity={0.18} side={THREE.DoubleSide} /></mesh><mesh position={[0, 0.9, 0]}><sphereGeometry args={[0.29, 18, 14]} /><meshStandardMaterial color="#6b3a1e" /></mesh>{[0, 1, 2, 3, 4].map((i) => <mesh key={i} rotation={[0, (i / 5) * Math.PI * 2, 0.95]} position={[Math.cos((i / 5) * 6.283) * -0.3, 0.74, Math.sin((i / 5) * 6.283) * 0.3]} scale={[0.1, 0.36, 0.03]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#1d9c6e" /></mesh>)}</>}
  </group></group></Float>;
}
function Beam({ position, rot, color }: { position: [number, number, number]; rot: number; color: string }) {
  const uniforms = useMemo(() => ({ uA: { value: new THREE.Color(color) } }), [color]);
  return <mesh position={position} rotation={[0, 0, rot]}><planeGeometry args={[4.5, 26]} /><shaderMaterial vertexShader={UV_VERT} fragmentShader={BEAM_FRAG} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} /></mesh>;
}
function Hush({ color }: { color: string }) {
  const mat = useRef<THREE.ShaderMaterial>(null), uniforms = useMemo(() => ({ uA: { value: new THREE.Color(color).convertLinearToSRGB() }, uAlpha: { value: 0.84 } }), [color]);
  useFrame(({ camera }) => { if (mat.current) mat.current.uniforms.uAlpha!.value = 0.84 * THREE.MathUtils.clamp((camera.position.z - 1) / 6, 0, 1); });
  return <mesh position={[0, 0, -0.9]} renderOrder={5}><circleGeometry args={[3.2, 64]} /><shaderMaterial ref={mat} vertexShader={UV_VERT} fragmentShader={HUSH_FRAG} uniforms={uniforms} transparent depthWrite={false} /></mesh>;
}
/** Times real frames once loading has settled and asks for a lighter picture when this device cannot keep up. */
function PaceKeeper({ pace, page, onPace }: { pace: Pace; page: string; onPace: (p: Pace) => void }) {
  const seen = useRef({ from: 0, last: 0, frames: [] as number[] });
  useEffect(() => { seen.current = { from: performance.now() + 2500, last: 0, frames: [] }; }, [pace, page]); // changing page is slow for a moment on any device, so that is never counted
  useFrame(() => {
    const s = seen.current, now = performance.now(), gap = now - s.last; s.last = now;
    if (now < s.from || gap > 5000) return; // still loading, or back from another tab
    s.frames.push(gap); if (now - s.from < 2000 || s.frames.length < 5) return;
    const next = nextPace(pace, median(s.frames)); s.frames = []; s.from = now; if (next !== pace) onPace(next);
  });
  return null;
}
export default function Scene({ quality, colors }: SceneProps) {
  const [pace, setPace] = useState<Pace>(0), page = usePathname();
  useEffect(() => { const d = document.documentElement.dataset; d.pace = String(pace); if (pace >= 2) d.calm = "on"; return () => { delete d.calm; delete d.pace; }; }, [pace]);
  if (pace === 3) return null; // the painted sky underneath takes over
  const high = quality.tier === "high" && !quality.small, stone = "#8f7ad6", far = "#5b4a9c", farGold = "#a9803a", gold = colors[1]!;
  return <Canvas dpr={pace === 0 ? quality.dpr : pace === 1 ? 0.75 : 0.5} camera={{ position: [0, 0, 9], fov: quality.small ? 68 : 52, near: 0.1, far: 110 }} gl={{ antialias: high, powerPreference: "high-performance" }} eventSource={document.body} eventPrefix="client" style={{ pointerEvents: "none" }} fallback={null}>
    <fog attach="fog" args={[colors[0]!, 14, 52]} /><ambientLight intensity={0.85} color="#a99cff" /><directionalLight position={[6, 9, 8]} intensity={2.4} color="#ffdf9e" /><directionalLight position={[-8, -4, -6]} intensity={1.4} color={colors[3]} />
    <PaceKeeper pace={pace} page={page} onPace={setPace} /><Rig motion={quality.motion} /><Nebula colors={colors} detail={high ? 5 : 3} /><Stars count={Math.round((high ? 2600 : 1100) * (0.35 + quality.particles))} />
    {quality.on("particles") && <Sparkles count={Math.round(90 * quality.particles)} scale={[16, 9, 60]} position={[0, 0, -20]} size={high ? 4 : 2.5} speed={0.35 * quality.motion} color={gold} opacity={0.75} />}
    <Hush color={colors[0]!} /><Portal z={-15} r={3.4} colors={colors} turn={-0.07} /><Portal z={-30} r={3.8} colors={colors} turn={0.06} /><Portal z={-51} r={4.6} colors={colors} turn={-0.04} />
    <Gopuram position={[-13.4, -4.6, -16]} rotation={[0.06, 0.5, 0.08]} scale={1.24} stone={far} gold={farGold} /><Gopuram position={[13.8, -4, -16]} rotation={[-0.05, -0.6, -0.08]} scale={1.12} stone={far} gold={farGold} />
    <Gopuram position={[-7, -1, -23]} rotation={[0.1, 0.7, 0.3]} scale={0.8} stone={stone} gold={gold} />{high && <><Gopuram position={[7.4, -3, -33]} rotation={[0, -0.4, -0.08]} scale={1.05} stone={stone} gold={gold} /><Gopuram position={[-9, -3, -43]} rotation={[0, 0.5, 0.1]} scale={1.2} stone={stone} gold={gold} /></>}
    <Artefact kind="kalasha" position={[7.2, 3.4, -13]} scale={0.6} colors={colors} /><Artefact kind="lotus" position={[-3.8, -1.7, -8]} scale={1} colors={colors} /><Artefact kind="chakra" position={[3.6, 1, -20]} scale={1.1} colors={colors} /><Artefact kind="kalasha" position={[-3.4, 0.6, -36]} colors={colors} /><Artefact kind="lotus" position={[3, -1.4, -44]} scale={1.2} colors={colors} />
    <Beam position={[-5, 5, -13]} rot={0.35} color={gold} /><Beam position={[5.5, 5, -26]} rot={-0.3} color={colors[2]!} /><Beam position={[-4, 6, -40]} rot={0.25} color={colors[3]!} />
  </Canvas>;
}
