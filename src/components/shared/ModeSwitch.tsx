"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { LIGHT_BG, MODE_KEY } from "@/lib/theme/mode";

const root = () => document.documentElement;
const watch = (f: () => void) => { const o = new MutationObserver(f); o.observe(root(), { attributes: true, attributeFilter: ["data-mode"] }); return () => o.disconnect(); };
function apply(light: boolean, dark: string) {
  const r = root(); r.dataset.mode = light ? "light" : "dark"; r.classList.toggle("light", light);
  document.querySelector("meta[name=theme-color]")?.setAttribute("content", light ? LIGHT_BG : dark);
}

/** Dark or light, remembered on this device. The home page's frame and other tabs hear of it through the browser's storage event. */
export function ModeSwitch({ dark }: { dark: string }) {
  const light = useSyncExternalStore(watch, () => root().dataset.mode === "light", () => false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    // the "not found" page is drawn anew in the browser, where the script that runs before painting (MODE_BOOT) does not: read the choice again
    let kept = root().dataset.mode === "light"; try { kept = localStorage.getItem(MODE_KEY) === "light"; } catch { /* storage blocked */ }
    if (kept) apply(true, dark);
    const heard = (e: StorageEvent) => { if (e.key === MODE_KEY) apply(e.newValue === "light", dark); };
    addEventListener("storage", heard); return () => removeEventListener("storage", heard);
  }, [dark]);
  return <button type="button" className="mode-switch" role="switch" aria-checked={light} aria-label="Light mode" title={light ? "Switch to dark mode" : "Switch to light mode"}
    onClick={() => { root().classList.add("theming"); clearTimeout(timer.current); timer.current = window.setTimeout(() => root().classList.remove("theming"), 450); apply(!light, dark); try { localStorage.setItem(MODE_KEY, light ? "dark" : "light"); } catch { /* storage blocked: this page only */ } }}><i /></button>;
}
