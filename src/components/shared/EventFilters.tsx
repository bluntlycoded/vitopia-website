"use client";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAddressFilters } from "@/hooks/useAddressFilters";

interface Option { value: string; label: string }
/** Filters live in the URL, so any filtered view can be shared or bookmarked. Results render on the server. */
export function EventFilters({ categories, divisions = true, children, count, noun = "event" }: { categories: Option[]; divisions?: boolean; children: ReactNode; count: number; noun?: string }) {
  const { pending, params, set, clear } = useAddressFilters();
  const inUrl = params.get("q") ?? "", [q, setQ] = useState(inUrl), [last, setLast] = useState(inUrl), [typing, setTyping] = useState(false);
  // a link or the Back button changed the search: the box says what the list shows (while someone types, the box leads)
  if (inUrl !== last) { setLast(inUrl); if (!typing) setQ(inUrl); }
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const current = (k: string) => params.get(k) ?? "";
  const any = ["q", "category", "division", "type"].some((k) => params.get(k)), chosen = ["category", "division", "type"].filter((k) => params.get(k)).length;
  // phones only: the boxes wait behind a button, so the events themselves reach the first screen (shared.css)
  const [open, setOpen] = useState(chosen > 0);
  const select = (key: string, label: string, options: Option[]) => (
    <label className="filter-select"><span>{label}</span>
      <select value={current(key)} onChange={(e) => set(key, e.target.value)}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
    </label>
  );
  return (
    <>
      <form className="filters filters-fold" data-open={open || undefined} role="search" onSubmit={(e) => { e.preventDefault(); clearTimeout(timer.current); set("q", q.trim()); }}>
        <label className="filter-search"><span>Search</span>
          <span className="field"><Search size={18} aria-hidden />
            <input type="search" value={q} placeholder={`Find an ${noun}`} maxLength={80} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} onChange={(e) => { const v = e.target.value; setQ(v); clearTimeout(timer.current); timer.current = window.setTimeout(() => set("q", v.trim()), 300); }} />
          </span>
        </label>
        <button type="button" className="filter-more" aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal size={18} aria-hidden />Filters{chosen > 0 && <b>{chosen}<span className="sr-only"> chosen</span></b>}</button>
        {categories.length > 1 && select("category", "Category", [{ value: "", label: "All categories" }, ...categories])}
        {divisions && select("division", "Division", [{ value: "", label: "Everyone" }, { value: "men", label: "Men" }, { value: "women", label: "Women" }])}
        {select("type", "Entry", [{ value: "", label: "Solo and team" }, { value: "solo", label: "Solo" }, { value: "team", label: "Team" }])}
        <p className="filter-count" aria-live="polite">{count} {count === 1 ? noun : `${noun}s`}
          {any && <button type="button" onClick={() => { clearTimeout(timer.current); setQ(""); clear(); }}><X size={16} aria-hidden /> Clear filters</button>}
        </p>
      </form>
      <div className="results" data-pending={pending || undefined} aria-busy={pending}><h2 className="sr-only">Results</h2>{children}</div>
    </>
  );
}
