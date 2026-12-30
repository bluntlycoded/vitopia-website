"use client";
import { Download } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { deleteShirtVote, downloadShirtResults, findShirtVoters, newShirtRound, saveShirtVote, saveVoteTurns, shareShirtCounts } from "@/app/admin/actions";
import { formatIst } from "@/lib/time";
import type { Kind } from "@/lib/vote/kinds";
import { ActionButton, useToast, useViewOnly } from "./Chrome";

/** Fetches the counts again every ten seconds while the page is on screen. */
export function Live() {
  const router = useRouter();
  useEffect(() => { const t = setInterval(() => { if (!document.hidden && !document.querySelector("dialog[open]")) router.refresh(); }, 10_000); return () => clearInterval(t); }, [router]);
  return <span className="quiet">Updates every 10 seconds</span>;
}
/** Saves the counts of one round as a file that Excel and Google Sheets open. */
export function DownloadResults({ poll }: { poll: string }) {
  const [busy, start] = useTransition(), toast = useToast();
  return <button type="button" className="b" disabled={busy} onClick={() => start(async () => {
    const f = await downloadShirtResults(poll).catch(() => null);
    if (!f) return toast({ ok: false, message: "The results did not download. Try again." });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([f.csv], { type: "text/csv;charset=utf-8" })), download: f.name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  })}><Download size={16} aria-hidden />{busy ? "Preparing" : "Download results"}</button>;
}
const ROLES = [["admin", "Admins"], ["event_admin", "Event Admins"], ["media_admin", "Media Admins"], ["content_admin", "Content Admins"]] as const;
export function WhoSees({ kind, now }: { kind: Kind; now: string[] }) {
  const look = useViewOnly(), [on, setOn] = useState(now), same = on.length === now.length && on.every((r) => now.includes(r));
  return <div className="stack"><fieldset className="checks" disabled={look}><legend className="sr-only">Roles that can see the live results</legend>{ROLES.map(([r, label]) => <label key={r} className="check"><input type="checkbox" checked={on.includes(r)} onChange={(e) => setOn(e.target.checked ? [...on, r] : on.filter((x) => x !== r))} /> {label}</label>)}</fieldset><div className="row"><ActionButton disabled={same} run={() => shareShirtCounts(kind, on)}>Save who can see</ActionButton></div></div>;
}
export function VoteSettings({ kind, p, duel, locked }: { kind: Kind; p: { title: string; opens: string; closes: string; ranked: boolean }; duel: boolean; locked: boolean }) {
  const look = useViewOnly(), [v, setV] = useState(p);
  return <div className="record stack"><fieldset className="grid" disabled={look}><div className="field wide"><label htmlFor="sv-t">Name of this round</label><input id="sv-t" value={v.title} maxLength={80} onChange={(e) => setV({ ...v, title: e.target.value })} /></div>
    <div className="field"><label htmlFor="sv-o">Opens (IST)</label><input id="sv-o" type="datetime-local" value={v.opens} onChange={(e) => setV({ ...v, opens: e.target.value })} /><small>Empty means as soon as you press Open voting.</small></div>
    <div className="field"><label htmlFor="sv-c">Closes by itself (IST)</label><input id="sv-c" type="datetime-local" value={v.closes} onChange={(e) => setV({ ...v, closes: e.target.value })} /><small>Empty means when you press Close voting.</small></div>
    <div className="field wide">{duel ? <b>How votes count</b> : <label htmlFor="sv-r">How votes count</label>}{duel ? <p>One against one: each fight won is 1 point.</p> : <><select id="sv-r" disabled={locked} value={v.ranked ? "ranked" : "equal"} onChange={(e) => setV({ ...v, ranked: e.target.value === "ranked" })}><option value="ranked">1st gets 3 points, 2nd gets 2, 3rd gets 1</option><option value="equal">Every pick gets 1 point</option></select>{locked && <small>Locked, because voting has started.</small>}</>}</div></fieldset>
    <div className="row"><ActionButton className="main" disabled={JSON.stringify(v) === JSON.stringify(p)} run={() => saveShirtVote(kind, v)}>Save</ActionButton></div></div>;
}
interface Slot { batch: number | null; opens: string; closes: string }
/** When each batch votes. The times are kept while the switch is off. */
export function BatchTimes({ now }: { now: { on: boolean; turns: Slot[] } }) {
  const [v, setV] = useState(now), put = (batch: number | null, part: Partial<Slot>) => setV({ ...v, turns: v.turns.map((t) => (t.batch === batch ? { ...t, ...part } : t)) });
  return <div className="stack"><label className="check"><input type="checkbox" checked={v.on} onChange={(e) => setV({ ...v, on: e.target.checked })} /> Give each batch its own voting time</label>
    {v.on && v.turns.map((t) => { const name = t.batch === null ? "Other batches" : `${t.batch} batch`, key = t.batch ?? "rest"; return <fieldset key={key} className="tools batch"><legend>{name}</legend>
      <label>Starts (IST)<input type="datetime-local" value={t.opens} onChange={(e) => put(t.batch, { opens: e.target.value })} /></label>
      <label>Ends (IST)<input type="datetime-local" value={t.closes} onChange={(e) => put(t.batch, { closes: e.target.value })} /></label></fieldset>; })}
    {v.on && <p className="quiet">Leave an end empty and that batch can vote until voting closes. A batch you leave empty votes with the other batches. Staff with an @vitap.ac.in account can vote at any time.</p>}
    <div className="row"><ActionButton className="main" disabled={JSON.stringify(v) === JSON.stringify(now)} run={() => saveVoteTurns(v)}>Save the times</ActionButton></div></div>;
}
export function NewRound({ kind, disabled }: { kind: Kind; disabled: boolean }) {
  const [t, setT] = useState("");
  if (useViewOnly()) return null;
  return <div className="tools"><label>Name of the new round<input value={t} maxLength={80} onChange={(e) => setT(e.target.value)} /></label><ActionButton disabled={disabled || !t.trim()} run={async () => { const r = await newShirtRound(kind, t); if (r.ok) setT(""); return r; }} confirm={{ title: "Start a new round?", body: "Everyone can vote again. This round's votes are kept and stay visible here, and the designs unlock so you can change them.", yes: "Start new round" }}>Start a new round</ActionButton></div>;
}
type Voter = { email: string; at: string };
/** Everyone who voted, with a Delete button for one vote at a time. The list asks for 26 and shows 25, so it knows whether more follow. */
export function Voters({ poll, title, first, now, shown }: { poll: string; title: string; first: Voter[]; now: boolean; shown: boolean }) {
  const [q, setQ] = useState(""), [at, setAt] = useState<{ q: string; page: number; rows: Voter[] } | null>(null), [busy, start] = useTransition(), [no, setNo] = useState(false);
  const { rows, page } = at ?? { rows: first, page: 0 }, used = at?.q ?? "";
  const load = async (search: string, to: number) => { setNo(false); try { setAt(!search && !to ? null : { q: search, page: to, rows: await findShirtVoters(poll, search, to) }); } catch { setNo(true); } };
  return <div className="stack"><form className="tools" onSubmit={(e) => { e.preventDefault(); start(() => load(q.trim(), 0)); }}><label>Find by email<input type="search" value={q} maxLength={120} autoComplete="off" spellCheck={false} onChange={(e) => setQ(e.target.value)} /></label><button className="b" disabled={busy}>Search</button>{at && <button type="button" className="b" disabled={busy} onClick={() => { setQ(""); start(() => load("", 0)); }}>Show all</button>}</form>
    {no && <p role="alert" className="note bad">The list did not load. Try again.</p>}
    {rows.length ? <ul className="lines voters" aria-busy={busy}>{rows.slice(0, 25).map((v) => <li key={v.email}><span><b>{v.email}</b><br /><time className="quiet" dateTime={v.at}>Voted {formatIst(v.at, "dateTime")}</time></span>
      <ActionButton className="danger" disabled={shown} run={async () => { const r = await deleteShirtVote(poll, v.email); if (r.ok && at) await load(used, rows.length === 1 && page ? page - 1 : page); return r; }} confirm={{ title: "Delete this vote?", body: `This removes the vote of ${v.email} from ${title}. It cannot be undone.${now ? " They can vote again while voting is open." : ""}`, yes: "Delete vote" }}>Delete<span className="sr-only"> the vote of {v.email}</span></ActionButton></li>)}</ul> : <p className="empty">{used ? `No voter matches ${used}.` : page ? "No more voters." : "Nobody has voted yet."}</p>}
    {(page > 0 || rows.length > 25) && <div className="row"><button type="button" className="b" disabled={busy || !page} onClick={() => start(() => load(used, page - 1))}>Newer</button><button type="button" className="b" disabled={busy || rows.length < 26} onClick={() => start(() => load(used, page + 1))}>Older</button></div>}</div>;
}
