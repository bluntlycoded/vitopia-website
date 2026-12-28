"use client";
import { useSyncExternalStore } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useSite } from "@/components/shared/SiteContext";
import { gpu, gpuReady, onGpu } from "@/lib/gpu";
import type { Effect } from "@/lib/theme/definitions";

const hasWebgl = () => gpuReady() && gpu() !== "none"; // without a graphics chip the painted background is far smoother than a 3D one
/** Dashboard previews are small and there are three at once in one page, so they stand still. */
const isThumb = () => window.name === "theme-thumb";
const noop = () => () => {};
function deviceTier(): "high" | "low" {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (n.hardwareConcurrency ?? 8) <= 4 || (n.deviceMemory ?? 8) <= 4 || n.connection?.saveData || !gpuReady() || gpu() !== "fine" ? "low" : "high";
}
export interface Quality {
  ready: boolean; reduced: boolean; webgl: boolean; tier: "high" | "low"; coarse: boolean; small: boolean;
  /** Is this effect switched on by the admin and suitable for this device? */
  on: (e: Effect) => boolean;
  dpr: [number, number]; particles: number; motion: number;
}
export function useQuality(): Quality {
  const { config } = useSite();
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const prefersReduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const coarse = useMediaQuery("(pointer: coarse)");
  // a phone turned on its side is still a phone
  const small = useMediaQuery("(max-width: 767px), (pointer: coarse) and (max-height: 500px)");
  const gl = useSyncExternalStore(onGpu, hasWebgl, () => false);
  const device = useSyncExternalStore(onGpu, deviceTier, () => "low" as const);
  const thumb = useSyncExternalStore(noop, isThumb, () => false);
  const tier = config.performanceMode === "auto" ? device : config.performanceMode;
  const reduced = prefersReduced || config.animationIntensity === 0 || thumb; // three live scenes at once froze the Themes page
  const on = (e: Effect) => {
    if (!ready || !config.effects[e]) return false;
    if (e === "texture") return true;
    if (reduced) return false;
    if (e === "scene") return gl && config.backgroundMode === "scene";
    if (e === "cursor") return !coarse && tier === "high";
    return true;
  };
  return { ready, reduced, webgl: gl, tier, coarse, small, on, dpr: tier === "high" && !small ? [1, 1.5] : [0.6, 1], particles: config.particleDensity * (tier === "low" ? 0.35 : small ? 0.5 : 1), motion: config.animationIntensity };
}
