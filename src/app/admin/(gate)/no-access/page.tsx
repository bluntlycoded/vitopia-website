import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/session";
import { signOut } from "../../actions";
export const metadata: Metadata = { title: "No access yet" };

export default async function Page() {
  const user = await getUser();
  if (!user) redirect("/admin/login");
  if (user.role) redirect("/admin");
  return <main className="gate"><div className="gate-brand"><Image src="/brand/vitopia-logo.webp" alt="VITopia" width={485} height={191} preload /><Image src="/brand/vitap-university.webp" alt="VIT-AP University" width={300} height={80} /></div><section><h1>Your account has no role yet</h1><p>You are signed in as {user.email}. Ask a Super Admin to give you access, then reload this page.</p><form action={signOut}><button className="b">Sign out</button></form></section></main>;
}
