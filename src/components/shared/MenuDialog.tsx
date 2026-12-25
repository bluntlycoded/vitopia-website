"use client";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useSitePath } from "./SiteContext";

/** Full navigation. A native modal dialog gives focus trapping, Escape and inert background; each theme only styles it. */
export function MenuDialog({ children, label = "Menu", decoration }: { children: ReactNode; label?: string; decoration?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const path = useSitePath();
  // closes after going to another page, not when the page itself starts: a tap during a slow start used to open the menu and shut it again
  const at = useRef(path);
  useEffect(() => { if (at.current !== path) { at.current = path; ref.current?.close(); } }, [path]);
  return (
    <>
      <button type="button" className="menu-btn" aria-haspopup="dialog" onClick={() => ref.current?.showModal()}><Menu size={22} aria-hidden /><span>{label}</span></button>
      <dialog ref={ref} className="menu" aria-label="Site navigation" data-lenis-prevent onClick={(e) => { if (e.target === ref.current || (e.target as HTMLElement).closest("a, [data-close-menu]")) ref.current?.close(); }}>
        {decoration}
        <button type="button" className="menu-close" onClick={() => ref.current?.close()}><X size={24} aria-hidden /><span>Close</span></button>
        <div className="menu-body">{children}</div>
      </dialog>
    </>
  );
}
