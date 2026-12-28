"use client";
import { Float, Sparkles } from "@react-three/drei";
import { createPortal, Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { SceneProps } from "@/components/effects/SceneSlot";
import { gpu } from "@/lib/gpu";
import { median, nextPace, type Pace } from "@/lib/pace";
import { BEAM_FRAG, HUSH_FRAG, NEBULA_FRAG, NEBULA_VERT, SPREAD_FRAG, UV_VERT } from "@/shaders/nebula";
import { CHAKRA_SVG, RIM } from "./chakraArt";

const END = -46; // the camera flies from z = 9 to here as the page scrolls
/** Small seeded generator, so the sky is the same on every visit. */
function seeded(seed: number) { const state = { s: seed }; return () => { state.s = (state.s * 16807) % 2147483647; return state.s / 2147483647; }; }

/** Behind the home page's opening, and behind its painting while that fills the screen, the sky gets ready and then rests, unseen. The marks on <html> come from themes/vx (Home.tsx, Stage.tsx). */
function useRest(built: boolean) {
  const [rest, setRest] = useState(false);
  useEffect(() => {
    if (!built) return; // its first pictures come first
    const d = document.documentElement; let timer: ReturnType<typeof setTimeout> | undefined;
    const read = () => { if ("vxDisc" in d.dataset) return setRest(true); // the song's disc covers everything
      if (["vxOpening", "vxEnter", "vxHero"].some((k) => k in d.dataset)) timer ??= setTimeout(() => setRest(true), 1200); else { clearTimeout(timer); timer = undefined; setRest(false); } };
    const o = new MutationObserver(read); o.observe(d, { attributes: true, attributeFilter: ["data-vx-opening", "data-vx-enter", "data-vx-hero", "data-vx-disc"] }); read();
    return () => { clearTimeout(timer); o.disconnect(); };
  }, [built]);
  return rest;
}
const FOLLOW = 11; // how closely the flight keeps to the scroll. At 2.6 the wheels came trailing about a second behind the page
function Rig({ motion }: { motion: number }) {
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => { const m = (e: PointerEvent) => { if (e.pointerType === "touch") return; /* a finger scrolls: the sky must not swing after it */ pointer.current = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 }; }; window.addEventListener("pointermove", m, { passive: true }); return () => window.removeEventListener("pointermove", m); }, []);
  useFrame(({ camera }, dt) => {
    // the home page scrolls inside its own frame (themes/vx/Stage.tsx), which reports how far down it is here
    const max = document.documentElement.scrollHeight - innerHeight, own = (window as Window & { __vxScroll?: number }).__vxScroll;
    const p = own ?? (max > 0 ? Math.min(scrollY / max, 1) : 0), d = Math.min(dt, 0.05);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, 9 + (END - 9) * p * motion, FOLLOW, d);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, Math.sin(p * 7) * 1.1 * motion + pointer.current.x * 1.4 * motion, 5, d);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, Math.cos(p * 5) * 0.4 - pointer.current.y * 0.9 * motion, 5, d);
    camera.lookAt(camera.position.x * 0.4, camera.position.y * 0.3, camera.position.z - 12);
  });
  return null;
}
const SOFT = 288; // the clouds are soft, so they are worked out for a picture this many dots wide and stretched: for every dot of the screen they were by far the heaviest thing on the site
/** The clouds behind everything: painted small, then laid over the whole screen. */
function Nebula({ colors, detail }: { colors: string[]; detail: number }) {
  const { size } = useThree();
  const [small] = useState(() => new THREE.WebGLRenderTarget(SOFT, SOFT, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false }));
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uScroll: { value: 0 }, uAspect: { value: 1 }, uDetail: { value: detail }, uC: { value: [0, 2, 4, 3].map((i) => new THREE.Color(colors[i]).convertLinearToSRGB()) } }), [colors, detail]);
  const [sky] = useState(() => new THREE.Scene()), mat = useRef<THREE.ShaderMaterial>(null); useEffect(() => () => small.dispose(), [small]);
  useFrame(({ gl, camera }, dt) => {
    const u = mat.current?.uniforms; if (!u) return; const ratio = size.width / size.height, w = ratio > 1 ? SOFT : Math.round(SOFT * Math.max(ratio, 0.4)), h = ratio > 1 ? Math.round(SOFT / Math.min(ratio, 2.5)) : SOFT; if (small.width !== w || small.height !== h) small.setSize(w, h);
    u.uTime!.value += Math.min(dt, 0.1); u.uAspect!.value = ratio; u.uScroll!.value = (9 - camera.position.z) / 55; const was = gl.getRenderTarget(); gl.setRenderTarget(small); gl.render(sky, camera); gl.setRenderTarget(was);
  });
  const shown = useMemo(() => ({ uMap: { value: small.texture } }), [small]);
  return <>{createPortal(<mesh frustumCulled={false}><planeGeometry args={[2, 2]} /><shaderMaterial ref={mat} vertexShader={NEBULA_VERT} fragmentShader={NEBULA_FRAG} uniforms={uniforms} depthTest={false} depthWrite={false} /></mesh>, sky)}
    <mesh frustumCulled={false} renderOrder={-10}><planeGeometry args={[2, 2]} /><shaderMaterial vertexShader={NEBULA_VERT} fragmentShader={SPREAD_FRAG} uniforms={shown} depthTest={false} depthWrite={false} /></mesh></>;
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
function Parts({ matrices, children, gold, flat, glow = 0.16 }: { matrices: THREE.Matrix4[]; children: React.ReactNode; gold: string; flat?: boolean; glow?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => { matrices.forEach((m, i) => ref.current!.setMatrixAt(i, m)); ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere(); }, [matrices]);
  return <instancedMesh ref={ref} args={[undefined, undefined, matrices.length]}>{children}<meshStandardMaterial color={gold} roughness={0.38} metalness={0.35} emissive={gold} emissiveIntensity={glow} flatShading={flat} /></instancedMesh>;
}
const at = (x: number, y: number, z: number, s: [number, number, number] = [1, 1, 1], rz = 0, ry = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(...s));

