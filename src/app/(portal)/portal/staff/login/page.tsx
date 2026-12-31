import { at } from "@/lib/portal";
import Image from "next/image";
import Link from "@/components/shared/Link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/GateForms";
import { GoogleLink, refused } from "@/components/shared/GoogleLink";
import { googleReady } from "@/lib/auth/google";
import { can } from "@/lib/auth/permissions";
import { getUser } from "@/lib/auth/session";
import { staffSignIn } from "../../actions";
export const metadata = { title: "Coordinator sign-in" };
export default async function Page({ searchParams }: { searchParams: Promise<{ scan?: string; error?: string }> }) {
  const { scan, error } = await searchParams, why = refused(error), to = scan !== undefined ? at("/staff/scan") : at("/staff");
  const user = await getUser();
  if (can(user?.role, "entries") || user?.todo) redirect(to);
  return <main className="gate"><div className="gate-brand"><Image src="/brand/vitopia-logo-2027.webp" alt="VITopia" width={485} height={191} preload /><Image src="/brand/vitap-university.webp" alt="VIT-AP University" width={300} height={80} /></div><section><h1>Coordinator sign-in</h1>{user && <p className="note">You are signed in as {user.email}, which is not a coordinator account.</p>}{why && <p className="note bad" role="alert">{why}</p>}<LoginForm action={staffSignIn} to={to} />{googleReady("staff") && <><p className="gate-or">or</p><GoogleLink className="b gate-google" href={at("/staff/google")}>Sign in with Google</GoogleLink><p className="hint">Only for @vitap.ac.in and @vitapstudent.ac.in accounts that a Super Admin has added.</p></>}<p className="hint">A Super Admin creates coordinator accounts. <Link href={at("/")}>Players sign in here</Link>.</p></section></main>;
}
