"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { CulturalsIcon, HomeIcon, RegisterIcon, ScheduleIcon, ShowsIcon, SportsIcon } from "./DockIcons";
import { NavLink, SiteLink, useSitePath } from "@/components/shared/SiteContext";

const TABS = [["/sports", "Sports", SportsIcon], ["/culturals", "Culturals", CulturalsIcon], ["/pro-shows", "Pro shows", ShowsIcon], ["/schedule", "Schedule", ScheduleIcon], ["/registration", "Register", RegisterIcon]] as const;
const MIDDLE = 2;
/** Which tab leaves the bar to make room for Home: that of the open page, the middle one on a page without a tab, none (-1) on the home page. */
const placeOf = (path: string) => { if (path === "/") return -1; const i = TABS.findIndex(([h]) => path === h || path.startsWith(h + "/") || (h === "/culturals" && path === "/non-prime")); return i < 0 ? MIDDLE : i; };

/** The bar at the bottom of a phone. The tab of the open page sinks, the tabs between it and the middle move up one place, and Home rises in the middle, always in the middle: so there are always five. Back on the home page the tab returns (dock.css). */
export function Dock() {
  const target = placeOf(useSitePath()), [place, setPlace] = useState(target), left = useRef(-1e9), go = useRef(0), router = useRouter();
  // opening the home page holds the screen still for a moment, so Home sinks first and the page opens right after (it returns if the page has not come in 4 seconds)
  const home = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || !matchMedia("(max-width: 760px) and (prefers-reduced-motion: no-preference)").matches) return;
    e.preventDefault(); const href = e.currentTarget.getAttribute("href") ?? "/"; left.current = performance.now(); setPlace(-1); clearTimeout(go.current); go.current = window.setTimeout(() => router.push(href), 360);
  };
  useEffect(() => { if (target < 0) left.current = -1e9; return () => clearTimeout(go.current); }, [target]);
  // a page that has just opened keeps the browser busy, which would swallow the animation: wait for smooth frames, more of them at home, whose scenes wake a moment later (1.5 seconds at most)
  useEffect(() => {
    if (place === target) return;
    let id = 0, last = 0, calm = 0; const from = performance.now();
    const look = (t: number) => { if (target >= 0 && performance.now() - left.current < 4000) { id = requestAnimationFrame(look); return; } calm = last && t - last < 40 ? calm + 1 : 0; last = t; if (calm >= (target < 0 ? 14 : 3) || performance.now() - from > 1500) setPlace(target); else id = requestAnimationFrame(look); };
    id = requestAnimationFrame(look); return () => cancelAnimationFrame(id);
  }, [place, target]);
  return <nav className="my-dock" aria-label="Quick links" onClickCapture={() => { clearTimeout(go.current); left.current = -1e9; }}>{TABS.map(([h, l, I], i) => <div key={h} className="dock-slot" data-out={i === place || undefined} data-home={(i === MIDDLE && place >= 0) || undefined} data-move={place < 0 || i === place ? undefined : i > place && i <= MIDDLE ? "left" : i < place && i >= MIDDLE ? "right" : undefined}><NavLink href={h}><b className="dk"><I /></b><span>{l}</span></NavLink>{i === MIDDLE && <SiteLink href="/" className="dock-home" onClick={home}><i aria-hidden><HomeIcon /></i><span>Home</span></SiteLink>}</div>)}</nav>;
}
