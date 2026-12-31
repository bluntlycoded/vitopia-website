"use client";
import Link from "@/components/shared/Link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { Result } from "@/app/admin/actions";
import { beginSetup, enterCode, setPassword, signIn } from "@/app/admin/actions";
/**
 * A setup link (/vitapadmins/login#setup=…) carries the setup code from a Super Admin. The part after # never leaves the browser, so no server log has it. It
 * waits in this tab while the person signs in and chooses a password, and is taken out of the address at once.
 */
const KEPT = "vitopia:setup-code";
const keepSetupCode = () => { const m = /^#setup=([0-9A-Fa-f-]{16,19})$/.exec(location.hash); if (!m) return; try { sessionStorage.setItem(KEPT, m[1]!); } catch { /* they can still type it */ } history.replaceState(null, "", location.pathname + location.search); };
const takeSetupCode = () => { keepSetupCode(); try { const c = sessionStorage.getItem(KEPT); sessionStorage.removeItem(KEPT); return c; } catch { return null; } };
export function LoginForm({ action = signIn, to }: { action?: (r: Result | null, f: FormData) => Promise<Result>; to?: string }) {
  const [r, act, busy] = useActionState(action, null);
  useEffect(() => { if (r?.ok && to) location.replace(to); }, [r, to]);
  useEffect(keepSetupCode, []);
  return <form action={act} className="stack"><label>Email or username<input name="email" type="text" autoCapitalize="none" spellCheck={false} autoComplete="username" required /></label><label>Password<input name="password" type="password" autoComplete="current-password" required /></label>{r && !r.ok && <p className="note bad" role="alert">{r.message}</p>}<button className="b main" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button></form>;
}
/** Setting up the app, once: the setup code from a Super Admin, then the picture to scan and the first code, then the recovery codes. Nothing secret is on the page before the setup code is right. */
export function SetupForm({ to, sample, done, google = false }: { to: string; /** Signed in with Google: no setup code needed. */ google?: boolean; /** Only on a developer's own computer. */ sample: string | null; /** The page is drawn again once the code is right. This stays, so that the recovery codes can still be read. */ done: boolean }) {
  const [began, begin, starting] = useActionState(beginSetup, null), [r, act, busy] = useActionState(enterCode, null), [kept, setKept] = useState(false);
  const codes = r?.codes, over = done || !!r?.ok, setup = began?.setup;
  useEffect(() => { if (over && !codes) location.replace(to); }, [over, codes, to]);
  const auto = useRef(false), [linked, setLinked] = useState(false);
  // came with Google or with a setup link: straight to the picture
  useEffect(() => { if (auto.current || over) return; auto.current = true; const c = takeSetupCode(); if (!c && !google) return; const f = new FormData(); if (!google) f.set("setup", c!); startTransition(() => { setLinked(true); begin(f); }); }, [begin, over, google]);
  if (codes) return <div className="stack"><p className="note good" role="status">Your authenticator app is set up.</p><h1>Keep these recovery codes</h1><p>Each one lets you in once if you lose your phone. Write them down or save them somewhere safe. They are not shown again.</p><ul className="recovery">{codes.map((c) => <li key={c}><code>{c}</code></li>)}</ul><label className="check"><input type="checkbox" checked={kept} onChange={(e) => setKept(e.target.checked)} /> I have saved them</label><button type="button" className="b main" disabled={!kept} onClick={() => location.replace(to)}>Continue</button></div>;
  if (over) return <p><a className="b main" href={to}>Continue</a></p>;
  if (!setup && (google || linked) && !began) return <><h1>Set up your authenticator app</h1><p role="status">One moment, your picture to scan is coming.</p></>;
  if (!setup) return <><h1>Set up your authenticator app</h1><p>Everyone who works in the dashboard signs in with a code from their phone as well. You set this up once.</p><form action={begin} className="stack"><label>Setup code<input name="setup" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={40} required /><small>It comes with your invitation. No code? Ask the Super Admin who added you for a setup link.</small></label>{sample && <p className="note">Sample account on this computer. Its setup code is <code data-testid="sample-setup-code">{sample}</code></p>}{began && !began.ok && <p className="note bad" role="alert">{began.message}</p>}<button className="b main" disabled={starting}>{starting ? "Checking" : "Continue"}</button></form></>;
  return <><h1>Set up your authenticator app</h1><ol className="steps"><li>Install Google Authenticator, Microsoft Authenticator or a similar app on your phone.</li><li>In the app, add an account and scan this picture.<div className="qr" role="img" aria-label="QR code for your authenticator app" dangerouslySetInnerHTML={{ __html: setup.qr }} /><details><summary>I cannot scan it</summary><p>Type this key into the app instead:</p><code className="key" data-testid="step-key">{setup.secret.match(/.{1,4}/g)!.join(" ")}</code></details></li><li>Type the six numbers the app now shows.</li></ol>
    <form action={act} className="stack"><input type="hidden" name="setup" value={began!.setupCode} /><AppCode />{r && !r.ok && <p className="note bad" role="alert">{r.message}</p>}<button className="b main" disabled={busy}>{busy ? "Checking" : "Continue"}</button></form></>;
}
const AppCode = () => <label key="app">Code from the app<input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={12} required /><small>Six numbers. They change every 30 seconds.</small></label>;
/** The second step of every later sign-in. */
export function CodeForm({ to, done }: { to: string; done: boolean }) {
  const [r, act, busy] = useActionState(enterCode, null), [lost, setLost] = useState(false), over = done || !!r?.ok;
  useEffect(() => { if (over) location.replace(to); }, [over, to]);
  if (over) return <p><a className="b main" href={to}>Continue</a></p>;
  return <form action={act} className="stack">{lost ? <label key="lost">Recovery code<input name="code" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} required /><small>One of the ten codes you saved, such as ABCDE-FGHJK.</small></label> : <AppCode />}
    {r && !r.ok && <p className="note bad" role="alert">{r.message}</p>}<button className="b main" disabled={busy}>{busy ? "Checking" : "Continue"}</button><button type="button" className="linkish" onClick={() => setLost(!lost)}>{lost ? "Use the app instead" : "I do not have my phone"}</button></form>;
}
export function PasswordForm({ home, first = false }: { home: string; first?: boolean }) {
  const [r, act, busy] = useActionState(setPassword, null);
  useEffect(() => { if (first && r?.ok) location.replace(home); }, [first, r, home]);
  useEffect(keepSetupCode, []);
  return <form action={act} className="stack">{!first && <label>Present password<input name="now" type="password" autoComplete="current-password" required /></label>}<label>New password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /><small>At least 12 characters. A few words in a row work well.</small></label><label>Type it again<input name="again" type="password" autoComplete="new-password" required /></label>{r && <p className={`note ${r.ok ? "good" : "bad"}`} role={r.ok ? "status" : "alert"}>{r.message}</p>}<button className="b main" disabled={busy}>Save password</button>{r?.ok && <Link href={home}>Continue</Link>}</form>;
}
export function SignOutButton({ action, to }: { action: () => Promise<void>; to: string }) {
  return <form action={async () => { await action(); location.replace(to); }}><button className="linkish">Sign out</button></form>;
}
