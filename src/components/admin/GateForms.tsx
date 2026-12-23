"use client";
import Link from "next/link";
import { useActionState, useEffect } from "react";
import type { Result } from "@/app/admin/actions";
import { setPassword, signIn } from "@/app/admin/actions";
export function LoginForm({ action = signIn, to }: { action?: (r: Result | null, f: FormData) => Promise<Result>; to?: string }) {
  const [r, act, busy] = useActionState(action, null);
  useEffect(() => { if (r?.ok && to) location.replace(to); }, [r, to]);
  return <form action={act} className="stack"><label>Email or username<input name="email" type="text" autoCapitalize="none" spellCheck={false} autoComplete="username" required /></label><label>Password<input name="password" type="password" autoComplete="current-password" required /></label>{r && !r.ok && <p className="note bad" role="alert">{r.message}</p>}<button className="b main" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button></form>;
}
export function PasswordForm({ home = "/admin" }: { home?: string }) {
  const [r, act, busy] = useActionState(setPassword, null);
  return <form action={act} className="stack"><label>New password<input name="password" type="password" autoComplete="new-password" minLength={12} required /><small>At least 12 characters.</small></label><label>Type it again<input name="again" type="password" autoComplete="new-password" required /></label>{r && <p className={`note ${r.ok ? "good" : "bad"}`} role={r.ok ? "status" : "alert"}>{r.message}</p>}<button className="b main" disabled={busy}>Save password</button>{r?.ok && <Link href={home}>Continue</Link>}</form>;
}
export function SignOutButton({ action, to }: { action: () => Promise<void>; to: string }) {
  return <form action={async () => { await action(); location.replace(to); }}><button className="linkish">Sign out</button></form>;
}
