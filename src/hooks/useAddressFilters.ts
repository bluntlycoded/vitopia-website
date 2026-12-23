"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useOptimistic, useRef, useTransition } from "react";

/**
 * Filters kept in the address. The address only changes once the new list has arrived, which takes seconds on a slow phone, so
 * until then the boxes show what was asked for, and a second choice adds to the first instead of replacing it.
 */
export function useAddressFilters() {
  const router = useRouter(), path = usePathname(), params = useSearchParams();
  const [pending, start] = useTransition();
  const [asked, ask] = useOptimistic(params.toString());
  const latest = useRef(asked);
  useEffect(() => { latest.current = asked; }, [asked]);
  function change(edit: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(latest.current);
    edit(next);
    const query = latest.current = next.toString();
    start(() => { ask(query); router.replace(query ? `${path}?${query}` : path, { scroll: false }); });
  }
  return {
    pending, params: new URLSearchParams(asked),
    set: (key: string, value: string, without?: string) => change((n) => { if (value) n.set(key, value); else n.delete(key); if (without) n.delete(without); }),
    clear: () => change((n) => [...n.keys()].forEach((k) => n.delete(k))),
  };
}
