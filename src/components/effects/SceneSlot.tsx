"use client";
import dynamic from "next/dynamic";
import { Component, type ComponentType, type ReactNode } from "react";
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
export function SceneSlot({ variant = "hero", colors }: { variant?: "hero" | "page"; colors: string[] }) {
  const { theme } = useSite();
  const quality = useQuality();
  const Scene = SCENES[theme];
  return (
    <div className="scene" aria-hidden data-scene={quality.on("scene") ? "webgl" : "fallback"}>
      {quality.on("scene") && <SceneBoundary><Scene variant={variant} quality={quality} colors={colors} /></SceneBoundary>}
      {quality.on("particles") && theme !== "maya" && <Motes density={quality.particles} speed={quality.motion} kind={theme === "rangverse" ? "drops" : "embers"} colors={theme === "rangverse" ? colors : EMBERS} />}
    </div>
  );
}
