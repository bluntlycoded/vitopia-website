"use client";
import { motion } from "motion/react";
import Link from "@/components/shared/Link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { pictureUrl } from "@/components/vote/pictures";
import type { Live, LiveVote } from "@/lib/admin/live";
import { formatIst } from "@/lib/time";

const EVERY = 15_000, SLOW = 60_000, num = new Intl.NumberFormat("en-IN"), n = (v: number) => num.format(v), short = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
type State = "ok" | "late" | "out";

/** Asks again every 15 seconds while someone is looking, and at once when they come back to it. */
function useLive(first: Live) {
  const [now, setNow] = useState(first), [state, setState] = useState<State>("ok"), busy = useRef(false);
  const ask = useCallback(async (): Promise<State> => {
    if (busy.current) return "ok";
    busy.current = true;
    try {
      const r = await fetch("/vitapadmins/live.json", { cache: "no-store" });
      if (r.status === 401 || r.status === 403) { setState("out"); return "out"; }
      if (!r.ok) throw new Error();
      setNow(await r.json() as Live); setState("ok"); return "ok";
    } catch { setState("late"); return "late"; } finally { busy.current = false; }
  }, []);
  useEffect(() => {
    let timer = 0, over = false;
    const next = (ms: number) => { clearTimeout(timer); if (!over) timer = window.setTimeout(go, ms); };
    const go = async () => { if (document.hidden) return; const s = await ask(); if (s !== "out") next(s === "late" ? SLOW : EVERY); };
    const back = () => { if (document.hidden) clearTimeout(timer); else void go(); };
    next(EVERY); document.addEventListener("visibilitychange", back); addEventListener("online", back);
    return () => { over = true; clearTimeout(timer); document.removeEventListener("visibilitychange", back); removeEventListener("online", back); };
  }, [ask]);
  return { now, state, ask };
}
const Big = ({ label, v, from }: { label: string; v: number; /** What it was when the page opened. */ from?: number }) => <div><dt>{label}</dt><dd>{n(v)}{from !== undefined && v > from && <ins>{n(v - from)} more<span className="sr-only"> since you opened this</span></ins>}</dd></div>;
const Part = ({ id, title, note, children }: { id: string; title: string; note?: ReactNode; children: ReactNode }) => <section className={`lv-${id}`} aria-labelledby={`lv-${id}`}><h2 id={`lv-${id}`}>{title}</h2>{note && <p className="lv-note">{note}</p>}{children}</section>;
const Rows = ({ rows, of }: { rows: { k: string; n: number }[]; of: string }) => { const most = Math.max(1, ...rows.map((r) => r.n)); return <ol className="lv-rows" aria-label={of}>{rows.map((r) => <li key={r.k}><span>{r.k}</span><b>{n(r.n)}</b><i style={{ width: `${(r.n / most) * 100}%` }} aria-hidden /></li>)}</ol>; };

