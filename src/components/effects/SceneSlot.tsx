"use client";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { Component, useEffect, useState, type ComponentType, type ReactNode } from "react";
import { useSite } from "@/components/shared/SiteContext";
import type { ThemeSlug } from "@/lib/theme/definitions";
import { Motes } from "./Motes";
import { useQuality } from "./quality";

export interface SceneProps { variant: "hero" | "page"; quality: ReturnType<typeof useQuality>; colors: string[] }
const EMBERS = ["#FFD773", "#FFB347", "#FFF1C9"];
// Each scene is its own chunk. Only the active theme's chunk is ever requested.
const SCENES: Record<ThemeSlug, ComponentType<SceneProps>> = {
  rangverse: dynamic(() => import("@/themes/rangverse/Scene"), { ssr: false }),
  navarasa: dynamic(() => import("@/themes/navarasa/Scene"), { ssr: false }),
  maya: dynamic(() => import("@/themes/maya/Scene"), { ssr: false }),
};
/** A lost context or a shader the driver rejects falls back to the CSS background underneath. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}
/**
 * On Maya's home page the first screen draws a scene of its own that covers this one, after an opening with a drone and a film. Setting this one up takes
 * a phone up to a second, so it waits for a calm moment: the opening over and the first screen drawn for a while, or the visitor scrolling down to it.
 */
function useTurn(wait: boolean) {
  const [free, setFree] = useState(false);
  useEffect(() => {
    if (!wait || free) return; let calm = 0; const from = performance.now();
    const id = setInterval(() => {
      let up = true; try { const names = document.querySelector<HTMLIFrameElement>("iframe.vx-frame")?.contentDocument?.documentElement.classList; up = !!names && (names.contains("live") || names.contains("flat")) && !names.contains("intro-on"); } catch { /* not ours to read: go ahead */ }
      calm = up ? calm + 1 : 0;
      if (calm > 7 || ((window as Window & { __vxScroll?: number }).__vxScroll ?? 0) > 40 || performance.now() - from > 60_000) setFree(true);
    }, 250);
    return () => clearInterval(id);
  }, [wait, free]);
  return free || !wait;
}
export function SceneSlot({ variant = "hero", colors }: { variant?: "hero" | "page"; colors: string[] }) {
  const { theme } = useSite();
  const quality = useQuality();
  const Scene = SCENES[theme], turn = useTurn(usePathname() === "/" && theme === "maya");
  return (
    <div className="scene" aria-hidden data-scene={quality.on("scene") ? "webgl" : "fallback"}>
      {quality.on("scene") && turn && <SceneBoundary><Scene variant={variant} quality={quality} colors={colors} /></SceneBoundary>}
      {quality.on("particles") && theme !== "maya" && <Motes density={quality.particles} speed={quality.motion} kind={theme === "rangverse" ? "drops" : "embers"} colors={theme === "rangverse" ? colors : EMBERS} />}
    </div>
  );
}
