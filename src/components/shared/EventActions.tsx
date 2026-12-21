"use client";
import { Bookmark, BookmarkCheck, Check, Share2 } from "lucide-react";
import { useState } from "react";
import { useItinerary } from "@/hooks/useItinerary";

export function BookmarkButton({ slug, title, wide = false }: { slug: string; title: string; wide?: boolean }) {
  const { saved, toggle } = useItinerary();
  const on = saved.includes(slug);
  const Icon = on ? BookmarkCheck : Bookmark;
  return (
    <button type="button" className={wide ? "btn btn-quiet" : "icon-btn"} aria-pressed={on} onClick={() => toggle(slug)} aria-label={wide ? undefined : `${on ? "Remove" : "Save"} ${title}`}>
      <Icon size={20} aria-hidden />{wide && (on ? "Saved to itinerary" : "Save to itinerary")}
    </button>
  );
}
export function ShareButton({ title, path }: { title: string; path?: string }) {
  const [done, setDone] = useState("");
  async function share() {
    const url = path ? new URL(path, location.origin).toString() : location.href;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ title, url }); } catch { /* closed by the user */ } return; }
    try { await navigator.clipboard.writeText(url); setDone("Link copied"); } catch { setDone("Copy the address bar link instead"); }
    setTimeout(() => setDone(""), 2500);
  }
  return <button type="button" className="btn btn-quiet" onClick={share}>{done ? <Check size={18} aria-hidden /> : <Share2 size={18} aria-hidden />}<span aria-live="polite">{done || "Share"}</span></button>;
}