function Race({ v, was }: { v: LiveVote; was?: LiveVote }) {
  const c = v.counts, unit = c?.duel ? "votes" : "points", of = (r: { top: number; points: number }) => (c?.duel ? r.top : r.points), most = Math.max(1, ...(c?.rows.map(of) ?? []));
  return <div className="lv-race"><h3>{v.name}</h3><p className="lv-when" data-on={v.open}>{v.when}{v.turn && <><br />{v.turn}</>}</p>
    {c && <><dl className="lv-nums"><Big label="Voted" v={c.voters} from={was?.counts?.voters} /><Big label="Students" v={c.students} /><Big label="Staff" v={c.staff} /></dl>
      {c.voters > 0 ? <ol className="lv-designs" aria-label={`${v.name}, most ${unit} first`}>{c.rows.map((r, i) => <motion.li key={r.id} layout transition={{ duration: 0.5 }} data-first={i === 0 && of(r) > 0}>
        {/* eslint-disable-next-line @next/next/no-img-element -- small, resized by the site itself */}
        <em>{i + 1}</em>{r.url ? <img src={pictureUrl(r.url, 96)} alt="" width={45} height={60} loading="lazy" draggable={false} /> : <u />}<span><b>{r.title}</b><small>No. {r.number}</small></span><strong>{n(of(r))}<small> {of(r) === 1 ? unit.slice(0, -1) : unit}</small></strong><i style={{ width: `${(of(r) / most) * 100}%` }} aria-hidden /></motion.li>)}</ol> : <p className="lv-none">No votes yet.</p>}
      {c.last && <p className="lv-note">Last vote {formatIst(c.last, "time")}, {formatIst(c.last, "dayMonth")}</p>}</>}</div>;
}
const Week = ({ days }: { days: { day: string; label: string; n: number }[] }) => { const most = Math.max(1, ...days.map((d) => d.n)), top = days.findIndex((d) => d.n === most); return <ol className="lv-week" aria-label="Page views, last 7 days">{days.map((d, i) => <li key={d.day} title={`${d.label}: ${n(d.n)}`}><span className={i === top || i === days.length - 1 ? "" : "sr-only"}>{short.format(d.n)}</span><i style={{ height: `${Math.max(2, (d.n / most) * 100)}%` }} aria-hidden /><small>{d.label.split(",")[0]}</small></li>)}</ol>; };

interface Ask extends Event { prompt(): Promise<void> }
/** Android and Windows offer to keep the page as an app; iPhones do it from the Share menu. */
function Keep({ boss }: { boss: boolean }) {
  const [ask, setAsk] = useState<Ask | null>(null), [how, setHow] = useState<"app" | "apple" | "other" | null>(null), [sent, setSent] = useState("");
  useEffect(() => {
    const on = (e: Event) => { e.preventDefault(); setAsk(e as Ask); }, done = () => setHow("app"); addEventListener("beforeinstallprompt", on); addEventListener("appinstalled", done);
    const t = setTimeout(() => setHow(matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone ? "app" : /iPhone|iPad/.test(navigator.userAgent) ? "apple" : "other"));
    return () => { clearTimeout(t); removeEventListener("beforeinstallprompt", on); removeEventListener("appinstalled", done); };
  }, []);
  const share = async () => { const url = `${location.origin}/vitapadmins/live`; try { if (navigator.share) await navigator.share({ title: "VITOPIA live tracker", url }); else { await navigator.clipboard.writeText(url); setSent("Link copied"); } } catch { /* they closed the menu */ } };
  if (how === null || (how === "app" && !boss)) return null;
  return <Part id="keep" title={how === "app" ? "Share this app" : "Keep this as an app"}>{how === "apple" ? <p>Tap Share in Safari, then Add to Home Screen.</p> : how === "other" && !ask && <p>Open your browser’s menu and choose Install app or Add to Home screen.</p>}
    <p className="lv-do">{ask && how !== "app" && <button type="button" className="b main" onClick={() => { void ask.prompt(); setAsk(null); }}>Install the app</button>}{boss && <button type="button" className="b" onClick={share}>Send the link to a teammate</button>}</p>{boss && <p className="lv-note">They sign in with the account they already have, and see only what their role allows. <span role="status">{sent}</span></p>}</Part>;
}

