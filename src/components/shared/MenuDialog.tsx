"use client";
import { Menu, X } from "lucide-react";
import { useCallback, useEffect, useRef, type ReactNode } from "react";
import { useSitePath } from "./SiteContext";

/** Full navigation. A native modal dialog gives focus trapping, Escape and inert background; each theme only styles it. */
export function MenuDialog({ children, label = "Menu", icon, decoration }: { children: ReactNode; label?: string; icon?: ReactNode; decoration?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const path = useSitePath();
  // it leaves the way it came: the theme's closing motion runs first (data-closing), and with none, or with reduced motion, it closes at once
  const shut = useCallback(() => {
    const d = ref.current; if (!d?.open || d.dataset.closing !== undefined) return; d.dataset.closing = "";
    const done = () => { delete d.dataset.closing; d.close(); }, moves = matchMedia("(prefers-reduced-motion: reduce)").matches ? [] : d.getAnimations({ subtree: true }).filter((a) => a.effect?.getComputedTiming().endTime !== Infinity);
    if (moves.length) void Promise.race([Promise.allSettled(moves.map((a) => a.finished)), new Promise((r) => setTimeout(r, 900))]).then(done); else done();
  }, []);
  // closes after going to another page, not when the page itself starts: a tap during a slow start used to open the menu and shut it again
  const at = useRef(path);
  useEffect(() => { if (at.current !== path) { at.current = path; shut(); } }, [path, shut]);
  return (
    <>
      <button type="button" className="menu-btn" aria-haspopup="dialog" onClick={() => ref.current?.showModal()}>{icon ?? <Menu size={22} aria-hidden />}<span>{label}</span></button>
      <dialog ref={ref} className="menu" aria-label="Site navigation" data-lenis-prevent onCancel={(e) => { e.preventDefault(); shut(); }} onClick={(e) => { if (e.target === ref.current || (e.target as HTMLElement).closest("a, [data-close-menu]")) shut(); }}>
        {decoration && <div className="menu-deco" aria-hidden>{decoration}</div>}
        <button type="button" className="menu-close" onClick={shut}><X size={24} aria-hidden /><span>Close</span></button>
        <div className="menu-body">{children}</div>
      </dialog>
    </>
  );
}
