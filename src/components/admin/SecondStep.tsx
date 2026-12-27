import Image from "next/image";
import { googleUserId } from "@/lib/auth/google-session";
import { localSetupCode } from "@/lib/auth/second-step";
import type { AppUser } from "@/lib/auth/session";
import { CodeForm, SetupForm, SignOutButton } from "./GateForms";
/** The second step of signing in, the same page for the dashboard and the sports portal. */
export async function SecondStep({ user, to, out, leave }: { user: AppUser; to: string; out: string; leave: () => Promise<void> }) {
  const first = user.todo === "enrol", google = first && !!(await googleUserId());
  return <main className="gate"><div className="gate-brand"><Image src="/brand/vitopia-logo-2027.webp" alt="VITopia" width={485} height={191} preload /><Image src="/brand/vitap-university.webp" alt="VIT-AP University" width={300} height={80} /></div>
    <section>{first || !user.todo ? <SetupForm key="setup" to={to} google={google} sample={first && !google ? await localSetupCode(user) : null} done={!user.todo} /> : <><h1>Enter your code</h1><p>Open the authenticator app on your phone and type the code for VITopia.</p><CodeForm key="code" to={to} done={false} /></>}
      <div className="hint">Signed in as {user.email}. <SignOutButton action={leave} to={out} /></div></section></main>;
}
