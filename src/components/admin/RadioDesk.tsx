"use client";
import { Radio } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { saveRecord, type Result } from "@/app/admin/actions";
import { useToast } from "./Chrome";

const TITLE = 80, BODY = 400;
/** Type it, press Publish, and it is on the website's radio. */
export function RadioDesk() {
  const [title, setTitle] = useState(""), [body, setBody] = useState(""), [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, start] = useTransition(), toast = useToast(), router = useRouter(), first = useRef<HTMLInputElement>(null);
  const send = (status: "published" | "draft") => start(async () => {
    let r: Result;
    try { r = await saveRecord("radio", null, { title, body, status }, null); } catch { r = { ok: false, message: "The server did not answer. Your update is still here, so try again." }; }
    setErrors(r.fields ?? {});
    toast(r.ok && !r.waiting ? { ...r, message: status === "published" ? "Published. It reaches the website within about a minute." : "Saved as a draft. Only staff can see it." } : r);
    if (r.ok) { setTitle(""); setBody(""); first.current?.focus(); router.refresh(); }
  });
  return <form className="card record radio-desk" noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) send("published"); }}><h2>New update</h2>
    <div className="field"><label htmlFor="radio-title">Title</label><input id="radio-title" ref={first} value={title} maxLength={TITLE} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors.title || undefined} aria-describedby="radio-title-h" /><small id="radio-title-h" className={errors.title ? "err" : undefined}>{errors.title ?? "It pops up on screen for anyone on the home page."}</small></div>
    <div className="field"><label htmlFor="radio-body">Message</label><textarea id="radio-body" rows={3} value={body} maxLength={BODY} onChange={(e) => setBody(e.target.value)} aria-invalid={!!errors.body || undefined} aria-describedby="radio-body-h" /><small id="radio-body-h" className={errors.body ? "err" : undefined}>{errors.body ?? `Read aloud to people listening to the radio. ${BODY - body.length} characters left.`}</small></div>
    <div className="row"><button className="b main" disabled={busy}><Radio size={17} aria-hidden />{busy ? "Publishing" : "Publish"}</button><button type="button" className="b" disabled={busy} onClick={() => send("draft")}>Save as draft</button></div></form>;
}
