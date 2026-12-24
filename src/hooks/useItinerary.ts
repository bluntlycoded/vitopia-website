"use client";
import { useCallback, useSyncExternalStore } from "react";

const KEY = "vitopia:itinerary";
const EMPTY: string[] = [];
let raw: string | null = null, value: string[] = EMPTY;
const listeners = new Set<() => void>();
function read(): string[] {
  let next: string | null = null;
  try { next = localStorage.getItem(KEY); } catch { return value; }
  if (next !== raw) {
    raw = next;
    try { const v: unknown = JSON.parse(next ?? "[]"); value = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : EMPTY; } catch { value = EMPTY; }
  }
  return value;
}
function write(next: string[]) {
  const s = JSON.stringify(next);
  try { localStorage.setItem(KEY, s); } catch { raw = s; value = next; } // private mode: keep it for this visit
  listeners.forEach((l) => l());
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) cb(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}
/** Saved event slugs, kept on this device only. */
export function useItinerary() {
  const saved = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((slug: string) => { const now = read(); write(now.includes(slug) ? now.filter((s) => s !== slug) : [...now, slug]); }, []);
  const addAll = useCallback((slugs: string[]) => write([...new Set([...read(), ...slugs])]), []);
  const ready = useSyncExternalStore(subscribe, () => true, () => false); // false until this device's list has been read
  return { saved, ready, toggle, addAll, clear: useCallback(() => write([]), []) };
}
