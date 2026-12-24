"use client";
import { ArrowLeftRight, Check, ChevronLeft, ChevronRight, LogOut, Plus, RotateCw, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as Drag } from "react";
import type { Board, Rack, Shirt as Design } from "@/lib/vote/server";
import { CLOSE, pictureUrl, RACK, SPOT } from "./pictures";
import { Shirt, type Pose3D } from "./Shirt";

const PLACES = ["1st", "2nd", "3rd"] as const, WORDS = ["first", "second", "third"] as const;
interface Me extends Rack { email: string | null; vote: string[] | null; privacy?: string }
type Picks = [string | null, string | null, string | null];
const NONE: Picks = [null, null, null];
const when = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
const keep = { get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* storage blocked: the page still works, it only forgets */ } } };
const REFUSED: Record<string, string> = {
  domain: "That is not a campus Google account. Sign in with your @vitap.ac.in or @vitapstudent.ac.in address.",
  google: "Google sign-in did not finish. Try again.", setup: "Voting is not switched on yet.",
  signin: "Your sign-in has run out. Sign in again; your three shirts are still here.", closed: "Voting is closed.", slow: "Too many tries. Wait a minute, then try again.",
  human: "The robot check did not pass. Try again.", picks: "One of these shirts is no longer in the vote. Pick another.", account: "This Google account cannot vote.",
  refused: "The vote was not sent from this page. Reload it and try again.", unsaved: "Your vote was not saved. Try again.", offline: "No connection. Your vote was not sent. Try again.",
};
/** How many shirts are on the rack at a time: fills rows of two, three and four. */
const PAGE = 12;
/** Everyone sees the designs in a different order, and a new one each time they open the page, so being first on the rack helps no design. */
let seed = 0;
function shuffle(list: Design[]): Design[] {
  seed ||= 1 + Math.floor(Math.random() * 2 ** 31);
  let s = seed; const next = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a;
}

async function fetchAll(at: string): Promise<{ got: Board; who: Me } | null> {
  try {
    const [b, m] = await Promise.all([fetch(`${at}/board.json`), fetch(`${at}/me`, { cache: "no-store" })]);
    if (!b.ok || !m.ok) return null;
    const got = (await b.json()) as Board, who = (await m.json()) as Me; return { got, who: { ...who, shirts: shuffle(who.shirts) } };
  } catch { return null; }
}

