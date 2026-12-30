"use client";
import { useEffect, useState, type ReactNode } from "react";

/** One year at a time: a button for each, and the year's own section below. Every year is in the page, so a link to an artist (#name) opens the year they played. */
export function YearPicker({ years }: { years: { id: string; year: number; name: string; body: ReactNode }[] }) {
  const [open, setOpen] = useState(years[0]?.id);
  useEffect(() => {
    const follow = () => {
      let at: HTMLElement | null = null; try { at = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { /* not an address of ours */ }
      const year = at?.closest<HTMLElement>("[data-year]")?.dataset.year; if (!at || !year) return;
      setOpen(year); requestAnimationFrame(() => at.scrollIntoView({ block: at.dataset.year ? "start" : "center" }));
    };
    follow(); addEventListener("hashchange", follow); return () => removeEventListener("hashchange", follow);
  }, []);
  return <>
    {years.length > 1 && <fieldset className="chips year-chips"><legend className="sr-only">Year</legend>{years.map((y) => <button key={y.id} type="button" aria-pressed={y.id === open} onClick={() => setOpen(y.id)}>{y.year}</button>)}</fieldset>}
    {years.map((y) => <section key={y.id} id={y.id} data-year={y.id} className="year-block" hidden={y.id !== open}><h2>{y.name}</h2>{y.body}</section>)}
  </>;
}
