"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { declineRequest, type Result } from "@/app/admin/actions";
import { useToast } from "./Chrome";
export function Decline({ id, title }: { id: string; title: string }) {
  const [note, setNote] = useState(""), [busy, setBusy] = useState(false), dialog = useRef<HTMLDialogElement>(null), toast = useToast(), router = useRouter();
  const go = async () => { setBusy(true); let r: Result; try { r = await declineRequest(id, note); } catch { r = { ok: false, message: "The server did not answer. Try again." }; } setBusy(false); toast(r); dialog.current?.close(); router.refresh(); };
  return <><button type="button" className="b danger" onClick={() => dialog.current?.showModal()}>Decline</button><dialog ref={dialog} className="ask"><h2>Decline this change?</h2><p>{title}. Nothing changes on the website.</p><label>Reason, if you want to give one<textarea rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></label><div className="row"><button type="button" className="b" onClick={() => dialog.current?.close()}>Go back</button><button type="button" className="b danger" disabled={busy} onClick={go}>Decline change</button></div></dialog></>;
}
