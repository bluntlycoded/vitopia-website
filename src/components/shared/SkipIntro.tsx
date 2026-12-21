"use client";
import { useEffect, useState } from "react";
export function SkipIntro() {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const end = () => { document.documentElement.classList.add("intro-seen"); setGone(true); };
    const timer = setTimeout(end, 5600);
    window.addEventListener("keydown", end, { once: true });
    window.addEventListener("pointerdown", end, { once: true });
    window.addEventListener("wheel", end, { once: true, passive: true });
    return () => { clearTimeout(timer); window.removeEventListener("keydown", end); window.removeEventListener("pointerdown", end); window.removeEventListener("wheel", end); };
  }, []);
  return gone ? null : <button type="button" className="intro-skip">Skip intro</button>;
}