export function Vote() {
  const [base, setBase] = useState(""), [board, setBoard] = useState<Board | null>(null), [me, setMe] = useState<Me | null>(null), [down, setDown] = useState(false);
  const [picks, setPicks] = useState<Picks>(NONE), [held, setHeld] = useState<number | null>(null), [close, setClose] = useState<string | null>(null), [note, setNote] = useState(""), [bad, setBad] = useState(""), [ask, setAsk] = useState(false), [won, setWon] = useState(false), [again, setAgain] = useState(false), [page, setPage] = useState(0);
  const rack = useRef<HTMLDivElement>(null);
  const from = useRef(new Map<string, DOMRect>());
  const take = useCallback((r: Awaited<ReturnType<typeof fetchAll>>) => { setDown(!r); if (r) { setBoard(r.got); setMe(r.who); } }, []);
  const load = async (at: string) => take(await fetchAll(at));
  const save = (p: Picks) => { setPicks(p); keep.set("shirt-picks", JSON.stringify(p)); };
  useEffect(() => {
    const at = location.pathname.replace(/\/$/, ""), q = new URLSearchParams(location.search);
    void fetchAll(at).then((r) => {
      setBase(at); take(r); if (!r) return;
      let saved = NONE; try { const v = JSON.parse(keep.get("shirt-picks") ?? "null") as unknown; if (Array.isArray(v) && v.length === 3) saved = v.map((x) => (r.who.shirts.some((s) => s.id === x) ? (x as string) : null)) as Picks; } catch { /* start fresh */ }
      if (r.who.vote) { saved = NONE; keep.set("shirt-picks", JSON.stringify(NONE)); setAgain(q.has("in")); } // a saved vote is final, so new picks are thrown away
      setPicks(saved);
      if (q.has("no")) setBad(REFUSED[q.get("no")!] ?? REFUSED.google!);
      else if (q.has("in") && r.who.email && !r.who.vote && r.got.open && saved.every(Boolean)) setAsk(true); // they had picked all three when their sign-in ran out
      if (location.search) history.replaceState(null, "", location.pathname);
    });
  }, [take]);

  const list = useMemo(() => { const all = me?.shirts ?? []; return me?.results ? me.results.map((r) => all.find((s) => s.id === r.id)).filter((d): d is Design => !!d) : all; }, [me]);
  const shirts = useMemo(() => new Map(list.map((s) => [s.id, s])), [list]);
  const voted = !!me?.vote, mine = voted ? (me!.vote as Picks) : picks, results = me?.results, inside = !!me?.email, playing = inside && !!board?.open && !voted, left = picks.filter((p) => !p).length;
  const toggle = (d: Design, el?: Element | null) => {
    const at = picks.indexOf(d.id), p = [...picks] as Picks; setBad(""); setHeld(null);
    if (at >= 0) { p[at] = null; save(p); return setNote(`No. ${d.n} taken back. ${PLACES[at]} is free.`); }
    const free = p.indexOf(null);
    if (free < 0) return setNote("All three spotlights are full. Take one shirt back first.");
    if (el) from.current.set(d.id, el.getBoundingClientRect());
    p[free] = d.id; save(p); setNote(`No. ${d.n} is ${WORDS[free]}.`);
  };
  const swap = (a: number, b: number) => { setHeld(null); if (a === b) return; const p = [...picks] as Picks; [p[a], p[b]] = [p[b]!, p[a]!]; save(p); const d = shirts.get(p[b] ?? ""); if (d) setNote(`No. ${d.n} moved to ${WORDS[b]}.`); };
  const top = results?.length ? (results.slice(0, 3).map((r) => r.id) as Picks) : null, shown = top ?? mine;
  const pages = Math.max(1, Math.ceil(list.length / PAGE)), now = Math.min(page, pages - 1), first = now * PAGE;
  // the next page's small pictures come in while this one is being looked at, unless the visitor is saving data
  useEffect(() => {
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const t = setTimeout(() => { for (const d of list.slice(first + PAGE, first + 2 * PAGE)) new Image().src = pictureUrl(d.front, RACK); }, 2500); return () => clearTimeout(t);
  }, [list, first]);
  const leaf = (to: number) => { setPage(to); setNote(`Page ${to + 1} of ${pages}.`); rack.current?.scrollIntoView({ block: "start" }); rack.current?.querySelector("h2")?.focus({ preventScroll: true }); };
  const settled = (r: string) => {
    if (r === "counted") { setMe((m) => m && { ...m, vote: picks as string[] }); save(NONE); setAsk(false); setWon(true); setNote("Your vote is in."); return; }
    setAsk(false); if (r === "already") { save(NONE); setAgain(true); setNote("You have already voted."); void load(base); return; }
    setBad(REFUSED[r] ?? REFUSED.unsaved!); if (r === "signin") setMe((m) => m && { ...m, email: null }); if (r === "closed" || r === "picks") void load(base);
  };
  const title = !board || !me ? "Your T-shirt, your vote" : !inside ? (board.announced ? "The campus has chosen" : board.open ? "Your T-shirt, your vote" : board.soon ? "Voting opens soon" : "Voting is closed") : results ? "The campus has chosen" : voted ? (again ? "You have already voted" : "Your vote is in") : board.open ? "Put your top three in the spotlight" : board.soon ? "Voting opens soon" : "Voting is closed";
  const line = !board || !me ? "" : !inside ? (board.announced ? "The votes are counted." : board.open ? `Sign in, look at every design, then choose your top three.${board.closes ? ` Voting closes ${when(board.closes)}.` : ""}` : board.soon && board.opens ? `Come back on ${when(board.opens)}.` : "Nobody can vote right now.") : results ? `The ${top?.length === 3 ? "three most loved designs" : "results"}, picked by VIT-AP.` : voted ? (again ? "Your first vote stands and cannot be changed. These are the three you chose. Nothing you picked after that was counted." : "Thank you. These are the three you chose. A vote cannot be changed.") : board.open ? `Pick three shirts, put your favourite first, then lock them in. You vote once.${board.closes ? ` Voting closes ${when(board.closes)}.` : ""}` : board.soon && board.opens ? `Come back on ${when(board.opens)}. You can look around until then.` : me.shirts.length ? "You can still look at the shirts." : "The shirts are not here yet.";

  return <main className="vt" data-won={won || undefined}>
    <div className="vt-stage">
      <header>
        {/* eslint-disable @next/next/no-img-element -- tiny, already WebP */}
        <span className="vt-plate"><img src="/brand/vitopia-logo.webp" alt="VITopia" width={90} height={36} /><img src="/brand/vitap-university.webp" alt="VIT-AP University" width={90} height={28} /></span>
        <img className="vt-ring" src="/vote/ring.svg" alt="" width={600} height={600} />
        {/* eslint-enable @next/next/no-img-element */}
        {me?.email && <span className="vt-who"><span>{me.email}</span><button type="button" onClick={async () => { await fetch(`${base}/leave`, { method: "POST" }).catch(() => {}); save(NONE); setWon(false); setAgain(false); void load(base); }}><LogOut size={16} aria-hidden />Sign out</button></span>}
      </header>
      <div className="vt-say"><h1>{title}</h1><p>{line}</p></div>
      {!inside ? <Waiting /> : <Stage picks={shown} shirts={shirts} held={held} setHeld={setHeld} swap={swap} drop={(d) => toggle(d)} look={(id) => setClose(id)} play={playing} from={from} hidden={voted && !shown.some(Boolean)} />}
      <div className="vt-act">
        {inside && bad && <p className="vt-bad" role="alert">{bad}</p>}
        {down ? <p className="vt-bad" role="alert">The shirts did not load. <button type="button" className="vt-b" onClick={() => void load(base || location.pathname.replace(/\/$/, ""))}><RotateCw size={18} aria-hidden />Try again</button></p>
          : playing && (left ? <p className="vt-left">{left === 3 ? "Three spotlights are waiting." : `${left} more to pick.`}</p>
            : <button type="button" className="vt-b vt-lock" onClick={() => { setBad(""); setAsk(true); }}>Lock in my top 3</button>)}
      </div>
      <p className="sr-only" role="status">{note}</p>
      {won && <Confetti />}
    </div>
    <div className="vt-rack" id="shirts" ref={rack}>
      {board && me && !inside && <Gate board={board} me={me} base={base} bad={bad} />}
      {inside && list.length > 0 && <><div className="vt-rackhead"><h2 tabIndex={-1}>{results ? "Every shirt" : `${list.length} shirts`}</h2><p>{results ? "In order of points." : "Tap a shirt to turn it around. The order is random each time."}</p></div>
        <ul key={now}>{list.slice(first, first + PAGE).map((d, i) => <Card key={d.id} d={d} i={i} place={results ? -1 : mine.indexOf(d.id)} play={playing} full={!left} points={results?.find((r) => r.id === d.id)?.points} open={() => setClose(d.id)} pick={(el) => toggle(d, el)} />)}</ul>
        {pages > 1 && <nav className="vt-pages" aria-label="More shirts"><button type="button" className="vt-b vt-quiet" disabled={now === 0} onClick={() => leaf(now - 1)}><ChevronLeft size={20} aria-hidden />Back</button><span>Page {now + 1} of {pages}</span><button type="button" className="vt-b" disabled={now === pages - 1} onClick={() => leaf(now + 1)}>Next<ChevronRight size={20} aria-hidden /></button></nav>}</>}
    </div>
    {close && shirts.get(close) && board && <Close d={shirts.get(close)!} list={list} place={mine.indexOf(close)} play={playing} full={!left} go={(id) => { setClose(id); const at = list.findIndex((d) => d.id === id); if (at >= 0) setPage(Math.floor(at / PAGE)); }} pick={(d) => { toggle(d); setClose(null); }} />}
    {ask && inside && board && <Cast picks={picks.map((p) => shirts.get(p ?? "")).filter((d): d is Design => !!d)} ranked={board.ranked} siteKey={board.siteKey} base={base} email={me?.email ?? ""} settled={settled} close={() => setAsk(false)} />}
  </main>;
}

