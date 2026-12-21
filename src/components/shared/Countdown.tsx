"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";

/** How many of each unit make a full turn of its dial. */
const FULL: Record<string, number> = { days: 100, hours: 24, minutes: 60, seconds: 60 };
const split = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 }; };
/** Counts to an instant in UTC. Nothing is rendered on the server but the target, so there is no hydration mismatch. */
export function Countdown({ to, label, refreshAtZero = false }: { to: string; label: string; refreshAtZero?: boolean }) {
  const [left, setLeft] = useState<number | null>(null);
  const router = useRouter();
  useEffect(() => {
    const target = +new Date(to);
    let done = target <= Date.now();
    const tick = () => { const l = target - Date.now(); setLeft(l); if (l <= 0 && !done) { done = true; if (refreshAtZero) setTimeout(() => router.refresh(), 1500); } };
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [to, refreshAtZero, router]);
  const parts = split(left ?? 0);
  if (left !== null && left <= 0) return <p className="countdown-done">{label} has begun</p>;
  return (
    <div className="countdown" role="timer" aria-label={left === null ? label : `${label}: ${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes to go`}>
      {(Object.entries(parts) as [string, number][]).map(([unit, n]) => (
        <div key={unit} aria-hidden style={{ "--left": Math.min(1, n / FULL[unit]!) } as CSSProperties}><i key={n} /><b>{left === null ? "--" : String(n).padStart(2, "0")}</b><span>{unit}</span></div>
      ))}
    </div>
  );
}
