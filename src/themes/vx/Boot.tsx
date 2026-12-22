"use client";
import { useEffect, type ComponentProps } from "react";
import "./Stage";   // the type of window.__vx

/** Starts the home page's script once React has taken over the page, so the two never fight over it. It runs once per page load. */
export function Boot({ src, home = "/" }: { src: string; home?: string }) {
  useEffect(() => {
    if (window.parent === window) { location.replace(home + location.hash); return; }   // opened on its own: the site's home page holds it
    if (document.documentElement.dataset.vxBoot) { location.reload(); return; }
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ src).catch((e) => console.warn("The home page script did not load", e));
  }, [src, home]);
  return null;
}

/** Our sections inside that page: their links open in the site around the frame, so the song and the menus stay put. */
export function Ours(props: ComponentProps<"div">) {
  return <div {...props} onClickCapture={(e) => {
    const a = (e.target as Element).closest?.("a"); if (!a || a.target || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || u.pathname === location.pathname) return;
    e.preventDefault(); e.stopPropagation();
    const site = window.parent !== window ? window.parent.__vx : undefined; if (site) site.go(u.pathname + u.search + u.hash); else location.assign(u.href);
  }} />;
}
