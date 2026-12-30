"use client";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";

interface Shot { src: string; alt: string; caption: string; detail: string }
/** A set of photographs that open large on the page itself. Each one inside is a link to its large file, marked data-shot, so it still opens where this script does not run. */
export function Lightbox({ children }: { children: ReactNode }) {
  const set = useRef<HTMLDivElement>(null), box = useRef<HTMLDialogElement>(null), from = useRef<HTMLElement | null>(null);
  const [shots, setShots] = useState<Shot[]>([]), [at, setAt] = useState(0), now = shots[at], many = shots.length > 1;
  useEffect(() => { if (shots.length && !box.current?.open) box.current?.showModal(); }, [shots]);
  const open = (e: MouseEvent) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>("a[data-shot]"); if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); from.current = a; const all = [...set.current!.querySelectorAll<HTMLAnchorElement>("a[data-shot]")];
    setAt(all.indexOf(a)); setShots(all.map((x) => { const cap = x.closest("figure")?.querySelector("figcaption"); return { src: x.href, alt: x.querySelector("img")?.alt ?? "", caption: cap?.querySelector("b")?.textContent ?? "", detail: cap?.querySelector("span")?.textContent ?? "" }; }));
  };
  const move = (by: number) => setAt((i) => (i + by + shots.length) % shots.length), shut = () => box.current?.close();
  return <div className="lb-set" ref={set} onClick={open}>{children}
    {now && <dialog ref={box} className="lb" aria-label="Photograph" data-lenis-prevent onClose={() => { setShots([]); from.current?.focus({ preventScroll: true }); }}
      onKeyDown={(e) => { if (many && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { e.preventDefault(); move(e.key === "ArrowRight" ? 1 : -1); } }}
      onClick={(e) => { e.stopPropagation(); if (!(e.target as Element).closest("img, figcaption, button")) shut(); }}>
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={now.src} src={now.src} alt={now.alt} />
        <figcaption aria-live="polite">{now.caption}<small>{[now.detail, many && `${at + 1} of ${shots.length}`].filter(Boolean).join(" · ")}</small></figcaption></figure>
      {many && <><button type="button" className="lb-prev" aria-label="Previous photograph" onClick={() => move(-1)}><ChevronLeft size={26} aria-hidden /></button><button type="button" className="lb-next" aria-label="Next photograph" onClick={() => move(1)}><ChevronRight size={26} aria-hidden /></button></>}
      <button type="button" className="lb-shut" aria-label="Close the photograph" onClick={shut}><X size={24} aria-hidden /></button>
    </dialog>}
  </div>;
}
