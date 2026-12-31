import { at } from "@/lib/portal";
import Image from "next/image";
import Link from "@/components/shared/Link";
import type { ReactNode } from "react";
import { currentName } from "@/lib/sports/data";
import "@/components/sports/sports.css";
import "../portal.css";
export default async function PlayerLayout({ children }: { children: ReactNode }) {
  return <div className="site portal"><a className="skip" href="#main">Skip to content</a>
    <header className="pt-head"><Link href={at("/")} aria-label="VITopia sports portal, first page"><Image src="/brand/vitopia-logo-2027.webp" alt="VITopia" width={194} height={76} preload /></Link><b>Sports portal</b><nav aria-label="Portal"><Link href={at("/me")}>My registration</Link></nav></header>
    <main id="main">{children}</main>
    <footer className="pt-foot"><p>{await currentName()}, VIT-AP University</p>{/* a full page load, so the camera permission for scanning applies */}<a href={at("/staff")}>Coordinators</a></footer></div>;
}
