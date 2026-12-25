import { at } from "@/lib/portal";
import Image from "next/image";
import { redirect } from "next/navigation";
import { PasswordForm } from "@/components/admin/GateForms";
import { can } from "@/lib/auth/permissions";
import { getUser } from "@/lib/auth/session";
export const metadata = { title: "Choose a password" };
export default async function Page() {
  if (!can((await getUser())?.role, "entries")) redirect(at("/staff/login"));
  return <main className="gate"><div className="gate-brand"><Image src="/brand/vitopia-logo-2027.webp" alt="VITopia" width={485} height={191} preload /></div><section><h1>Choose a password</h1><PasswordForm home={at("/staff")} /></section></main>;
}
