"use client";
/** Photographs that are only to be looked at: no menu to save them, no dragging them out. The style sheet (.keep) also takes the picture itself out of reach of the pointer and of a long press. A screenshot can never be prevented. */
export function KeepPhotos({ className, children }: { className: string; children: React.ReactNode }) {
  return <div className={`${className} keep`} onContextMenu={(e) => { if ((e.target as Element).closest("figure, .face")) e.preventDefault(); }} onDragStart={(e) => e.preventDefault()}>{children}</div>;
}
