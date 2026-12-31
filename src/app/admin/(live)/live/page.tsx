import { CheckSquare, KeyRound, LayoutDashboard, QrCode, Radio, Shirt } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { signOut } from "@/app/admin/actions";
import { LiveBoard } from "@/components/admin/LiveBoard";
import { liveFor } from "@/lib/admin/live";
import { can, canView, ROLE_LABELS, usesDashboard } from "@/lib/auth/permissions";
import { requireStaff } from "@/lib/auth/session";
import { portalUrl } from "@/lib/portal";
import "./live.css";
export const metadata: Metadata = { title: "Live tracker" };
/** The numbers of the day on one page, for everyone with a role: the dashboard's team and the sport coordinators. It is also what the phone app opens on. */
export default async function Page() {
  const user = await requireStaff(), { role } = user, first = await liveFor(user), portal = can(role, "entries") ? portalUrl() : null;
  const links = [canView(role, "overview") && { href: "/vitapadmins/shirt-vote", label: "Voting", icon: Shirt }, canView(role, "approvals") && { href: "/vitapadmins/approvals", label: "Approvals", icon: CheckSquare }, role === "radio_coordinator" && { href: "/vitapadmins/radio", label: "Radio", icon: Radio },
    portal && { href: `${portal}/staff/scan`, label: "Scan tickets", icon: QrCode }, usesDashboard(role) && { href: "/vitapadmins", label: "Dashboard", icon: LayoutDashboard }, role === "viewer" && { href: "/vitapadmins/password", label: "Password", icon: KeyRound }].filter((x) => !!x);
  return <div className="lv"><a className="skip-adm" href="#content">Skip to content</a><header><Image src="/brand/vitopia-logo-2027.webp" alt="VITOPIA 2027" width={194} height={76} preload /><p><b>{user.name}</b><span>{ROLE_LABELS[role]}</span></p><form action={signOut}><button className="linkish">Sign out</button></form></header>
    <main id="content"><LiveBoard first={first} boss={role === "super_admin"} /></main>
    <nav aria-label="More of the dashboard">{links.map(({ href, label, icon: Icon }) => <a key={href} href={href}><Icon size={21} aria-hidden />{label}</a>)}</nav></div>;
}
