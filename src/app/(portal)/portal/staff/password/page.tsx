import { at } from "@/lib/portal";
import Image from "next/image";
import { redirect } from "next/navigation";
import { PasswordForm } from "@/components/admin/GateForms";
import { can } from "@/lib/auth/permissions";
import { getUser } from "@/lib/auth/session";
export const metadata = { title: "Choose a password" };
export default async function Page() {
  const user = await getUser(); if (user?.todo && user.todo !== "password") redirect(at("/staff/verify")); if (!user || !(can(user.role, "entries") || user.todo)) redirect(at("/staff/login"));
  return <main className="gate"><div className="gate-brand"><Image src="/brand/vitopia-logo-2027.webp" alt="VITopia" width={485} height={191} preload /></div><section><h1>Choose a password</h1>{user.todo && <p>The password you were given is only for the first visit. Choose your own to go on.</p>}<PasswordForm home={at("/staff")} first={user.todo === "password"} /></section></main>;
}
