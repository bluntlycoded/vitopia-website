"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useController, type Control } from "react-hook-form";
import { uploadMedia, type Result } from "@/app/admin/actions";
import type { MediaRow } from "@/lib/admin/data";
import type { FormValues } from "@/lib/admin/schema";
import { useToast } from "./Chrome";

/** Not a <form>: it is also used inside other forms, where nesting is invalid. */
export function Uploader({ onDone }: { onDone?: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false), [errors, setErrors] = useState<Record<string, string>>({});
  const toast = useToast(), router = useRouter();
  const send = async () => {
    const data = new FormData();
    box.current!.querySelectorAll<HTMLInputElement>("input").forEach((i) => { if (i.type === "file") { if (i.files?.[0]) data.set("file", i.files[0]); } else if (i.type === "checkbox") { if (i.checked) data.set(i.dataset.n!, "on"); } else data.set(i.dataset.n!, i.value); });
    setBusy(true);
    let r: Result; try { r = await uploadMedia(data); } catch { r = { ok: false, message: "The upload did not finish. Pictures can be up to 8 MB." }; }
    setBusy(false); setErrors(r.fields ?? {}); toast(r);
    if (r.ok) { box.current?.querySelectorAll<HTMLInputElement>("input").forEach((i) => { if (i.type === "checkbox") i.checked = false; else i.value = ""; }); router.refresh(); onDone?.(r.id!); }
  };
  const E = ({ n }: { n: string }) => (errors[n] ? <small className="err" role="alert">{errors[n]}</small> : null);
  return <div className="uploader" ref={box}>
    <label>Picture<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" /><small>JPEG, PNG, WebP or AVIF, up to 8 MB.</small>{E({ n: "file" })}</label>
    <label>Description<input data-n="alt" type="text" maxLength={300} /><small>What the picture shows, for people using a screen reader.</small>{E({ n: "alt" })}</label>
    <label>Photographer<input data-n="credit" type="text" maxLength={120} /></label>
    <label className="check"><input data-n="rights" type="checkbox" /> VITopia has permission to publish this picture, including from the people in it.{E({ n: "rights" })}</label>
    <button type="button" className="b main" disabled={busy} onClick={() => void send()}>{busy ? "Uploading" : "Upload picture"}</button></div>;
}
export function MediaPicker({ id, name, control, media }: { id: string; name: string; control: Control<FormValues>; media: MediaRow[] }) {
  const { field } = useController({ control, name });
  const dialog = useRef<HTMLDialogElement>(null);
  const now = media.find((m) => m.id === field.value);
  const pick = (v: string) => { field.onChange(v); dialog.current?.close(); };
  return <div className="picker">{now ? <Image src={now.url} alt={now.alt} width={now.width} height={now.height} sizes="160px" /> : field.value ? <span>Picture selected</span> : null}
    <div className="row"><button type="button" id={id} className="b" onClick={() => dialog.current?.showModal()}>{field.value ? "Change picture" : "Choose picture"}</button>{field.value && <button type="button" className="b" onClick={() => pick("")}>Remove</button>}</div>
    <dialog ref={dialog} className="library"><div className="row between"><h2>Choose a picture</h2><button type="button" className="b" onClick={() => dialog.current?.close()}>Close</button></div>
      <details open={!media.length}><summary>Upload a new one</summary><Uploader onDone={pick} /></details>
      <ul className="thumbs">{media.map((m) => <li key={m.id}><button type="button" onClick={() => pick(m.id)} aria-pressed={m.id === field.value}><Image src={m.url} alt={m.alt} width={m.width} height={m.height} sizes="200px" /></button></li>)}</ul></dialog></div>;
}
