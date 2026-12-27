"use client";
import type { ReactNode } from "react";
import { SiteLink, useSitePath } from "@/components/shared/SiteContext";

/** A link to the home page. On the home page itself, which scrolls inside its own frame, it goes back to the top. */
export function HomeLink({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  const home = useSitePath() === "/";
  return <SiteLink href="/" className={className} aria-label={label} onClick={() => { if (home) document.querySelector<HTMLIFrameElement>("iframe.vx-frame")?.contentDocument?.querySelector<HTMLElement>(".totop")?.click(); }}>{children}</SiteLink>;
}