export function LiveBoard({ first, boss }: { first: Live; boss: boolean }) {
  const { now: d, state, ask } = useLive(first), was = (k: string) => first.votes.find((v) => v.kind === k), races = d.votes.some((v) => v.counts);
  useEffect(() => { try { sessionStorage.setItem("vitopia:live", "1"); } catch { /* then the app may open here once more */ } }, []);
  const site = d.site && (d.site.open ? "The website is open to visitors" : "The website is under maintenance");
  return <><div className="lv-top"><h1>Live tracker</h1><p role="status" className="lv-pulse" data-state={state}>{state === "out" ? <>Your sign-in has ended. <Link href="/vitapadmins/login" prefetch={false}>Sign in again</Link></> : state === "late" ? <>No answer just now. These numbers are from {formatIst(d.at, "time")}. <button type="button" className="linkish" onClick={() => void ask()}>Try again</button></> : `Updated ${formatIst(d.at, "time")}`}</p></div>
    <div className="lv-parts" data-races={races}>
      {d.votes.length > 0 && <Part id="votes" title="Merch vote" note={races ? undefined : "The results have not been shared with your role."}><div className="lv-races">{d.votes.map((v) => <Race key={v.kind} v={v} was={was(v.kind)} />)}</div></Part>}
      <div className="lv-side">
        {d.requests && (d.requests.waiting > 0 || !d.requests.own) && <Part id="asks" title={d.requests.own ? "My requests" : "Approvals"}><p className="lv-line">{d.requests.waiting ? <Link href="/vitapadmins/approvals" prefetch={false}><b>{n(d.requests.waiting)}</b> {d.requests.own ? "waiting for a Super Admin" : "waiting for you"}</Link> : "Nothing is waiting for you."}</p></Part>}
        {d.visits && <Part id="visits" title="Visitors" note={site}><dl className="lv-nums"><Big label="Page views today" v={d.visits.today} from={first.visits?.today} /><Big label="Yesterday" v={d.visits.yesterday} />{d.clicks && <Big label="Clicks to the Events Portal, 7 days" v={d.clicks.week} from={first.clicks?.week} />}</dl><Week days={d.visits.week} />{d.visits.pages.length > 0 && <><h3>Most opened today</h3><Rows of="Most opened today" rows={d.visits.pages.map((p) => ({ ...p, k: p.k === "/" ? "Home" : p.k.slice(1).replaceAll("/", ", ").replaceAll("-", " ") }))} /></>}</Part>}
        {d.entries && <Part id="entries" title="Sports entries" note={d.entries.open ? "Registration is open" : "Registration is closed"}><dl className="lv-nums"><Big label="Received" v={d.entries.total} from={first.entries?.total} />{d.entries.waiting !== null && <Big label="To check" v={d.entries.waiting} />}{d.entries.confirmed !== null && <Big label="Confirmed" v={d.entries.confirmed} />}</dl>{d.entries.rows.length > 0 && <Rows of="Entries by sport" rows={d.entries.rows} />}</Part>}
        {d.radio && <Part id="radio" title="VITOPIA Radio"><p className="lv-line">{d.radio.last ? <><b>{d.radio.title}</b><br />{formatIst(d.radio.last, "time")}, {formatIst(d.radio.last, "dayMonth")}</> : "Nothing has been sent yet."}</p></Part>}
        {d.server && <Part id="server" title="Server" note={d.server.lines > d.server.most * 0.75 ? "The database is almost full." : undefined}><dl className="lv-nums"><div data-high={d.server.lines > d.server.most * 0.75}><dt>Database connections in use</dt><dd>{n(d.server.lines)} <small>of {n(d.server.most)}</small></dd></div><Big label="Team sign-ins, 24 hours" v={d.server.signIns} /><Big label="Refused sign-ins" v={d.server.refused} /></dl></Part>}
        <Keep boss={boss} /></div></div></>;
}
/** The installed app opens on the tracker, also when it had to ask for a sign-in first: that ends on one of these two pages. Any other page was asked for by name, such as from the app's icon. */
export function AppStart() {
  useEffect(() => { try { if (!matchMedia("(display-mode: standalone)").matches || sessionStorage.getItem("vitopia:live")) return; sessionStorage.setItem("vitopia:live", "1"); if (["/vitapadmins", "/vitapadmins/no-access"].includes(location.pathname) && !location.search) location.replace("/vitapadmins/live"); } catch { /* the dashboard is fine too */ } }, []);
  return null;
}
