"use client";
import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

/** A titled group of links. On phones the title is a button and the links wait under it (phone.css); on wider screens it is a plain title with its links in view. */
export function Fold({ title, as: Tag = "nav", children }: { title: string; as?: "nav" | "section"; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <Tag className="fold" data-open={open || undefined} aria-label={title}>
    <h2><span>{title}</span><button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{title}<ChevronDown size={20} aria-hidden /></button></h2>
    <div className="fold-in">{children}</div>
  </Tag>;
}
