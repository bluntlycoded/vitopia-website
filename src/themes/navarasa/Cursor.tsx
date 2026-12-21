"use client";
import { useEffect, useRef } from "react";
/** A lamp carried through the dark: one soft pool of light, moved with a transform. */
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0, x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y;
    const loop = () => { x += (tx - x) * 0.14; y += (ty - y) * 0.14; if (ref.current) ref.current.style.transform = `translate3d(${x}px,${y}px,0)`; raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0; };
    const move = (e: PointerEvent) => { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(loop); };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", move); };
  }, []);
  return <div ref={ref} className="nr-lamp" aria-hidden />;
}