function Card({ d, i, place, play, full, points, open, pick }: { d: Design; i: number; place: number; play: boolean; full: boolean; points?: number; open: () => void; pick: (el: Element | null) => void }) {
  const box = useRef<HTMLLIElement>(null), over = useRef(false), yaw = useRef(0);
  const pose = useRef<Pose3D>((t, still) => { const p = i * 1.7, to = over.current && d.back ? Math.PI : 0; yaw.current = still ? to : yaw.current + (to - yaw.current) * 0.13; return { yaw: yaw.current + (still ? (i % 2 ? 0.3 : -0.3) : Math.sin(t * 0.55 + p) * 0.34), pitch: still ? 0 : Math.sin(t * 0.4 + p) * 0.04, roll: still ? 0 : Math.sin(t * 0.5 + p) * 0.02, lift: still ? 0 : Math.sin(t * 0.9 + p) * 0.035, time: t + p }; });
  return <li ref={box} className="vt-card" data-design={d.id} data-in={(play && place >= 0) || undefined} style={{ "--d": `${(i % 7) * -0.9}s` } as CSSProperties}>
    <button type="button" className="vt-look" aria-label={`Look at shirt ${d.n}`} onClick={open} onPointerEnter={(e) => { if (e.pointerType === "mouse") over.current = true; }} onPointerLeave={() => { over.current = false; }}><Shirt design={d} width={RACK} rack pose={pose} /></button>
    <div><b>No. {d.n}</b>{points !== undefined && <span>{points} {points === 1 ? "point" : "points"}</span>}
      {play && (place >= 0 ? <button type="button" className="vt-pick" aria-label={`Take back shirt ${d.n}`} onClick={() => pick(null)}><Undo2 size={18} aria-hidden />{PLACES[place]}</button>
        : <button type="button" className="vt-pick" aria-label={`Pick shirt ${d.n}`} disabled={full} onClick={() => pick(box.current?.querySelector(".sh") ?? null)}><Plus size={18} aria-hidden />Pick</button>)}</div></li>;
}

