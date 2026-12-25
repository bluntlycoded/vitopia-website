"use client";
import { useRef, useState } from "react";
import { approveEmail, checkId, decideEntry, mergeCampus, openSports, saveCampus, saveSport, type Result } from "@/app/admin/actions";
import { ActionButton, useToast, useViewOnly } from "./Chrome";
import { useRouter } from "next/navigation";

/** For decisions the players will read a reason for. */
function WithReason({ label, title, body, run, className = "" }: { label: string; title: string; body: string; run: (note: string) => Promise<Result>; className?: string }) {
  const [note, setNote] = useState(""), [busy, setBusy] = useState(false), dialog = useRef<HTMLDialogElement>(null), toast = useToast(), router = useRouter();
  const go = async () => { setBusy(true); let r: Result; try { r = await run(note); } catch { r = { ok: false, message: "The server did not answer. Try again." }; } setBusy(false); toast(r); if (r.ok) { dialog.current?.close(); setNote(""); router.refresh(); } };
  return <><button type="button" className={`b ${className}`} onClick={() => dialog.current?.showModal()}>{label}</button><dialog ref={dialog} className="ask"><h2>{title}</h2><p>{body}</p><label>Reason<textarea rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></label><div className="row"><button type="button" className="b" onClick={() => dialog.current?.close()}>Go back</button><button type="button" className={`b ${className || "main"}`} disabled={busy || note.trim().length < 3} onClick={go}>{label}</button></div></dialog></>;
}
export function IdCheck({ member, status }: { member: { id: string; name: string }; status: string }) {
  return <div className="row">{status !== "checked" && <ActionButton run={() => checkId(member.id, true)} confirm={{ title: `ID checked for ${member.name}?`, body: "Confirm that you have seen their college ID card and that the name, photo, campus and date of birth match.", yes: "It matches" }}>ID matches</ActionButton>}{status !== "rejected" && <WithReason label="Does not match" title={`What does not match for ${member.name}?`} body="The player sees this and can correct their details." run={(n) => checkId(member.id, false, n)} className="danger" />}</div>;
}
export function Decide({ id, status, team, ready }: { id: string; status: string; team: boolean; ready: boolean }) {
  return <div className="row">
    {status === "submitted" && <ActionButton className="main" disabled={!ready} run={() => decideEntry(id, "confirmed")} confirm={{ title: "Confirm this entry?", body: "If the sport has a fee, check the payment on the Events Portal first. Every player gets a QR ticket straight away.", yes: "Confirm entry" }}>Confirm entry</ActionButton>}
    {team && ["submitted", "confirmed"].includes(status) && <WithReason label="Send back" title="Send back to the captain?" body={status === "confirmed" ? "The tickets stop working, and the captain can change the team and send it again." : "The captain can change the team and send it again."} run={(n) => decideEntry(id, "returned", n)} />}
    {status === "submitted" && <WithReason label="Reject" title="Reject this entry?" body="The players are free to enter again. They see your reason." run={(n) => decideEntry(id, "rejected", n)} className="danger" />}
    {status === "confirmed" && <WithReason label="Cancel entry" title="Cancel this confirmed entry?" body="Every ticket stops working at once. The players see your reason." run={(n) => decideEntry(id, "cancelled", n)} className="danger" />}
  </div>;
}
export const MasterSwitch = ({ open }: { open: boolean }) => <ActionButton className={open ? "danger" : "main"} run={() => openSports(!open)} confirm={open ? { title: "Close sports registration?", body: "Nobody can sign up, join a team or send an entry. Existing entries and tickets keep working.", yes: "Close" } : { title: "Open sports registration?", body: "People can register in the portal for every sport that is switched on below.", yes: "Open" }}>{open ? "Close registration" : "Open registration"}</ActionButton>;
export function SportRow({ s }: { s: { id: string; title: string; status: string; division: string; team_size: string; open: boolean; min: number; max: number; saved: boolean; entries: number } }) {
  const look = useViewOnly(), [open, setOpen] = useState(s.open), [min, setMin] = useState(String(s.min)), [max, setMax] = useState(String(s.max));
  const ready = s.division === "men" || s.division === "women", same = s.saved && open === s.open && min === String(s.min) && max === String(s.max);
  return <tr><td><b>{s.title}</b>{s.status !== "published" && <><br /><span className="badge draft">Draft, hidden from students</span></>}{s.team_size && <><br /><span className="quiet">Event page says {s.team_size}</span></>}</td>{ready && look ? <><td>{s.open ? "Taking entries" : "Not taking entries"}</td><td>{s.min === s.max ? s.min : `${s.min} to ${s.max}`}</td></> : ready ? <><td><label className="check"><input type="checkbox" checked={open} onChange={(e) => setOpen(e.target.checked)} /> Taking entries</label></td><td><div className="range"><input type="number" min={1} max={40} value={min} onChange={(e) => setMin(e.target.value)} aria-label={`Fewest players, ${s.title}`} /> to <input type="number" min={1} max={40} value={max} onChange={(e) => setMax(e.target.value)} aria-label={`Most players, ${s.title}`} /></div></td></> : <td colSpan={2}>Set this event to Men or Women first.</td>}<td>{s.entries}</td>{!look && <td className="act">{ready && <ActionButton disabled={same} run={() => saveSport(s.id, open, Number(min), Number(max))}>Save</ActionButton>}</td>}</tr>;
}
export function CampusRow({ c }: { c?: { id: string; name: string; active: boolean } }) {
  const [name, setName] = useState(c?.name ?? ""), [active, setActive] = useState(c?.active ?? true);
  if (useViewOnly()) return c ? <li><span className="grow">{c.name}</span><span className="quiet">{c.active ? "In the list" : "Not in the list"}</span></li> : null;
  return <li><label className="grow"><span className="sr-only">{c ? "Campus name" : "New campus name"}</span><input value={name} maxLength={120} placeholder={c ? "" : "Add a campus or college"} onChange={(e) => setName(e.target.value)} /></label>{c && <label className="check"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> In the list</label>}<ActionButton disabled={name.trim().length < 2 || (!!c && name === c.name && active === c.active)} run={async () => { const r = await saveCampus(c?.id ?? null, name, active); if (r.ok && !c) setName((now) => (now === name ? "" : now)); return r; }}>{c ? "Save" : "Add"}</ActionButton></li>;
}
export function EmailAdd() {
  const [v, setV] = useState("");
  if (useViewOnly()) return null;
  return <li><label className="grow"><span className="sr-only">Email address or domain to approve</span><input value={v} maxLength={200} placeholder="@college.edu or name@college.edu" autoCapitalize="none" spellCheck={false} onChange={(e) => setV(e.target.value)} /></label><ActionButton disabled={v.trim().length < 4} run={async () => { const r = await approveEmail(v); if (r.ok) setV((now) => (now === v ? "" : now)); return r; }}>Approve</ActionButton></li>;
}
export function NewCampus({ c, others }: { c: { id: string; name: string; players: number }; others: { id: string; name: string }[] }) {
  const look = useViewOnly(), [into, setInto] = useState("");
  return <li><span className="grow"><b>{c.name}</b><br /><span className="quiet">{c.players === 1 ? "1 player" : `${c.players} players`}</span></span><ActionButton run={() => saveCampus(c.id, c.name, true)}>Accept</ActionButton>{!look && <label><span className="sr-only">Same as, for {c.name}</span><select value={into} onChange={(e) => setInto(e.target.value)}><option value="">Same as...</option>{others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>}<ActionButton disabled={!into} run={() => mergeCampus(c.id, into)} confirm={{ title: `Move ${c.name}?`, body: `Its players and teams move to ${others.find((o) => o.id === into)?.name ?? ""}. This cannot be undone.`, yes: "Move" }}>Move</ActionButton></li>;
}
