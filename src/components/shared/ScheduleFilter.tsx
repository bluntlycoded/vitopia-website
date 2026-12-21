"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition, type ReactNode } from "react";

export function ScheduleFilter({ days, kinds, editions, children }: { days: { value: string; label: string }[]; kinds: { value: string; label: string }[]; editions: { value: string; label: string }[]; children: ReactNode }) {
  const router = useRouter(), path = usePathname(), params = useSearchParams();
  const [pending, start] = useTransition();
  const go = (key: string, value: string) => {
    const n = new URLSearchParams(params);
    if (value) n.set(key, value); else n.delete(key);
    if (key === "edition") n.delete("day");
    start(() => router.replace(n.size ? `${path}?${n}` : path, { scroll: false }));
  };
  const chips = (key: string, legend: string, options: { value: string; label: string }[], all?: string) => options.length > 1 && (
    <fieldset className="chips"><legend>{legend}</legend>
      {(all ? [{ value: "", label: all }, ...options] : options).map((o) => (
        <button key={o.value} type="button" aria-pressed={(params.get(key) ?? (all ? "" : options[0]!.value)) === o.value} onClick={() => go(key, o.value)}>{o.label}</button>
      ))}
    </fieldset>
  );
  return <>
    <div className="filters filters-chips">{chips("edition", "Edition", editions)}{chips("day", "Day", days, "All days")}{chips("kind", "Show", kinds, "Everything")}</div>
    <div className="results" data-pending={pending || undefined} aria-busy={pending}>{children}</div>
  </>;
}
