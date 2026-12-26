"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import type { Result } from "@/app/admin/actions";
import { enterCode, setPassword, signIn } from "@/app/admin/actions";
export function LoginForm({ action = signIn, to }: { action?: (r: Result | null, f: FormData) => Promise<Result>; to?: string }) {
  const [r, act, busy] = useActionState(action, null);
  useEffect(() => { if (r?.ok && to) location.replace(to); }, [r, to]);
  return <form action={act} className="stack"><label>Email or username<input name="email" type="text" autoCapitalize="none" spellCheck={false} autoComplete="username" required /></label><label>Password<input name="password" type="password" autoComplete="current-password" required /></label>{r && !r.ok && <p className="note bad" role="alert">{r.message}</p>}<button className="b main" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button></form>;
}
/** The second step. After setting it up, the recovery codes are shown once before going on. */
export function CodeForm({ to, first, done }: { to: string; first: boolean; /** The page is drawn again once the code is right. This stays, so that the recovery codes can still be read. */ done: boolean }) {
  const [r, act, busy] = useActionState(enterCode, null), [lost, setLost] = useState(false), [kept, setKept] = useState(false);
  const codes = r?.codes, over = done || !!r?.ok;
  useEffect(() => { if (over && !codes) location.replace(to); }, [over, codes, to]);
  if (codes) return <div className="stack"><p className="note good" role="status">Your authenticator app is set up.</p><h1>Keep these recovery codes</h1><p>Each one lets you in once if you lose your phone. Write them down or save them somewhere safe. They are not shown again.</p><ul className="recovery">{codes.map((c) => <li key={c}><code>{c}</code></li>)}</ul><label className="check"><input type="checkbox" checked={kept} onChange={(e) => setKept(e.target.checked)} /> I have saved them</label><button type="button" className="b main" disabled={!kept} onClick={() => location.replace(to)}>Continue</button></div>;
  if (over) return <p><a className="b main" href={to}>Continue</a></p>;
  return <form action={act} className="stack">{lost ? <label key="lost">Recovery code<input name="code" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} required /><small>One of the ten codes you saved, such as ABCDE-FGHJK.</small></label> : <label key="app">Code from the app<input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={12} required /><small>Six numbers. They change every 30 seconds.</small></label>}
    {r && !r.ok && <p className="note bad" role="alert">{r.message}</p>}<button className="b main" disabled={busy}>{busy ? "Checking" : "Continue"}</button>{!first && <button type="button" className="linkish" onClick={() => setLost(!lost)}>{lost ? "Use the app instead" : "I do not have my phone"}</button>}</form>;
}
export function PasswordForm({ home, first = false }: { home: string; first?: boolean }) {
  const [r, act, busy] = useActionState(setPassword, null);
  return <form action={act} className="stack">{!first && <label>Present password<input name="now" type="password" autoComplete="current-password" required /></label>}<label>New password<input name="password" type="password" autoComplete="new-password" minLength={12} maxLength={72} required /><small>At least 12 characters. A few words in a row work well.</small></label><label>Type it again<input name="again" type="password" autoComplete="new-password" required /></label>{r && <p className={`note ${r.ok ? "good" : "bad"}`} role={r.ok ? "status" : "alert"}>{r.message}</p>}<button className="b main" disabled={busy}>Save password</button>{r?.ok && <Link href={home}>Continue</Link>}</form>;
}
export function SignOutButton({ action, to }: { action: () => Promise<void>; to: string }) {
  return <form action={async () => { await action(); location.replace(to); }}><button className="linkish">Sign out</button></form>;
}
