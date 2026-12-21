"use client";
import { useSyncExternalStore } from "react";
import type { Rasa } from "@/types/content";
/** The emotion on stage. The home page changes it on scroll, other pages set it once. */
let current: Rasa = "shringara";
const subs = new Set<() => void>();
export function setRasa(r: Rasa) { if (r !== current) { current = r; subs.forEach((s) => s()); } }
export const useRasa = (server: Rasa) => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => current, () => server);
