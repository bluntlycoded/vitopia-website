"use client";
import { useEffect } from "react";
import { useSitePath } from "@/components/shared/SiteContext";
/** Dims the whole sky evenly behind reading areas, so text never needs a box of its own. The home page starts clear and dims on the way down. */
export function Veil() {
  const home = useSitePath() === "/";
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-theme="maya"]'); if (!root || !home) return;
    const read = () => root.style.setProperty("--veil", (Math.min(1, Math.max(0, scrollY / innerHeight - 0.25) / 0.6) * 0.74).toFixed(2));
    read(); addEventListener("scroll", read, { passive: true });
    return () => { removeEventListener("scroll", read); root.style.removeProperty("--veil"); };
  }, [home]);
  return null;
}
