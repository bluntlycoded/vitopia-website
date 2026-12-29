"use client";
import { Pic } from "@/components/shared/Pic";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useController, type Control } from "react-hook-form";
import { uploadMedia, type Result } from "@/app/admin/actions";
import type { MediaRow } from "@/lib/admin/data";
import type { FormValues } from "@/lib/admin/schema";
import { useToast } from "./Chrome";

/** Vercel refuses requests over 4.5 MB and AWS Amplify over 6 MB, so the browser shrinks bigger pictures first. The server still checks and converts them. */
const SEND_LIMIT = 4 * 1024 * 1024;
async function shrink(file: File): Promise<File> {
  if (file.size <= SEND_LIMIT || file.size > 8 * 1024 * 1024) return file;
  const bitmap = await createImageBitmap(file);
  for (const [side, quality] of [[2560, 0.92], [2560, 0.8], [1920, 0.8]] as const) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(bitmap.width * scale), height: Math.round(bitmap.height * scale) });
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    // Browsers that cannot write WebP answer with PNG, which keeps transparency too.
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", quality));
    if (blob && blob.size <= SEND_LIMIT) { bitmap.close(); return new File([blob], file.name, { type: blob.type }); }
  }
  bitmap.close();
  throw new Error("too large");
}

/** Not a <form>: it is also used inside other forms, where nesting is invalid. */
export function Uploader({ onDone }: { onDone?: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false), [errors, setErrors] = useState<Record<string, string>>({});
  const toast = useToast(), router = useRouter();
  const send = async () => {
    const data = new FormData();
    box.current!.querySelectorAll<HTMLInputElement>("input").forEach((i) => { if (i.type === "file") { if (i.files?.[0]) data.set("file", i.files[0]); } else if (i.type === "checkbox") { if (i.checked) data.set(i.dataset.n!, "on"); } else data.set(i.dataset.n!, i.value); });
    setBusy(true);
    const file = data.get("file");
    let r: Result;
    if (file instanceof File && file.size > 8 * 1024 * 1024) r = { ok: false, message: "Pictures can be up to 8 MB.", fields: { file: "Pictures can be up to 8 MB" } };
    else try { if (file instanceof File) data.set("file", await shrink(file)); r = await uploadMedia(data); }
    catch { r = { ok: false, message: "The upload did not finish. Try a smaller picture, or save it as a JPEG first." }; }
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
  return <div className="picker">{now ? <Pic src={now.url} alt={now.alt} width={now.width} height={now.height} sizes="160px" /> : field.value ? <span>Picture selected</span> : null}
    <div className="row"><button type="button" id={id} className="b" onClick={() => dialog.current?.showModal()}>{field.value ? "Change picture" : "Choose picture"}</button>{field.value && <button type="button" className="b" onClick={() => pick("")}>Remove</button>}</div>
    <dialog ref={dialog} className="library"><div className="row between"><h2>Choose a picture</h2><button type="button" className="b" onClick={() => dialog.current?.close()}>Close</button></div>
      <details open={!media.length}><summary>Upload a new one</summary><Uploader onDone={pick} /></details>
      <ul className="thumbs">{media.map((m) => <li key={m.id}><button type="button" onClick={() => pick(m.id)} aria-pressed={m.id === field.value}><Pic src={m.url} alt={m.alt} width={m.width} height={m.height} sizes="200px" /></button></li>)}</ul></dialog></div>;
}