function Stage({ picks, shirts, held, setHeld, swap, drop, look, play, from, hidden }: { picks: Picks; shirts: Map<string, Design>; held: number | null; setHeld: (i: number | null) => void; swap: (a: number, b: number) => void; drop: (d: Design) => void; look: (id: string) => void; play: boolean; from: React.RefObject<Map<string, DOMRect>>; hidden: boolean }) {
  const spots = useRef<HTMLOListElement>(null), next = picks.indexOf(null);
  // Each shirt flies from wherever it was a moment ago: its place on the rack, or another spotlight
  useLayoutEffect(() => {
    const seen = from.current, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const el of spots.current?.querySelectorAll<HTMLElement>("[data-shirt]") ?? []) {
      const id = el.dataset.shirt!, a = seen.get(id), b = el.getBoundingClientRect();
      if (a && !still && Math.hypot(a.x - b.x, a.y - b.y) > 4) { const x = a.x + a.width / 2 - b.x - b.width / 2, y = a.y + a.height / 2 - b.y - b.height / 2, k = a.width / b.width; el.animate([{ transform: `translate(${x}px,${y}px) scale(${k})` }, { transform: `translate(${x * 0.45}px,${y * 0.45 - 70}px) scale(${(k + 1.25) / 2})`, offset: 0.5 }, { transform: "none" }], { duration: 850, easing: "cubic-bezier(.45,.05,.2,1)" }); }
      seen.delete(id);
    }
    return () => { /* the next change reads these places */ };
  }, [picks, from]);
  const remember = () => { for (const el of spots.current?.querySelectorAll<HTMLElement>("[data-shirt]") ?? []) from.current.set(el.dataset.shirt!, el.getBoundingClientRect()); };
  const drag = useRef<{ i: number; x: number; y: number; el: HTMLElement; on: boolean } | null>(null), skip = useRef(false);
  const start = (i: number) => (e: Drag<HTMLElement>) => { skip.current = false; if (play && picks[i] && e.button === 0) drag.current = { i, x: e.clientX, y: e.clientY, el: e.currentTarget.querySelector<HTMLElement>("[data-shirt]")!, on: false }; };
  const move = (e: Drag<HTMLElement>) => { const d = drag.current; if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (!d.on && Math.hypot(x, y) > 8) { d.on = true; e.currentTarget.setPointerCapture(e.pointerId); } if (d.on) d.el.style.transform = `translate(${x}px,${y}px) scale(1.06)`; };
  const end = (e: Drag<HTMLElement>) => {
    const d = drag.current; drag.current = null; if (!d?.on) return; skip.current = true; remember(); d.el.style.transform = "";
    const to = [...(spots.current?.children ?? [])].findIndex((li) => { const r = li.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 40 && e.clientY <= r.bottom + 40; });
    if (e.type === "pointerup" && to >= 0 && to !== d.i) swap(d.i, to);
  };
  const tap = (i: number) => { if (skip.current) { skip.current = false; return; } if (!play) { if (picks[i]) look(picks[i]); return; } if (held === null) { if (picks[i]) setHeld(i); } else { remember(); swap(held, i); } };
  if (hidden) return <div className="vt-thanks" aria-hidden><Check size={64} strokeWidth={2.5} /></div>;
  return <ol className="vt-spots" ref={spots}>{picks.map((id, i) => { const d = shirts.get(id ?? ""); return <li key={i} data-place={i + 1} data-lit={!!d || undefined} data-shirt-in={(!!d && play) || undefined} data-next={(play && i === next) || undefined} data-held={held === i || undefined}>
    <span className="vt-beam" aria-hidden /><span className="vt-pool" aria-hidden />
    <button type="button" className="vt-spot" disabled={!d && held === null} aria-label={d ? (play ? (held === null ? `${PLACES[i]}: shirt ${d.n}. Move it` : held === i ? "Leave it here" : `Swap with shirt ${d.n}`) : `${PLACES[i]}: shirt ${d.n}`) : held === null ? `${PLACES[i]} is empty` : `Move to ${WORDS[i]}`} onClick={() => tap(i)} onPointerDown={start(i)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      {d ? <span key={d.id} data-shirt={d.id} className="vt-hang"><Spot d={d} i={i} /></span> : <span className="vt-num" aria-hidden>{i + 1}</span>}</button>
    <span className="vt-tag"><b>{PLACES[i]}</b>{d && <span>No. {d.n}</span>}{d && play && <button type="button" aria-label={`Take back shirt ${d.n}`} onClick={() => drop(d)}><X size={16} aria-hidden /></button>}</span></li>; })}
    {play && held !== null && <li className="vt-hint"><ArrowLeftRight size={17} aria-hidden />Tap another spotlight to swap</li>}</ol>;
}
function Spot({ d, i }: { d: Design; i: number }) {
  const [spun] = useState(() => performance.now()), pose = useRef<Pose3D>((t, still) => ({ yaw: still ? 0.2 : Math.sin(t * 0.5 + i) * 0.42, pitch: still ? 0 : Math.sin(t * 0.4 + i) * 0.03, lift: still ? 0 : Math.sin(t * 0.85 + i * 2) * 0.03, time: t + i, zoom: 1.14 }));
  return <Shirt design={d} width={SPOT} pose={pose} spun={spun} />;
}

