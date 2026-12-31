"use client";
import Link from "@/components/shared/Link";
import { usePathname } from "next/navigation";
import { createContext, useContext, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import type { ThemeConfig } from "@/lib/theme/config";
import type { ThemeSlug } from "@/lib/theme/definitions";

export interface SiteInfo { theme: ThemeSlug; version: number; content: number; live: boolean; base: string; preview: boolean; config: ThemeConfig; smoothScroll: boolean; realtime: { url: string; key: string } | null; pass?: string | null; closed?: boolean }
const Ctx = createContext<SiteInfo | null>(null);
export function SiteProvider({ value, children }: { value: SiteInfo; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useSite(): SiteInfo {
  const v = useContext(Ctx);
  if (!v) throw new Error("useSite must be used inside SiteProvider");
  return v;
}
/** Path as the site sees it, without the /preview/<theme> prefix. */
export function useSitePath(): string {
  const { base } = useSite();
  const p = usePathname();
  return base && p.startsWith(base) ? p.slice(base.length) || "/" : p;
}
/** Internal link that stays inside a theme preview when there is one. */
export function SiteLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const { base } = useSite();
  return <Link href={href.startsWith("/") ? base + href : href} {...rest} />;
}
export function NavLink({ href, children, className, style }: { href: string; children: ReactNode; className?: string; style?: CSSProperties }) {
  const path = useSitePath();
  // the non-prime events are the other half of the culturals
  const active = path === href || path.startsWith(href + "/") || (href === "/culturals" && path === "/non-prime");
  return <SiteLink href={href} className={className} style={style} aria-current={active ? "page" : undefined}>{children}</SiteLink>;
}
