import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/session";
import { googleReady } from "@/lib/auth/google";
import { LoginForm } from "@/components/admin/GateForms";
import { GoogleLink, refused } from "@/components/shared/GoogleLink";
export const metadata: Metadata = { title: "Sign in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if ((await getUser())?.role) redirect("/vitapadmins");
  const { error } = await searchParams, why = refused(error), google = googleReady("desk");
  return <main className="gate"><div className="gate-brand"><Image src="/brand/vitopia-logo-2027.webp" alt="VITopia" width={485} height={191} preload /><Image src="/brand/vitap-university.webp" alt="VIT-AP University" width={300} height={80} /></div><section><h1>Sign in to manage VITopia</h1>{why && <p className="note bad" role="alert">{why}</p>}<LoginForm />{google && <><p className="gate-or">or</p><GoogleLink className="b gate-google" href="/vitapadmins/google">Sign in with Google</GoogleLink><p className="hint">Only for @vitap.ac.in and @vitapstudent.ac.in accounts that a Super Admin has added.</p></>}<p className="hint">Accounts are created by a Super Admin. This is not your VTOP login.</p></section></main>;
}
