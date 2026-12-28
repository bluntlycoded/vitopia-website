"use client";
import { useEffect, type ComponentProps } from "react";
import "./Stage";   // the type of window.__vx

/** Resolves when the site around the frame is ready to be talked to (Stage.tsx sets window.__vx); after 30 seconds the page starts without it. */
const siteReady = () => new Promise<void>((done) => {
  const from = performance.now();
  const look = () => {
    let ready = true; try { ready = !!window.parent.__vx; } catch { /* another origin: nothing to wait for */ }
    if (ready || performance.now() - from > 30000) done(); else setTimeout(look, 25);
  };
  look();
});

/** Starts the home page's script once React has taken over the page, so the two never fight over it. It runs once per page load. */
export function Boot({ src, home = "/" }: { src: string; home?: string }) {
  useEffect(() => {
    if (window.parent === window) { location.replace(home + location.hash); return; }   // opened on its own: the site's home page holds it
    if (document.documentElement.dataset.vxBoot) { location.reload(); return; }
    // the script looks for the site once, as it starts: started earlier it opens links inside the frame and plays a second song
    void siteReady().then(() => import(/* webpackIgnore: true */ /* turbopackIgnore: true */ src)).catch((e) => {
      console.warn("The home page script did not load", e); document.documentElement.classList.remove("intro-on"); // the page itself still reads and scrolls
    });
  }, [src, home]);
  return null;
}

/** Our sections inside that page: their links open in the site around the frame, so the song and the menus stay put. */
export function Ours(props: ComponentProps<"div">) {
  return <div {...props} onClickCapture={(e) => {
    const a = (e.target as Element).closest?.("a"); if (!a || a.target || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || u.pathname === location.pathname) return;
    e.preventDefault(); e.stopPropagation();
    if (u.pathname === "/" && window.parent !== window) { document.getElementById("totop")?.click(); return; }   // the logo at the foot: this is the home page already, so back to its top
    const site = window.parent !== window ? window.parent.__vx : undefined; if (site) site.go(u.pathname + u.search + u.hash); else location.assign(u.href);
  }} />;
}