/** A native dialog: it keeps the keyboard inside, closes with Escape and gives focus back. */
function Sheet({ label, close, className = "", children }: { label: string; close: () => void; className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current!; d.showModal(); return () => d.close(); }, []);
  return <dialog ref={box} className={`vt-sheet ${className}`} aria-label={label} onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (e.target === box.current) close(); }}><div><button type="button" className="vt-x" aria-label="Close" onClick={close}><X size={22} aria-hidden /></button>{children}</div></dialog>;
}

/** The close view: turn the shirt with a finger, the mouse or the arrow keys. */
function Close({ d, list, place, play, full, go, pick }: { d: Design; list: Design[]; place: number; play: boolean; full: boolean; go: (id: string | null) => void; pick: (d: Design) => void }) {
  const s = useRef({ yaw: 0.25, to: 0.25, pitch: 0, speed: 0, held: false, x: 0, y: 0, since: 0 }), at = list.indexOf(d), step = (n: number) => go(list[(at + n + list.length) % list.length]!.id), [back, setBack] = useState(false);
  const pose = useRef<Pose3D>((t, still) => { const v = s.current; if (!v.held) { v.to += v.speed; v.speed *= 0.94; v.pitch *= 0.95; } v.yaw += (v.to - v.yaw) * (still ? 1 : 0.16); return { yaw: v.yaw + (still || v.held ? 0 : Math.sin(t * 0.6) * 0.16), pitch: v.pitch, lift: still ? 0 : Math.sin(t * 0.9) * 0.02, time: t, zoom: 1.06 }; });
  const flip = () => { const v = s.current, b = !back; v.speed = 0; v.to = (Math.round(v.to / (2 * Math.PI)) + (b ? 0.5 : 0)) * 2 * Math.PI + 0.2; setBack(b); };
  return <Sheet label={`Shirt ${d.n}`} close={() => go(null)} className="vt-close">
    <div className="vt-turn" role="img" aria-label={`Shirt ${d.n}, ${back ? "back" : "front"}`} onPointerDown={(e) => { const v = s.current; v.held = true; v.speed = 0; v.x = e.clientX; v.y = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { const v = s.current; if (!v.held) return; const dx = (e.clientX - v.x) * 0.011; v.to += dx; v.speed = dx * 0.5; v.pitch = Math.max(-0.5, Math.min(0.5, v.pitch + (e.clientY - v.y) * 0.004)); v.x = e.clientX; v.y = e.clientY; }} onPointerUp={() => { s.current.held = false; }} onPointerCancel={() => { s.current.held = false; }}>
      <span className="vt-pool" aria-hidden /><Shirt key={d.id} design={d} width={CLOSE} pose={pose} /></div>
    <div className="vt-row"><button type="button" className="vt-i" aria-label="Previous shirt" onClick={() => step(-1)}><ChevronLeft aria-hidden /></button><h2>No. {d.n}</h2><button type="button" className="vt-i" aria-label="Next shirt" onClick={() => step(1)}><ChevronRight aria-hidden /></button></div>
    <div className="vt-row"><button type="button" className="vt-b vt-quiet" onClick={flip}><RotateCw size={18} aria-hidden />{back ? "See the front" : "See the back"}</button>
      {play && <button type="button" className="vt-b" disabled={place < 0 && full} onClick={() => pick(d)}>{place >= 0 ? `Take back from ${PLACES[place]}` : full ? "Spotlights are full" : "Put it in the spotlight"}</button>}</div></Sheet>;
}

/** What people see first. The shirts are not on the page, or sent to it, until someone signs in. */
function Gate({ board, me, base, bad }: { board: Board; me: Me; base: string; bad: string }) {
  return <section className="vt-gate"><h2>{board.announced ? "Sign in to see the results" : "Sign in to see the shirts"}</h2>
    {board.ready ? <><p>Use your @vitap.ac.in or @vitapstudent.ac.in Google account. Each person votes once.</p>
      {bad && <p className="vt-bad" role="alert">{bad}</p>}
      <a className="vt-b" href={`${base}/google`}>Continue with Google</a></> : <p>Voting is not switched on yet.</p>}
    {me.privacy && <p className="vt-fine"><a href={me.privacy} target="_blank" rel="noopener">What we keep about you</a></p>}</section>;
}
const Waiting = () => <ol className="vt-spots" aria-hidden>{[1, 2, 3].map((n) => <li key={n} data-place={n} data-lit><span className="vt-beam" /><span className="vt-pool" /><span className="vt-spot"><span className="vt-ghost"><span>?</span></span></span><span className="vt-tag"><b>{PLACES[n - 1]}</b></span></li>)}</ol>;

interface Turnstile { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void }
function Cast({ picks, ranked, siteKey, base, email, settled, close }: { picks: Design[]; ranked: boolean; siteKey: string | null; base: string; email: string; settled: (r: string) => void; close: () => void }) {
  const [pass, setPass] = useState(""), [busy, setBusy] = useState(false), [stuck, setStuck] = useState(false), slot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!siteKey) return; let id = "", gone = false; const w = window as unknown as { turnstile?: Turnstile };
    const show = () => { if (!gone && slot.current && w.turnstile) id = w.turnstile.render(slot.current, { sitekey: siteKey, action: "vote", theme: "light", size: "flexible", callback: (t: string) => { setPass(t); setStuck(false); }, "expired-callback": () => setPass(""), "error-callback": () => { setPass(""); setStuck(true); } }); };
    if (w.turnstile) show(); else { const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true; s.onload = show; s.onerror = () => setStuck(true); document.head.append(s); }
    return () => { gone = true; if (id) w.turnstile?.remove(id); };
  }, [siteKey]);
  const send = async () => {
    setBusy(true); let r = "offline";
    try { r = ((await (await fetch(`${base}/cast`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ picks: picks.map((d) => d.id), pass }) })).json()) as { result: string }).result; } catch { /* a second try is safe: the database counts one vote for each person */ }
    settled(r);
  };
  return <Sheet label="Lock in your vote" close={() => { if (!busy) close(); }}><h2>Lock in these three?</h2><p>You are voting as {email}. A vote is final and cannot be changed afterwards.</p>
    <ol className="vt-final">{picks.map((d, i) => <li key={d.id}><b>{PLACES[i]}</b><Still d={d} /><span>No. {d.n}{ranked && <small>{3 - i} {i === 2 ? "point" : "points"}</small>}</span></li>)}</ol>
    {siteKey && <div className="vt-check" ref={slot} />}{stuck && <p role="alert" className="vt-bad">The robot check did not load. Turn off any ad blocker for this page, then open this again.</p>}
    <div className="vt-row"><button type="button" className="vt-b vt-quiet" disabled={busy} onClick={close}>Go back</button><button type="button" className="vt-b" disabled={busy || picks.length !== 3 || (!!siteKey && !pass)} onClick={send}>{busy ? "Sending" : siteKey && !pass ? "Checking" : "Cast my vote"}</button></div></Sheet>;
}
function Still({ d }: { d: Design }) { const pose = useRef<Pose3D>((t, still) => ({ yaw: still ? 0.2 : Math.sin(t * 0.6 + d.n) * 0.3, time: t })); return <Shirt design={d} width={RACK} pose={pose} />; }

const Confetti = () => <span className="vt-confetti" aria-hidden>{Array.from({ length: 46 }, (_, i) => <i key={i} style={{ "--x": `${(i * 37) % 100}%`, "--w": `${((i * 53) % 40) - 20}vw`, "--t": `${1.9 + ((i * 29) % 16) / 10}s`, "--r": `${(i * 97) % 720}deg`, "--e": `${((i * 13) % 9) / 14}s` } as CSSProperties} />)}</span>;
