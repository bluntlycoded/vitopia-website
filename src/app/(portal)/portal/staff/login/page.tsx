import { at } from "@/lib/portal";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/GateForms";
import { can } from "@/lib/auth/permissions";
import { getUser } from "@/lib/auth/session";
import { staffSignIn } from "../../actions";
export const metadata = { title: "Coordinator sign-in" };
export default async function Page({ searchParams }: { searchParams: Promise<{ scan?: string }> }) {
  const to = (await searchParams).scan !== undefined ? at("/staff/scan") : at("/staff");
  const user = await getUser();
  if (can(user?.role, "entries")) redirect(to);
  return <main className="gate"><div className="gate-brand"><Image src="/brand/vitopia-logo.webp" alt="VITopia" width={485} height={191} preload /><Image src="/brand/vitap-university.webp" alt="VIT-AP University" width={300} height={80} /></div><section><h1>Coordinator sign-in</h1>{user && <p className="note">You are signed in as {user.email}, which is not a coordinator account.</p>}<LoginForm action={staffSignIn} to={to} /><p className="hint">A Super Admin creates coordinator accounts. <Link href={at("/")}>Players sign in here</Link>.</p></section></main>;
}
