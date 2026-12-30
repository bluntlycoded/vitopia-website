"use client";
import { useEffect, useRef } from "react";
/**
 * Photographs that are only to be looked at: no menu to save them, no dragging them out, and nothing of them on paper. The style sheet (.keep) also takes the picture itself out of reach of the pointer and of a long press.
 * They blur while the page is not in front and when a screenshot key of a computer is pressed. This only makes copying harder: no page can prevent a screenshot, and on a phone it is not even told of one.
 */
export function KeepPhotos({ className, children }: { className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!, off = new AbortController(), { signal } = off; let timer = 0;
    const veil = (on: boolean) => el.toggleAttribute("data-veiled", on), show = () => { clearTimeout(timer); veil(false); };
    const key = (e: KeyboardEvent) => { if (e.key !== "PrintScreen" && e.key !== "Meta") return; veil(true); clearTimeout(timer); timer = window.setTimeout(() => { if (document.hasFocus()) veil(false); }, 1800); };
    addEventListener("blur", () => veil(true), { signal }); addEventListener("focus", show, { signal }); addEventListener("pointerdown", show, { signal });
    addEventListener("keydown", key, { signal }); addEventListener("keyup", key, { signal });
    return () => { off.abort(); clearTimeout(timer); };
  }, []);
  return <div ref={ref} className={`${className} keep`} onContextMenu={(e) => { if ((e.target as Element).closest("figure, .face")) e.preventDefault(); }} onDragStart={(e) => e.preventDefault()}>{children}</div>;
}
