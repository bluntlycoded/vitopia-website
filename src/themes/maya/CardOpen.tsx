"use client";
import { X } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** The name on a card that holds several events. Its button covers the whole card, and opens it large with every event to choose from. */
export function CardOpen({ name, title, art, children }: { name: string; title: ReactNode; art: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState<{ host: Element; cat: string } | null>(null), box = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open) box.current?.showModal(); }, [open]);
  return <><button type="button" className="mc-open" aria-haspopup="dialog" onClick={(e) => setOpen({ host: e.currentTarget.closest("[data-theme]") ?? document.body, cat: getComputedStyle(e.currentTarget).getPropertyValue("--cat") })}>{title}</button>
    {open && createPortal(<dialog ref={box} className="mc-pop" aria-label={name} data-lenis-prevent style={{ "--cat": open.cat } as CSSProperties} onClose={() => setOpen(null)} onClick={(e) => { if (e.target === e.currentTarget || (e.target as Element).closest("a")) box.current?.close(); }}>
      <div className="mc-in"><button type="button" className="icon-btn mc-shut" aria-label="Close" onClick={() => box.current?.close()}><X size={22} aria-hidden /></button><div className="mc-art">{art}</div><div className="mc-body"><h2>{title}</h2>{children}</div></div></dialog>, open.host)}</>;
}
