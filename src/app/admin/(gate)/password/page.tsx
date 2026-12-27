import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/session";
import { PasswordForm } from "@/components/admin/GateForms";
export const metadata: Metadata = { title: "Choose a password" };

export default async function Page() {
  const user = await getUser(); if (!user) redirect("/vitapadmins/login"); if (user.todo && user.todo !== "password") redirect("/vitapadmins/verify");
  return <main className="gate"><div className="gate-brand"><Image src="/brand/vitopia-logo-2027.webp" alt="VITopia" width={485} height={191} preload /><Image src="/brand/vitap-university.webp" alt="VIT-AP University" width={300} height={80} /></div><section>{user.appNext && <p className="gate-step">Step 1 of 2</p>}<h1>Choose a password</h1>{user.todo && <p>The password you were given is only for the first visit. Choose your own{user.appNext ? ", then you set up your authenticator app." : " to go on."}</p>}<PasswordForm home="/vitapadmins" first={user.todo === "password"} /></section></main>;
}
