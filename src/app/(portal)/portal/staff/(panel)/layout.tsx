import { at } from "@/lib/portal";
import Image from "next/image";
import Link from "@/components/shared/Link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Asks, ToastProvider } from "@/components/admin/Chrome";
import { SignOutButton } from "@/components/admin/GateForms";
import { asksFirst, can } from "@/lib/auth/permissions";
import { getUser, todoPath } from "@/lib/auth/session";
import { backend } from "@/lib/env";
import { staffSignOut } from "../../actions";
export const metadata = { title: { absolute: "Coordinators | VITopia sports portal", template: "%s | VITopia sports portal" } };
export default async function StaffPanel({ children }: { children: ReactNode }) {
  const user = await getUser();
  const scan = (await headers()).get("x-vitopia-path")?.endsWith("/scan") ? "?scan" : "";
  if (user?.todo) redirect(at(`/staff${todoPath(user.todo)}${scan}`));
  if (!user || !can(user.role, "entries")) redirect(at(`/staff/login${scan}`));
  return <ToastProvider><a className="skip-adm" href="#content">Skip to content</a><header className="topbar staffbar"><Link href={at("/staff")} className="adm-logo"><Image src="/brand/vitopia-logo-2027.webp" alt="Sports portal" width={194} height={76} preload /></Link>{backend() === "local" && <span className="local">Local test database</span>}<nav aria-label="Coordinators"><Link href={at("/staff")}>Entries</Link><Link href={at("/staff/scan")}>Scan tickets</Link></nav><span className="who">{user.name}</span><Link href={at("/staff/password")}>Password</Link><SignOutButton action={staffSignOut} to={at("/staff/login")} /></header><main id="content" className="staffmain"><Asks on={asksFirst(user.role)}>{asksFirst(user.role) && <p className="note asks">A Super Admin approves ID checks and decisions about entries before they count. Scanning tickets works straight away.</p>}{children}</Asks></main></ToastProvider>;
}