/** The hero's own chakra as a flat picture, so every wheel in the distance is the same one. */
function useChakra() {
  const map = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 1024; const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; return m; }, []);
  useEffect(() => { const img = new Image(); img.onload = () => { (map.image as HTMLCanvasElement).getContext("2d")!.drawImage(img, 0, 0, 1024, 1024); map.needsUpdate = true; }; img.src = `data:image/svg+xml,${encodeURIComponent(CHAKRA_SVG)}`; return () => { img.onload = null; map.dispose(); }; }, [map]);
  return map;
}
/** A chakra the camera flies through. It opens only once the page scrolls, so the hero shows its one great chakra alone. */
function Portal({ z, r, map, turn }: { z: number; r: number; map: THREE.Texture; turn: number }) {
  const g = useRef<THREE.Mesh>(null), mat = useRef<THREE.MeshBasicMaterial>(null), size = (r * 2) / RIM;
  useFrame((s, dt) => { const open = THREE.MathUtils.smoothstep(8.4 - s.camera.position.z, 0, 4); if (g.current) { g.current.visible = open > 0; g.current.scale.setScalar(Math.max(open, 0.001)); g.current.rotation.z += dt * turn; } if (mat.current) mat.current.opacity = THREE.MathUtils.clamp((s.camera.position.z - z) / 5, 0, 1); });
  return <mesh ref={g} position={[0, 0, z]} visible={false}><planeGeometry args={[size, size]} /><meshBasicMaterial ref={mat} map={map} transparent depthWrite={false} side={THREE.DoubleSide} /></mesh>;
}
const lathe = (points: [number, number][]) => points.map(([x, y]) => new THREE.Vector2(x, y));
const CUP = lathe([[0, 0], [0.62, 0], [0.62, 0.22], [0.42, 0.3], [0.14, 0.5], [0.12, 0.95], [0.3, 1.1], [0.72, 1.5], [0.86, 2.1], [0.9, 2.6], [0.82, 2.6], [0.76, 2.1], [0.6, 1.6], [0, 1.3]]);
const BARREL = lathe([[0.72, -1.1], [0.9, -0.6], [0.97, 0], [0.9, 0.6], [0.72, 1.1]]);
const Metal = ({ color, glow = 0.14 }: { color: string; glow?: number }) => <meshStandardMaterial color={color} metalness={0.4} roughness={0.32} emissive={color} emissiveIntensity={glow} side={THREE.DoubleSide} />;

