"use client";
import Link from "next/link";
import { useActionState } from "react";
import { setPassword, signIn } from "@/app/admin/actions";
export function LoginForm() {
  const [r, act, busy] = useActionState(signIn, null);
  return <form action={act} className="stack"><label>Email or username<input name="email" type="text" autoCapitalize="none" spellCheck={false} autoComplete="username" required /></label><label>Password<input name="password" type="password" autoComplete="current-password" required /></label>{r && <p className="note bad" role="alert">{r.message}</p>}<button className="b main" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button></form>;
}
export function PasswordForm() {
  const [r, act, busy] = useActionState(setPassword, null);
  return <form action={act} className="stack"><label>New password<input name="password" type="password" autoComplete="new-password" minLength={12} required /><small>At least 12 characters.</small></label><label>Type it again<input name="again" type="password" autoComplete="new-password" required /></label>{r && <p className={`note ${r.ok ? "good" : "bad"}`} role={r.ok ? "status" : "alert"}>{r.message}</p>}<button className="b main" disabled={busy}>Save password</button>{r?.ok && <Link href="/admin">Go to the dashboard</Link>}</form>;
}
