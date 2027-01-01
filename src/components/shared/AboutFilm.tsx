"use client";
import { file } from "@/lib/files";
import { useEffect, useRef, useState } from "react";
import { song } from "@/themes/vx/Stage";

const HOST = "https://www.youtube-nocookie.com";
/**
 * The aftermovie on the About page: a photograph with a play button. YouTube is asked for nothing until it is pressed.
 * The VITopia song rests while the film is on, and carries on when it ends or the visitor leaves the page.
 */
export function AboutFilm({ id, title, length, spoken }: { id: string; title: string; length: string; spoken: string }) {
  const [on, setOn] = useState(false), frame = useRef<HTMLIFrameElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!on) return;
    song.film(true); frame.current?.focus();
    const heard = (e: MessageEvent) => {
      if (e.origin !== HOST || e.source !== frame.current?.contentWindow) return;
      try { const m = JSON.parse(String(e.data)) as { event?: string; info?: number | { playerState?: number } | null }, now = m.event === "onStateChange" ? m.info : typeof m.info === "object" ? m.info?.playerState : undefined; if (now === 0) { setOn(false); requestAnimationFrame(() => button.current?.focus({ preventScroll: true })); } } catch { /* not one of the player's messages */ }
    };
    addEventListener("message", heard); return () => { removeEventListener("message", heard); song.film(false); };
  }, [on]);
  return <div className="abv-film">{on
    ? <iframe ref={frame} src={`${HOST}/embed/${id}?autoplay=1&rel=0&playsinline=1&enablejsapi=1`} title={title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
        onLoad={() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), HOST)} />
    : <button ref={button} type="button" onClick={() => setOn(true)} aria-label={`Play the ${title}, ${spoken}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={file("/art/past26/7060.webp")} srcSet={`${file("/art/past26/7060_s.webp")} 520w, ${file("/art/past26/7060_l.webp")} 800w, ${file("/art/past26/7060.webp")} 1440w`} sizes="(max-width: 900px) 92vw, 560px" alt="" width={1440} height={960} fetchPriority="high" />
        <i aria-hidden><svg viewBox="0 0 24 24"><path d="M8 5.200v13.600L19 12Z" /></svg></i><span aria-hidden>{title} ({length})</span></button>}</div>;
}
