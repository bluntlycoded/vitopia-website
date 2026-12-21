"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { Color, Vector2, type ShaderMaterial } from "three";
import type { SceneProps } from "./SceneSlot";

const VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
interface PlaneProps { fragment: string; colors: string[]; motion: number; pointer: boolean; detail: number }

function Plane({ fragment, colors, motion, pointer, detail }: PlaneProps) {
  const mat = useRef<ShaderMaterial>(null);
  const { size, gl } = useThree();
  const target = useRef(new Vector2(0.5, 0.5));
  const goal = useRef(colors.map((c) => new Color(c)));
  const [uniforms] = useState(() => ({
    uTime: { value: 0 }, uRes: { value: new Vector2(1, 1) }, uMouse: { value: new Vector2(0.5, 0.5) }, uDetail: { value: detail },
    uC: { value: colors.map((c) => new Color(c)) },
  }));
  useEffect(() => { goal.current = colors.map((c) => new Color(c)); }, [colors]);
  useEffect(() => {
    if (!pointer) return;
    const move = (e: PointerEvent) => { const r = gl.domElement.getBoundingClientRect(); target.current.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height); };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [gl, pointer]);
  useFrame((_, dt) => {
    const u = mat.current?.uniforms;
    if (!u) return;
    const d = Math.min(dt, 0.05);
    u.uTime!.value += d * (0.25 + motion * 0.75);
    (u.uRes!.value as Vector2).set(size.width, size.height);
    (u.uMouse!.value as Vector2).lerp(target.current, 1 - Math.exp(-4 * d));
    (u.uC!.value as Color[]).forEach((c, i) => { const g = goal.current[i]; if (g) c.lerp(g, 1 - Math.exp(-2.2 * d)); });
  });
  return <mesh frustumCulled={false}><planeGeometry args={[2, 2]} /><shaderMaterial ref={mat} vertexShader={VERT} fragmentShader={fragment} uniforms={uniforms} depthTest={false} depthWrite={false} /></mesh>;
}
/** One full-bleed fragment shader. Rendering stops whenever the canvas is off screen or the tab is hidden. */
export function ShaderCanvas({ fragment, quality, colors, fixed = false }: Pick<SceneProps, "quality" | "colors"> & { fragment: string; fixed?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (fixed || !box.current) return;
    const io = new IntersectionObserver(([e]) => setVisible(!!e?.isIntersecting));
    io.observe(box.current);
    return () => io.disconnect();
  }, [fixed]);
  const detail = quality.tier === "high" ? 5 : 3;
  const palette = useMemo(() => colors, [colors]);
  return (
    <div ref={box} className="scene-fill">
      <Canvas frameloop={visible ? "always" : "never"} dpr={quality.dpr} gl={{ antialias: false, alpha: false, powerPreference: "low-power" }} style={{ pointerEvents: "none" }}>
        <Plane fragment={fragment} colors={palette} motion={quality.motion} pointer={!quality.coarse} detail={detail} />
      </Canvas>
    </div>
  );
}
