"use client";
import { useEffect, useLayoutEffect, useMemo, type ReactNode } from "react";
import { SceneSlot } from "@/components/effects/SceneSlot";
import { useSitePath } from "@/components/shared/SiteContext";
import { rasaForPath } from "@/lib/navigation";
import type { Rasa } from "@/types/content";
import { rasa as def } from "./rasas";
import { setRasa, useRasa } from "./store";

/** Holds the cloth behind the whole site and re-dyes it to match the rasa on stage. */
export function Stage({ children }: { children: ReactNode }) {
  const path = useSitePath();
  const initial = rasaForPath(path);
  const now = useRasa(initial);
  useLayoutEffect(() => { setRasa(rasaForPath(path)); }, [path]);
  useEffect(() => {
    const acts = document.querySelectorAll<HTMLElement>("[data-act]");
    if (!acts.length) return;
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setRasa((e.target as HTMLElement).dataset.act as Rasa); }, { rootMargin: "-50% 0px -49% 0px" });
    acts.forEach((a) => io.observe(a));
    return () => io.disconnect();
  }, [path]);
  const d = def(now);
  const colors = useMemo(() => [d.cloth, d.shade], [d]);
  return <div className="nr-stage" data-rasa={now} style={{ "--cloth": d.cloth, "--shade": d.shade, "--ri": d.ink } as React.CSSProperties}><div className="nr-cloth"><SceneSlot colors={colors} /></div>{children}</div>;
}
