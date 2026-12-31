import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/shared/Link";
import { redirect } from "next/navigation";
import { AppStart } from "@/components/admin/LiveBoard";
import { usesDashboard } from "@/lib/auth/permissions";
import { getUser, todoPath } from "@/lib/auth/session";
import { portalUrl } from "@/lib/portal";
import { signOut } from "../../actions";
export const metadata: Metadata = { title: "No access yet" };

export default async function Page() {
  const user = await getUser();
  if (!user) redirect("/vitapadmins/login");
  if (user.todo) redirect(`/vitapadmins${todoPath(user.todo)}`);
  if (usesDashboard(user.role)) redirect("/vitapadmins");
  if (user.role === "viewer") redirect("/vitapadmins/live");
  const portal = user.role ? portalUrl() : null;
  return <main className="gate"><div className="gate-brand"><Image src="/brand/vitopia-logo-2027.webp" alt="VITopia" width={485} height={191} preload /><Image src="/brand/vitap-university.webp" alt="VIT-AP University" width={300} height={80} /></div><section>{user.role ? <><h1>Coordinators work in the sports portal</h1><p>Check entries and scan tickets there, with this same account.</p>{portal ? <p><a className="b main" href={`${portal}/staff`}>Open the sports portal</a></p> : <p>Its address has not been set up yet. Ask a Super Admin.</p>}<p><Link className="b" href="/vitapadmins/live">Open the live tracker</Link></p><AppStart /></> : <><h1>Your account has no role yet</h1><p>You are signed in as {user.email}. Ask a Super Admin to give you access, then reload this page.</p></>}<form action={signOut}><button className="b">Sign out</button></form></section></main>;
}
