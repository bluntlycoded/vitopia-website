"use client";
import { useSyncExternalStore } from "react";
import { SceneSlot } from "@/components/effects/SceneSlot";
import { useSitePath } from "@/components/shared/SiteContext";

// data-vx-ready is set on <html> by the home page's frame (OPENING in Home.tsx): at the opening's welcome screen, or at once without an opening
let ready = false;
const watch = (f: () => void) => { const o = new MutationObserver(f); o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-vx-ready"] }); return () => o.disconnect(); };

/** Maya's 3D sky. On the home page it waits for the opening, which covers it, so the two do not slow each other down. */
export function Sky({ colors, framed }: { colors: string[]; framed: boolean }) {
  const waits = useSitePath() === "/" && framed;
  const go = useSyncExternalStore(watch, () => (ready ||= !waits || "vxReady" in document.documentElement.dataset), () => false);
  return go ? <SceneSlot colors={colors} /> : null;
}
