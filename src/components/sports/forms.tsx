"use client";
import { useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { leave, saveDetails, sendCode, verifyCode, type Reply } from "@/app/(portal)/portal/actions";
import type { Campus, Member } from "@/lib/sports/data";

const OFFLINE: Reply = { ok: false, message: "The website did not answer. Check your connection and try again." };
/** Sends a form without clearing it, so a mistake never costs the person their typing. */
export function useSend(done?: (r: Reply, f: FormData) => void) {
  const [busy, start] = useTransition(), [reply, setReply] = useState<Reply | null>(null), router = useRouter();
  const send = (run: () => Promise<Reply>, f = new FormData()) => start(async () => { let r = OFFLINE; try { r = await run(); } catch { /* offline */ } setReply(r); if (r.ok) { done?.(r, f); if (!r.sent) router.refresh(); } });
  return { busy, reply, send };
}
export const Say = ({ reply }: { reply: Reply | null }) => <p className="sf-say" role="status" data-ok={reply?.ok}>{reply?.message}</p>;

export function ActForm({ run, children, label, quiet, clear }: { run: (f: FormData) => Promise<Reply>; children: ReactNode; label: string; quiet?: boolean; clear?: boolean }) {
  const form = useRef<HTMLFormElement>(null), { busy, reply, send } = useSend(() => { if (clear) form.current?.reset(); });
  return <form ref={form} className="sf" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); send(() => run(f), f); }}>{children}<button className={`btn ${quiet ? "btn-quiet" : ""}`} disabled={busy}>{busy ? "Please wait" : label}</button><Say reply={reply} /></form>;
}
export function Act({ run, children, ask, small }: { run: () => Promise<Reply>; children: ReactNode; ask?: { title: string; body: string; yes: string }; small?: boolean }) {
  const { busy, reply, send } = useSend(), dialog = useRef<HTMLDialogElement>(null);
  return <><button type="button" className={small ? "sf-link" : "btn btn-quiet"} disabled={busy} onClick={() => (ask ? dialog.current?.showModal() : send(run))}>{children}</button>{reply && !reply.ok && <Say reply={reply} />}
    {ask && <dialog ref={dialog} className="sf-ask" aria-label={ask.title}><h3>{ask.title}</h3><p>{ask.body}</p><div className="actions"><button type="button" className="btn btn-quiet" onClick={() => dialog.current?.close()}>Go back</button><button type="button" className="btn" onClick={() => { dialog.current?.close(); send(run); }}>{ask.yes}</button></div></dialog>}</>;
}
export const LeaveButton = () => <Act run={leave} small>Sign out</Act>;

export function SignIn() {
  const [email, setEmail] = useState(""), [code, setCode] = useState<string | null>(null), [sent, setSent] = useState(false);
  const ask = useSend((r) => { setSent(true); setCode(r.code ?? null); }), check = useSend();
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); f.set("email", email); if (sent) check.send(() => verifyCode(f), f); else ask.send(() => sendCode(f), f); };
  return <form className="sf" onSubmit={submit}>
    <label className="sf-field">Your email address<input name="email" type="email" autoComplete="email" required value={email} readOnly={sent} onChange={(e) => setEmail(e.target.value)} /></label>
    {sent && <>{code && <p className="sf-test" role="status">Local test only, no email was sent. Your code is <b>{code}</b></p>}<label className="sf-field">Code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,9}" required autoFocus /></label></>}
    <button className="btn" disabled={ask.busy || check.busy}>{sent ? "Sign in" : "Send me a code"}</button>
    <Say reply={sent ? check.reply ?? ask.reply : ask.reply} />
    {sent && <button type="button" className="sf-link" onClick={() => { setSent(false); setCode(null); }}>Use another email address or get a new code</button>}
  </form>;
}

