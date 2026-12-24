"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSitePath } from "./SiteContext";

/** Another page was asked for: a thin gold line runs along the top until it is there, so a tap on a slow connection is seen to have worked. */
let late = 0;
export const going = (on: boolean) => { clearTimeout(late); document.documentElement.toggleAttribute("data-going", on); if (on) late = window.setTimeout(() => going(false), 12_000); };

/**
 * A phone that loses its connection keeps the page it is on: without this, the next tap swaps the whole site for the
 * browser's own error page. The page asked for opens by itself once the connection is back. A second tap on the same
 * link goes through, in case the browser is wrong about being offline.
 */
export function Offline() {
  const router = useRouter(), path = useSitePath(), [say, setSay] = useState(""), asked = useRef("");
  useEffect(() => going(false), [path]);
  useEffect(() => {
    let t = 0;
    const show = (m: string, ms = 0) => { clearTimeout(t); setSay(m); if (ms) t = window.setTimeout(() => setSay(""), ms); };
    const tap = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a");
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || !a?.href || a.target || a.hasAttribute("download") || a.origin !== location.origin || a.pathname === location.pathname) return;
      if (navigator.onLine || a.href === asked.current) return going(true);
      e.preventDefault(); e.stopPropagation(); asked.current = a.href; show("You are offline. This page opens when the connection is back.");
    };
    const back = () => { const to = asked.current; asked.current = ""; if (!to) return; show("Back online.", 1800); const u = new URL(to); router.push(u.pathname + u.search + u.hash); };
    window.addEventListener("click", tap, true); window.addEventListener("online", back);
    return () => { clearTimeout(t); window.removeEventListener("click", tap, true); window.removeEventListener("online", back); };
  }, [router]);
  return <p className="offline" role="status">{say}</p>;
}
