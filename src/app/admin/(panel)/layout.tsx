import { ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "@/components/shared/Link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppStart } from "@/components/admin/LiveBoard";
import { Asks, Sidebar, ToastProvider, ViewOnly } from "@/components/admin/Chrome";
import { waitingCount } from "@/lib/admin/approvals";
import { requireStaff } from "@/lib/auth/session";
import { asksFirst, canView, homeOf, ROLE_LABELS, usesDashboard } from "@/lib/auth/permissions";
import { portalUrl } from "@/lib/portal";
import { backend } from "@/lib/env";
import { signOut } from "../actions";
export default async function Panel({ children }: { children: ReactNode }) {
  const user = await requireStaff();
  if (!usesDashboard(user.role)) redirect(homeOf(user.role)); // coordinators work in the sports portal, a viewer has the live tracker
  const asks = asksFirst(user.role), waiting = canView(user.role, "approvals") ? await waitingCount(user.id) : 0;
  return <ToastProvider><AppStart /><a className="skip-adm" href="#content">Skip to content</a>
    <div className="shell"><aside><Link href="/vitapadmins" className="adm-logo"><Image src="/brand/vitopia-logo-2027.webp" alt="VITopia admin" width={194} height={76} preload /></Link><Sidebar role={user.role} portal={portalUrl()} waiting={waiting} /></aside>
      <div className="body"><header className="topbar">{backend() === "local" && <span className="local">Local test database</span>}<a href="/" target="_blank">View website <ExternalLink size={15} aria-hidden /></a><span className="who">{user.name}, {ROLE_LABELS[user.role]}</span><Link href="/vitapadmins/password">Password</Link><form action={signOut}><button className="linkish">Sign out</button></form></header>
        <main id="content"><ViewOnly on={user.role === "viewer"}><Asks on={asks}>{asks && <p className="note asks">A Super Admin approves every change you make here. Until then the website stays as it is. <Link href="/vitapadmins/approvals">My requests</Link></p>}{children}</Asks></ViewOnly></main></div></div></ToastProvider>;
}