/** A stadium floodlight: a braced mast and a bank of lamps. */
function Floodlight({ steel }: { steel: string }) {
  const { mast, lamps } = useMemo(() => {
    const mast: THREE.Matrix4[] = [at(-0.42, 2.2, 0, [0.12, 4.6, 0.12], -0.05), at(0.42, 2.2, 0, [0.12, 4.6, 0.12], 0.05), at(0, 5.35, 0, [3, 1.9, 0.22])], lamps: THREE.Matrix4[] = [];
    for (let k = 0; k < 6; k++) mast.push(at(0, 0.3 + k * 0.72, 0, [0.07, 1.05, 0.07], k % 2 ? 0.85 : -0.85), at(0, k * 0.72, 0, [0.9, 0.07, 0.07]));
    for (let x = 0; x < 5; x++) for (let y = 0; y < 3; y++) lamps.push(at((x - 2) * 0.56, 4.78 + y * 0.57, 0.16, [0.21, 0.21, 0.1]));
    return { mast, lamps };
  }, []);
  return <><Parts matrices={mast} gold={steel} flat><boxGeometry /></Parts><Parts matrices={lamps} gold="#fff1c9" glow={0.95}><sphereGeometry args={[1, 12, 10]} /></Parts></>;
}
/** A singer's microphone on its stand. */
function StageMic({ steel, gold }: { steel: string; gold: string }) {
  return <><mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.95, 1.05, 0.16, 32]} /><Metal color={steel} /></mesh><mesh position={[0, 1.9, 0]}><cylinderGeometry args={[0.07, 0.07, 3.6, 12]} /><Metal color={steel} /></mesh>
    <group position={[0, 3.6, 0]} rotation={[0, 0, -0.32]}><mesh position={[0, 0.55, 0]}><cylinderGeometry args={[0.44, 0.24, 1.7, 24]} /><Metal color={steel} /></mesh><mesh position={[0, 1.45, 0]}><cylinderGeometry args={[0.56, 0.5, 0.2, 28]} /><Metal color={gold} glow={0.3} /></mesh><mesh position={[0, 1.95, 0]}><sphereGeometry args={[0.66, 24, 18]} /><Metal color="#4a3d86" /></mesh><mesh position={[0, 1.95, 0]}><sphereGeometry args={[0.675, 18, 12]} /><meshBasicMaterial color="#d9ccff" wireframe transparent opacity={0.45} /></mesh></group></>;
}
function Trophy({ gold }: { gold: string }) {
  return <><mesh><latheGeometry args={[CUP, 36]} /><Metal color={gold} glow={0.2} /></mesh>{[-1, 1].map((s) => <mesh key={s} position={[s * 0.92, 1.95, 0]}><torusGeometry args={[0.36, 0.07, 10, 28]} /><Metal color={gold} glow={0.2} /></mesh>)}</>;
}
/** A dhol on its side, laced from skin to skin. */
function Dhol({ gold }: { gold: string }) {
  const laces = useMemo(() => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return at(Math.cos(a) * 0.93, 0, Math.sin(a) * 0.93, [0.03, 2.15, 0.03], 0, -a, i % 2 ? 0.15 : -0.15); }), []);
  return <group rotation={[0, 0, Math.PI / 2 - 0.2]}><mesh><latheGeometry args={[BARREL, 32]} /><Metal color="#a2452a" /></mesh><Parts matrices={laces} gold="#f0dcae"><boxGeometry /></Parts>{[-1, 1].map((s) => <group key={s} position={[0, s * 1.1, 0]}><mesh><cylinderGeometry args={[0.72, 0.72, 0.05, 32]} /><Metal color="#f1e2c3" /></mesh><mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.74, 0.07, 8, 32]} /><Metal color={gold} /></mesh></group>)}</group>;
}
/** Large pieces of the festival drifting past: sport on one side, stage and music on the other. */
function Landmark({ kind, position, rotation, scale, steel, gold }: { kind: "floodlight" | "mic" | "trophy" | "dhol"; position: [number, number, number]; rotation: [number, number, number]; scale: number; steel: string; gold: string }) {
  return <Float speed={1.1} rotationIntensity={0.1} floatIntensity={0.6}><group position={position} rotation={rotation} scale={scale}>
    {kind === "floodlight" && <Floodlight steel={steel} />}{kind === "mic" && <StageMic steel={steel} gold={gold} />}{kind === "trophy" && <Trophy gold={gold} />}{kind === "dhol" && <Dhol gold={gold} />}</group></Float>;
}
/** Artefacts answer the pointer: hover brightens, a click sets them spinning. */
function Artefact({ kind, position, scale = 1, colors, map }: { kind: "ball" | "chakra" | "trophy"; position: [number, number, number]; scale?: number; colors: string[]; map?: THREE.Texture }) {
  const g = useRef<THREE.Group>(null), spin = useRef(0.25), [hot, setHot] = useState(false), gold = colors[1]!;
  useFrame((_, dt) => { if (!g.current) return; spin.current = THREE.MathUtils.damp(spin.current, hot ? 1.2 : 0.25, 1.2, dt); if (kind === "chakra") g.current.rotation.z += dt * spin.current; else g.current.rotation.y += dt * spin.current; const s = THREE.MathUtils.damp(g.current.scale.x, scale * (hot ? 1.12 : 1), 6, dt); g.current.scale.setScalar(s); });
  const over = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHot(true); };
  return <Float speed={1.6} rotationIntensity={0.25} floatIntensity={0.9}><group position={position}><group ref={g} scale={scale} onPointerOver={over} onPointerOut={() => setHot(false)} onClick={() => { spin.current = 14; }}>
    <mesh visible={false}><sphereGeometry args={[1.25, 8, 8]} /></mesh>
    {kind === "ball" && <><mesh><sphereGeometry args={[0.8, 32, 24]} /><meshStandardMaterial color="#d8641c" roughness={0.7} emissive="#d8641c" emissiveIntensity={0.12} /></mesh>{([[0, 0, 0], [Math.PI / 2, 0, 0], [0, Math.PI / 2, 0]] as const).map((a, i) => <mesh key={i} rotation={[...a]}><torusGeometry args={[0.8, 0.018, 8, 48]} /><meshBasicMaterial color="#2a0f05" /></mesh>)}</>}
    {kind === "chakra" && <mesh><planeGeometry args={[2.1, 2.1]} /><meshBasicMaterial map={map} transparent depthWrite={false} side={THREE.DoubleSide} /></mesh>}
    {kind === "trophy" && <group position={[0, -0.9, 0]} scale={0.72}><Trophy gold={gold} /></group>}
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
/**
 * Times real frames once loading has settled and asks for a lighter picture when this device cannot keep up.
 * On phones it also draws the pictures itself: every one, or 30 a second at rest where the chip is weak. (Asking for them with invalidate() drew every second one,
 * so the sky dragged behind the page.)
 * While the sky rests (useRest) none are drawn, and none are timed.
 */
