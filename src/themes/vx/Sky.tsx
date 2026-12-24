"use client";
import { useSyncExternalStore } from "react";
import { SceneSlot } from "@/components/effects/SceneSlot";
import { useSitePath } from "@/components/shared/SiteContext";

// data-vx-ready is set on <html> by the home page's frame (OPENING in Home.tsx): at the opening's welcome screen, or at once without an opening
let ready = false;
const watch = (f: () => void) => { const o = new MutationObserver(f); o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-vx-ready"] }); return () => o.disconnect(); };

/** Maya's sky: a drifting picture of it, there on every device from the first moment, and the 3D one over it where that can run. On the home page the 3D waits for the opening, which covers it, so the two do not slow each other down. */
export function Sky({ colors, framed }: { colors: string[]; framed: boolean }) {
  const waits = useSitePath() === "/" && framed;
  const go = useSyncExternalStore(watch, () => (ready ||= !waits || "vxReady" in document.documentElement.dataset), () => false);
  return <><div className="my-still" aria-hidden />{go && <SceneSlot colors={colors} />}</>;
}
