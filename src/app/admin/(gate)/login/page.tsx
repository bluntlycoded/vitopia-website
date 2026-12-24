import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth/session";
import { googleReady } from "@/lib/auth/google";
import { LoginForm } from "@/components/admin/GateForms";
export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  link: "That link has expired or was already used. Ask a Super Admin for a new one.",
  google: "Google sign-in did not finish. Try again, or use your password.",
  domain: "Use your @vitap.ac.in or @vitapstudent.ac.in Google account.",
  unknown: "That Google account has not been added yet. Ask a Super Admin to add it in Users.",
  "google-local": "Google sign-in works only on the live website. Use your password here.",
};
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if ((await getUser())?.role) redirect("/admin");
  const { error } = await searchParams, google = await googleReady();
  // a plain link on purpose: it leaves for Google
  // eslint-disable-next-line @next/next/no-html-link-for-pages
  return <main className="gate"><div className="gate-brand"><Image src="/brand/vitopia-logo.webp" alt="VITopia" width={485} height={191} preload /><Image src="/brand/vitap-university.webp" alt="VIT-AP University" width={300} height={80} /></div><section><h1>Sign in to manage VITopia</h1>{error && Object.hasOwn(ERRORS, error) && <p className="note bad" role="alert">{ERRORS[error]}</p>}<LoginForm />{google && <><p className="gate-or">or</p><a className="b gate-google" href="/auth/google"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>Sign in with Google</a><p className="hint">Only for @vitap.ac.in and @vitapstudent.ac.in accounts that a Super Admin has added.</p></>}<p className="hint">Accounts are created by a Super Admin. This is not your VTOP login.</p></section></main>;
}