function PaceKeeper({ pace, page, half, rest, onPace }: { pace: Pace; page: string; half: boolean; rest: boolean; onPace: (p: Pace) => void }) {
  const draw = useThree((s) => s.advance), clock = useThree((s) => s.clock), keep = useRef(onPace); useEffect(() => { keep.current = onPace; }, [onPace]);
  const seen = useRef({ from: 0, last: 0, frames: [] as number[] });
  useEffect(() => { seen.current = { from: performance.now() + 1500, last: 0, frames: [] }; }, [pace, page]); // changing page is slow for a moment on any device, so that is never counted
  useEffect(() => {
    let id = 0, drawn = 0, moved = 0, place = 0, time = clock.elapsedTime;
    const beat = (now: number) => {
      id = requestAnimationFrame(beat);
      const s = seen.current; if (rest) { s.from = Math.max(s.from, now + 1000); s.frames = []; return; }
      const own = (window as Window & { __vxScroll?: number }).__vxScroll ?? scrollY; if (own !== place) { place = own; moved = now; }
      if (half && now - drawn > (pace < 2 && (pace === 0 || now - moved < 900) ? 7 : 28)) { time += Math.min(now - drawn, 100) / 1000; drawn = now; draw(time); }
      const gap = now - s.last; s.last = now;
      if (now < s.from || gap > 5000) return; // still loading, or back from another tab
      s.frames.push(gap); if (s.frames.length < 5 || (now - s.from < 2000 && (s.frames.length < 9 || median(s.frames) < 60))) return; // a page that is far too slow is not kept waiting
      const next = nextPace(pace, median(s.frames)); s.frames = []; s.from = now; if (next !== pace) keep.current(next);
    };
    id = requestAnimationFrame(beat); return () => cancelAnimationFrame(id);
  }, [pace, half, rest, draw, clock]);
  return null;
}
export default function Scene({ quality, colors }: SceneProps) {
  const [pace, setPace] = useState<Pace>(gpu() === "weak" ? 1 : 0), [built, setBuilt] = useState(false), half = quality.small || quality.coarse, page = usePathname(), [was, setWas] = useState(page), chakra = useChakra();
  const rest = useRest(built);
  // the home page draws a second 3D scene of its own: a sky that had to stop there gets another try, lightened, on the pages without it
  if (page !== was) { setWas(page); if (was === "/" && pace === 3) setPace(2); }
  useEffect(() => { const d = document.documentElement.dataset; d.pace = String(pace); if (pace >= 2) d.calm = "on"; return () => { delete d.calm; delete d.pace; }; }, [pace]);
  // data-sky puts away the picture of the sky (.my-still) while this one is drawn over it
  useEffect(() => { if (!built || pace === 3) return; const d = document.documentElement.dataset; d.sky = "3d"; return () => { delete d.sky; }; }, [built, pace]);
  // a slow moment may have been the computer being busy: the 3D gets another try, later each time
  const tries = useRef(0);
  useEffect(() => { if (pace !== 3) return; const t = setTimeout(() => { tries.current++; setPace(2); }, 20_000 * 4 ** tries.current); return () => clearTimeout(t); }, [pace]);
  if (pace === 3) return null; // the picture of the sky takes over
  const high = quality.tier === "high" && !quality.small, steel = "#8f7ad6", far = "#5b4a9c", farGold = "#a9803a", gold = colors[1]!;
  // the graphics chip builds the materials in the background, and the first picture is drawn when they are ready: drawn at once, a first visit froze for a second or more
  return <Canvas frameloop={!built || rest || half ? "never" : "always"} onCreated={({ gl, scene, camera }) => { gl.domElement.addEventListener("webglcontextlost", () => setPace(3)); gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; void gl.compileAsync(scene, camera).catch(() => undefined).then(() => setBuilt(true)); }} dpr={pace === 0 ? quality.dpr : pace === 1 ? 0.75 : 0.5} camera={{ position: [0, 0, 9], fov: quality.small ? 68 : 52, near: 0.1, far: 110 }} gl={{ antialias: high, powerPreference: "high-performance" }} eventSource={document.body} eventPrefix="client" style={{ pointerEvents: "none" }} fallback={null}>
    <fog attach="fog" args={[colors[0]!, 14, 52]} /><ambientLight intensity={0.85} color="#a99cff" /><directionalLight position={[6, 9, 8]} intensity={2.4} color="#ffdf9e" /><directionalLight position={[-8, -4, -6]} intensity={1.4} color={colors[3]} />
    <PaceKeeper pace={pace} page={page} half={half && built} rest={rest} onPace={setPace} /><Rig motion={quality.motion} /><Nebula colors={colors} detail={high ? 5 : 3} /><Stars key={`stars-${high}`} count={Math.round((high ? 2600 : 1100) * (0.35 + quality.particles))} />
    {quality.on("particles") && <Sparkles key={`dots-${quality.particles}`} count={Math.round(90 * quality.particles)} scale={[16, 9, 60]} position={[0, 0, -20]} size={high ? 4 : 2.5} speed={0.35 * quality.motion} color={gold} opacity={0.75} />}
    <Hush color={colors[0]!} /><Portal z={-15} r={3.4} map={chakra} turn={-0.07} /><Portal z={-30} r={3.8} map={chakra} turn={0.06} /><Portal z={-51} r={4.6} map={chakra} turn={-0.04} />
    <Landmark kind="floodlight" position={[-13.2, -4.6, -16]} rotation={[0.04, 0.45, 0.05]} scale={1.3} steel={far} gold={farGold} /><Landmark kind="mic" position={[13.4, -4.4, -16]} rotation={[0, -0.4, 0]} scale={1.4} steel={far} gold={farGold} />
    <Landmark kind="dhol" position={[-7, 0, -23]} rotation={[0.2, 0.6, 0.2]} scale={1.5} steel={steel} gold={gold} />{high && <><Landmark kind="trophy" position={[7.4, -2.6, -33]} rotation={[0, -0.4, -0.06]} scale={1.9} steel={steel} gold={gold} /><Landmark kind="floodlight" position={[-9, -3, -43]} rotation={[0, 0.5, 0.06]} scale={1.2} steel={steel} gold={gold} /></>}
    <Artefact kind="trophy" position={[7.2, 3.4, -13]} scale={0.6} colors={colors} /><Artefact kind="ball" position={[-3.8, -1.7, -8]} scale={1} colors={colors} /><Artefact kind="chakra" position={[3.6, 1, -20]} scale={1.1} colors={colors} map={chakra} /><Artefact kind="trophy" position={[-3.4, 0.6, -36]} colors={colors} /><Artefact kind="ball" position={[3, -1.4, -44]} scale={1.2} colors={colors} />
    <Beam position={[-5, 5, -13]} rot={0.35} color={gold} /><Beam position={[5.5, 5, -26]} rot={-0.3} color={colors[2]!} /><Beam position={[-4, 6, -40]} rot={0.25} color={colors[3]!} />
  </Canvas>;
}