export function DetailsForm({ member, campuses, side }: { member: Member | null; campuses: Campus[]; side?: "men" | "women" }) {
  const { busy, reply, send } = useSend();
  const [gender, setGender] = useState<string>(member?.gender ?? (side === "men" ? "male" : side === "women" ? "female" : "")), [dob, setDob] = useState(member?.date_of_birth?.slice(0, 10) ?? "");
  const [adult] = useState(() => { const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }); return `${Number(today.slice(0, 4)) - 18}${today.slice(4)}`; });
  const [campus, setCampus] = useState(member?.campus_id ?? "");
  const minor = /^\d{4}-/.test(dob) && dob > adult, err = reply?.fields ?? {};
  const list = member && !campuses.some((c) => c.id === member.campus_id) ? [...campuses, { id: member.campus_id, name: member.campus }] : campuses;
  const field = (name: string, label: string, el: (p: { name: string; "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode, hint?: string) => <label className="sf-field">{label}{el({ name, ...(err[name] && { "aria-invalid": true, "aria-describedby": `sf-${name}` }) })}{hint && <small>{hint}</small>}{err[name] && <small className="sf-err" id={`sf-${name}`}>{err[name]}</small>}</label>;
  return <form className="sf sf-grid" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); send(() => saveDetails(f), f); }} noValidate>
    {field("name", "Full name", (p) => <input {...p} autoComplete="name" defaultValue={member?.full_name} maxLength={80} />, "As it appears on your ID")}
    {field("phone", "Phone number", (p) => <input {...p} type="tel" autoComplete="tel" defaultValue={member?.phone} />)}
    {field("dob", "Date of birth", (p) => <input {...p} type="date" autoComplete="bday" value={dob} onChange={(e) => setDob(e.target.value)} />)}
    {field("gender", "Gender", (p) => <select {...p} value={gender} onChange={(e) => setGender(e.target.value)}><option value="">Choose</option><option value="male">Man</option><option value="female">Woman</option><option value="other">Transgender or other</option></select>, "Men and women register for separate events")}
    {gender === "other" && field("side", "Which events do you want to enter?", (p) => <select {...p} defaultValue={member?.side ?? side ?? ""}><option value="">Choose</option><option value="men">Men’s events</option><option value="women">Women’s events</option></select>, "The coordinator confirms this under the university’s rules")}
    {field("campus", "University or campus", (p) => <select {...p} value={campus} onChange={(e) => setCampus(e.target.value)}><option value="">Choose</option>{list.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="other">My university is not in the list</option></select>, "Teams are for players from the same one")}
    {campus === "other" && field("college", "Name of your university", (p) => <input {...p} maxLength={120} autoComplete="organization" />, "Full name and city. Your teammates must type it exactly the same way")}
    {field("number", "College ID number", (p) => <input {...p} defaultValue={member?.college_number} maxLength={40} autoCapitalize="characters" />, "The number on your college ID card. We never ask for your college password")}
    {minor && <fieldset className="sf-wide"><legend>You are under 18, so a parent or guardian must agree</legend>{field("guardianName", "Parent or guardian’s name", (p) => <input {...p} defaultValue={member?.guardian_name} maxLength={80} />)}{field("guardianPhone", "Their phone number", (p) => <input {...p} type="tel" defaultValue={member?.guardian_phone} />)}<label className="sf-check"><input type="checkbox" name="guardian" /> My parent or guardian has agreed to this registration and may be called to confirm it</label></fieldset>}
    <div className="sf-wide sf-notice"><h3>How we use your details</h3><p>We use them to check who you are, place you in the right events and contact you about your matches. Your teammates see your name and whether your ID is checked. Only the coordinators of the sports you enter, and the event admins, see the rest. We never store Aadhaar numbers or ID documents. You can delete your details here at any time when you have no entry.</p>
      <label className="sf-check"><input type="checkbox" name="agree" /> I agree to my details being used this way</label>{err.agree && <small className="sf-err">{err.agree}</small>}</div>
    <div className="sf-wide actions"><button className="btn" disabled={busy}>{busy ? "Saving" : member ? "Save changes" : "Save and continue"}</button><Say reply={reply} /></div>
  </form>;
}
