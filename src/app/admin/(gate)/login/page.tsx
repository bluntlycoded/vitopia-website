import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/session";
import { LoginForm } from "@/components/admin/GateForms";
export const metadata: Metadata = { title: "Sign in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if ((await getUser())?.role) redirect("/admin");
  const { error } = await searchParams;
  return <main className="gate"><div className="gate-brand"><Image src="/brand/vitopia-logo.webp" alt="VITopia" width={485} height={191} preload /><Image src="/brand/vitap-university.webp" alt="VIT-AP University" width={300} height={80} /></div><section><h1>Sign in to manage VITopia</h1>{error === "link" && <p className="note bad" role="alert">That link has expired or was already used. Ask a Super Admin for a new one.</p>}<LoginForm /><p className="hint">Accounts are created by a Super Admin. This is not your VTOP login.</p></section></main>;
}
