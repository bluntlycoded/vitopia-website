import Image from "next/image";
import { renderSVG } from "uqr";
import { beginStep } from "@/lib/auth/second-step";
import type { AppUser } from "@/lib/auth/session";
import { CodeForm, SignOutButton } from "./GateForms";
/** The second step of signing in, the same page for the dashboard and the sports portal. */
export async function SecondStep({ user, to, out, leave }: { user: AppUser; to: string; out: string; leave: () => Promise<void> }) {
  let setup: { secret: string; uri: string } | null = null, wrong = "";
  if (user.todo === "enrol") try { setup = await beginStep(user); } catch (e) { if ((e as { code?: string }).code !== "22023") throw e; wrong = (e as Error).message; }
  return <main className="gate"><div className="gate-brand"><Image src="/brand/vitopia-logo-2027.webp" alt="VITopia" width={485} height={191} preload /><Image src="/brand/vitap-university.webp" alt="VIT-AP University" width={300} height={80} /></div>
    <section>{wrong ? <><h1>One thing is missing</h1><p className="note bad" role="alert">{wrong}</p></> : setup ? <><h1>Set up your authenticator app</h1><p>Everyone who can change the website signs in with a code from their phone as well. You set this up once.</p>
      <ol className="steps"><li>Install Google Authenticator, Microsoft Authenticator or a similar app on your phone.</li><li>In the app, add an account and scan this picture.<div className="qr" role="img" aria-label="QR code for your authenticator app" dangerouslySetInnerHTML={{ __html: renderSVG(setup.uri, { ecc: "M", border: 2 }) }} /><details><summary>I cannot scan it</summary><p>Type this key into the app instead:</p><code className="key" data-testid="step-key">{setup.secret.match(/.{1,4}/g)!.join(" ")}</code></details></li><li>Type the six numbers the app now shows.</li></ol></>
      : user.todo && <><h1>Enter your code</h1><p>Open the authenticator app on your phone and type the code for VITopia.</p></>}
      {!wrong && <CodeForm key="code" to={to} first={!!setup} done={!user.todo} />}
      <div className="hint">Signed in as {user.email}. <SignOutButton action={leave} to={out} /></div></section></main>;
}
