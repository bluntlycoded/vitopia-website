import { ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Sidebar, ToastProvider, ViewOnly } from "@/components/admin/Chrome";
import { requireStaff } from "@/lib/auth/session";
import { ROLE_LABELS, usesDashboard } from "@/lib/auth/permissions";
import { portalUrl } from "@/lib/portal";
import { backend } from "@/lib/env";
import { signOut } from "../actions";
export default async function Panel({ children }: { children: ReactNode }) {
  const user = await requireStaff();
  if (!usesDashboard(user.role)) redirect("/vitapadmins/no-access"); // coordinators work in the sports portal
  return <ToastProvider><a className="skip-adm" href="#content">Skip to content</a>
    <div className="shell"><aside><Link href="/vitapadmins" className="adm-logo"><Image src="/brand/vitopia-logo.webp" alt="VITopia admin" width={194} height={76} preload /></Link><Sidebar role={user.role} portal={portalUrl()} /></aside>
      <div className="body"><header className="topbar">{backend() === "local" && <span className="local">Local test database</span>}<a href="/" target="_blank">View website <ExternalLink size={15} aria-hidden /></a><span className="who">{user.name}, {ROLE_LABELS[user.role]}</span><Link href="/vitapadmins/password">Password</Link><form action={signOut}><button className="linkish">Sign out</button></form></header>
        <main id="content"><ViewOnly on={user.role === "viewer"}>{children}</ViewOnly></main></div></div></ToastProvider>;
}
