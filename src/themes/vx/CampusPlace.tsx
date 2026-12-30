"use client";
import { useEffect, useState } from "react";
import { whole } from "@/components/shared/words";

/** The line about the place picked in the 3D map. The map is in a frame and says which button was pressed (main.js of the home page); the words stand here, under it, so nothing lies over the picture.
 *  It also says when someone starts to walk the campus: the frame then fills the screen, and the phone's back button ends the walk. */
export function CampusPlace({ places }: { places: Record<string, string> }) {
  const [at, setAt] = useState("overview");
  useEffect(() => {
    const root = document.documentElement, frame = document.querySelector<HTMLIFrameElement>(".vx-campus iframe"); let walking = false, top = 0;
    const show = (on: boolean) => { if (on === walking) return; walking = on; if (on) top = scrollY; root.classList.toggle("vx-walking", on); if (!on) scrollTo({ top, behavior: "instant" }); };
    const hear = (e: MessageEvent) => {
      const d = e.origin === location.origin ? (e.data as { vxPlace?: unknown; vxWalk?: unknown } | null) : null; if (!d) return;
      if (typeof d.vxPlace === "string" && Object.hasOwn(places, d.vxPlace)) setAt(d.vxPlace);
      if (d.vxWalk === true && !walking) { show(true); history.pushState({ ...history.state, vxWalk: true }, ""); }
      if (d.vxWalk === false && walking) { show(false); if (history.state?.vxWalk) history.back(); }
    };
    const back = () => { if (walking && !history.state?.vxWalk) { show(false); frame?.contentWindow?.postMessage({ vxWalk: false }, location.origin); } };
    // Escape ends the walk also when the keyboard is on this page and not in the map
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && walking) { e.preventDefault(); frame?.contentWindow?.postMessage({ vxWalk: false }, location.origin); } };
    addEventListener("message", hear); addEventListener("popstate", back); addEventListener("keydown", esc);
    return () => { removeEventListener("message", hear); removeEventListener("popstate", back); removeEventListener("keydown", esc); show(false); };
  }, [places]);
  return <p className="vx-place" aria-live="polite">{whole(places[at])}</p>;
}
