"use client";
import { file } from "@/lib/files";
import { ArrowLeftRight, Check, ChevronLeft, ChevronRight, ImageIcon, Lock, LogOut, Plus, RotateCw, Shirt as ShirtIcon, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as Drag } from "react";
import { type Fights, ranking, resume, score } from "@/lib/vote/fights";
import { capital, forEachKind, isKind, KIND, KINDS, type Kind } from "@/lib/vote/kinds";
import type { Board, Rack, Shirt as Design } from "@/lib/vote/server";
import type { Turn as Slot } from "@/lib/vote/turns";
import { Arena, Order, Rules, Secrets } from "./Duel";
import { CLOSE, pictureUrl, RACK, SPOT } from "./pictures";
import { Shirt, type Pose3D } from "./Shirt";
import { warm } from "./troupe";
import { ease, home, moving, rest, type Turn } from "./turn";

const PLACES = ["1st", "2nd", "3rd"] as const, WORDS = ["first", "second", "third"] as const;
/** votes: what this person saved in each vote, and its designs. Nothing until they sign in. */
interface Me { email: string | null; /** When their batch votes, if that is not now. */ turn?: Slot | null; votes: Record<Kind, Rack & { vote: string[] | null }> | null; privacy?: string }
type Picks = [string | null, string | null, string | null];
const NONE: Picks = [null, null, null];
const when = (iso: string) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
const keep = { get: (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* storage blocked: the page still works, it only forgets */ } } };
const REFUSED: Record<string, string> = {
  domain: "That is not a campus Google account. Sign in with your @vitap.ac.in or @vitapstudent.ac.in address.",
  google: "Google sign-in did not finish. Try again.", setup: "Voting is not switched on yet.",
  signin: "Your sign-in has run out. Sign in again; your picks are still here.", closed: "Voting is closed.", batch: "The time for your batch is over.", slow: "Too many tries. Wait a minute, then try again.",
  human: "The robot check did not pass. Try again.", picks: "One of these designs is no longer in the vote. Pick another.", account: "This Google account cannot vote.",
  refused: "The vote was not sent from this page. Reload it and try again.", unsaved: "Your vote was not saved. Try again.", offline: "No connection. Your vote was not sent. Try again.",
};
/** A design is known by its number alone. The designer's name and registration number are never sent to this page. */
const named = (d: Design) => (d.n ? `${KIND[d.kind].one} ${d.n}` : KIND[d.kind].one); // no number in a round of fights
const Name = ({ d }: { d: Design }) => <b>No. {d.n}</b>;
/** How many designs are on the rack at a time: fills rows of two, three and four. */
const PAGE = 12;
/** The designs with a 3D view come first, then those shown as the designer's own picture. Within each of the two, everyone sees a different order, and a new one each time they open the page. */
let seed = 0;
function shuffle(list: Design[]): Design[] {
  seed ||= 1 + Math.floor(Math.random() * 2 ** 31);
  let s = seed; const next = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  const flat = (d: Design) => Number(d.frontFit === "whole"); return a.sort((x, y) => flat(x) - flat(y)); // sort keeps the shuffled order among equals
}

async function fetchAll(at: string): Promise<{ got: Board; who: Me } | null> {
  try {
    const [b, m] = await Promise.all([fetch(`${at}/board.json`), fetch(`${at}/me`, { cache: "no-store" })]);
    if (!b.ok || !m.ok) return null;
    const got = (await b.json()) as Board, who = (await m.json()) as Me; const { votes } = who; return { got, who: { ...who, votes: votes && forEachKind((k) => ({ ...votes[k], shirts: got.votes[k].duel ? votes[k].shirts : shuffle(votes[k].shirts) /* the server says who meets whom */ })) } };
  } catch { return null; }
}

/** The vote an address asks for. */
const asked = () => KINDS.find((k) => KIND[k].hash === location.hash);
/** start: what the server already knows, for someone who has not signed in. */
export function Vote({ start: known }: { start: { board: Board; base: string; privacy: string } | null }) {
  const [base, setBase] = useState(known?.base ?? ""), [campus, setBoard] = useState<Board | null>(known?.board ?? null), [me, setMe] = useState<Me | null>(known && { email: null, votes: null, privacy: known.privacy }), [down, setDown] = useState(false), [want, setKind] = useState<Kind>(() => KINDS.find((k) => known?.board.votes[k].open) ?? "tshirt"), [all, setAll] = useState(() => forEachKind(() => NONE));
  const [held, setHeld] = useState<number | null>(null), [close, setClose] = useState<string | null>(null), [note, setNote] = useState(""), [bad, setBad] = useState(""), [ask, setAsk] = useState(false), [won, setWon] = useState(false), [again, setAgain] = useState<Kind[]>([]), [page, setPage] = useState(0);
  const [fights, setFights] = useState<Record<Kind, Fights | null>>(() => forEachKind(() => null)), [help, setHelp] = useState(false); // null: not started
  // a vote that is open for the campus is closed for a batch whose time is not now
  const turn = me?.turn ?? null, board = useMemo(() => campus && turn ? { ...campus, votes: forEachKind((k) => ({ ...campus.votes[k], open: false })) } : campus, [campus, turn]);
  const rack = useRef<HTMLDivElement>(null), head = useRef<HTMLHeadingElement>(null);
  const from = useRef(new Map<string, DOMRect>()), plain = useRef<Kind>("tshirt"); // plain: the vote shown at the address that names none
  const take = useCallback((r: Awaited<ReturnType<typeof fetchAll>>) => { setDown(!r); if (r) { setBoard(r.got); setMe(r.who); } }, []);
  const load = async (at: string) => take(await fetchAll(at));
  // in a 1 vs 1 round the hoodies wait until the T-shirts are done
  const waits = !!me?.email && !!board?.votes.tshirt.duel && board.votes.tshirt.open && !me.votes?.tshirt.vote && (me.votes?.tshirt.shirts.length ?? 0) > 1, kind: Kind = waits ? "tshirt" : want;
  const save = (p: Picks) => setAll((a) => ({ ...a, [kind]: p })), one = KIND[kind].one, many = KIND[kind].many;
  useEffect(() => {
    const at = location.pathname.replace(/\/$/, ""), q = new URLSearchParams(location.search);
    void fetchAll(at).then((r) => {
      setBase(at); take(r); if (!r) return;
      const { votes } = r.who, been = q.has("in") || q.has("no") ? keep.get("vote-kind") : null, k = asked() ?? (isKind(been) ? been : (KINDS.find((x) => r.got.votes[x].open) ?? "tshirt"));
      let saved: Partial<Record<Kind, unknown>> = {}; try { saved = (JSON.parse(keep.get("vote-picks") || "null") as Partial<Record<Kind, unknown>> | null) ?? {}; } catch { /* start fresh */ }
      const mine = forEachKind((x) => { const v = saved[x], my = votes?.[x]; return my && !my.vote && Array.isArray(v) && v.length === 3 ? (v.map((id) => (my.shirts.some((s) => s.id === id) ? (id as string) : null)) as Picks) : NONE; }); // a saved vote is final, so new picks are thrown away
      let kept: Partial<Record<Kind, unknown>> = {}; try { kept = (JSON.parse(keep.get("vote-fights") || "null") as Partial<Record<Kind, unknown>> | null) ?? {}; } catch { /* start fresh */ }
      setFights(forEachKind((x) => { const my = votes?.[x]; return my && !my.vote && r.got.votes[x].duel ? resume(kept[x], my.shirts.map((s) => s.id)) : null; }));
      plain.current = k; setKind(k); setAll(mine); if (q.has("in")) setAgain(KINDS.filter((x) => votes?.[x].vote));
      if (q.has("no")) setBad(REFUSED[q.get("no")!] ?? REFUSED.google!);
      else if (q.has("in") && votes && !votes[k].vote && r.got.votes[k].open && !r.got.votes[k].duel && mine[k].every(Boolean)) setAsk(true); // they had picked all three when their sign-in ran out
      if (location.search) history.replaceState(null, "", location.pathname + location.hash);
    });
  }, [take]);
  // the links to the pictures run out after an hour or two, so an open page fetches new ones in good time. Nothing else on it changes
  useEffect(() => {
    if (!me?.email || !base) return;
    let last = Date.now(); const renew = () => { if (document.hidden || Date.now() - last < 40 * 60_000) return; last = Date.now(); void fetchAll(base).then((r) => { if (r?.who.email) take(r); }); };
    const t = setInterval(renew, 60_000); document.addEventListener("visibilitychange", renew); return () => { clearInterval(t); document.removeEventListener("visibilitychange", renew); };
  }, [me?.email, base, take]);
  // when the time of their batch comes, the page opens by itself, not for everyone in the same second
  useEffect(() => {
    if (!turn || !base || turnOver(turn)) return;
    const t = setTimeout(() => void fetchAll(base).then(take), Math.min(2 ** 31 - 1, Math.max(0, Date.parse(turn.opens) - Date.now()) + 1000 + Math.random() * 20_000)); return () => clearTimeout(t);
  }, [turn, base, take]);
  useEffect(() => { if (me?.email) keep.set("vote-picks", JSON.stringify(all)); }, [all, me]);
  useEffect(() => { if (me?.email) keep.set("vote-fights", JSON.stringify(fights)); }, [fights, me]);
  useEffect(() => { keep.set("vote-kind", kind); }, [kind]);
  // the two votes have addresses of their own, so Back and a shared link work
  useEffect(() => {
    const go = () => { const k = asked() ?? (location.hash ? null : plain.current); if (!k) return; setKind(k); setHeld(null); setClose(null); setBad(""); setAsk(false); setWon(false); setHelp(false); setPage(0); setNote(`These are the ${KIND[k].many}.`); scrollTo(0, 0); };
    addEventListener("hashchange", go); return () => removeEventListener("hashchange", go);
  }, []);

  const round = board?.votes[kind], my = me?.votes?.[kind], picks = all[kind];
  const list = useMemo(() => { const every = my?.shirts ?? []; return my?.results ? my.results.map((r) => every.find((s) => s.id === r.id)).filter((d): d is Design => !!d) : every; }, [my]);
  const shirts = useMemo(() => new Map(list.map((s) => [s.id, s])), [list]);
  const voted = !!my?.vote, mine = voted ? (my!.vote as Picks) : picks, results = my?.results, inside = !!me?.email, playing = inside && !!round?.open && !voted, left = picks.filter((p) => !p).length, late = again.includes(kind);
  const other = KINDS.find((k) => k !== kind && inside && board?.votes[k].open && !me?.votes?.[k].vote && me?.votes?.[k].shirts.length); // the vote that still waits for this person
  const toggle = (d: Design, el?: Element | null) => {
    const at = picks.indexOf(d.id), p = [...picks] as Picks; setBad(""); setHeld(null);
    if (at >= 0) { p[at] = null; save(p); return setNote(`No. ${d.n} taken back. ${PLACES[at]} is free.`); }
    const free = p.indexOf(null);
    if (free < 0) return setNote("All three spotlights are full. Take one back first.");
    if (el) from.current.set(d.id, el.getBoundingClientRect());
    p[free] = d.id; save(p); setNote(`No. ${d.n} is ${WORDS[free]}.`);
  };
  const swap = (a: number, b: number) => { setHeld(null); if (a === b) return; const p = [...picks] as Picks; [p[a], p[b]] = [p[b]!, p[a]!]; save(p); const d = shirts.get(p[b] ?? ""); if (d) setNote(`No. ${d.n} moved to ${WORDS[b]}.`); };
  const top = results?.length ? (results.slice(0, 3).map((r) => r.id) as Picks) : null, shown = top ?? mine;
  const pages = Math.max(1, Math.ceil(list.length / PAGE)), now = Math.min(page, pages - 1), first = now * PAGE;
  // the next page's small pictures come in while this one is being looked at, unless the visitor is saving data
  const duel = !!round?.duel;
  useEffect(() => {
    if (duel) return;
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const t = setTimeout(() => { for (const d of list.slice(first + PAGE, first + 2 * PAGE)) new Image().src = pictureUrl(d.back ?? d.front, RACK); }, 2500); return () => clearTimeout(t);
  }, [list, first, duel]);
  const leaf = (to: number) => { setPage(to); setNote(`Page ${to + 1} of ${pages}.`); rack.current?.scrollIntoView({ block: "start" }); rack.current?.querySelector("h2")?.focus({ preventScroll: true }); };
  const bout = duel ? fights[kind] : null;
  // while the rules are read, or a vote is sent, what the next fight needs comes in: the 3D parts and the first two designs
  const soon = duel && inside && round?.open ? (voted ? other : kind) : null, pair = soon ? (soon === kind ? list : me?.votes?.[soon].shirts ?? []) : [], early = pair.length > 1 && !(soon === kind && bout) ? pair.slice(0, 2).flatMap((d) => [d.back, d.front]).filter(Boolean).join(" ") : "";
  useEffect(() => { if (!early || !soon) return; const t = setTimeout(() => { warm(soon); for (const u of early.split(" ")) new Image().src = pictureUrl(u, SPOT); }, 300); return () => clearTimeout(t); }, [early, soon]);
  const settled = (r: string) => {
    if (r === "counted") { setMe((m) => m && m.votes && { ...m, votes: { ...m.votes, [kind]: { ...m.votes[kind], vote: bout ? ranking(bout) : (picks as string[]) } } }); setKind(kind); save(NONE); setFights((f) => ({ ...f, [kind]: null })); setAsk(false); setWon(true); setNote("Your vote is in."); return; }
    setAsk(false); if (r === "already") { setKind(kind); save(NONE); setFights((f) => ({ ...f, [kind]: null })); setAgain((a) => [...a, kind]); setNote("You have already voted."); void load(base); return; }
    setBad(REFUSED[r] ?? REFUSED.unsaved!); if (r === "signin") setMe((m) => m && { ...m, email: null, votes: null }); if (r === "closed" || r === "picks" || r === "batch") void load(base);
  };
  const leave = async () => { await fetch(`${base}/leave`, { method: "POST" }).catch(() => {}); setAll(forEachKind(() => NONE)); setFights(forEachKind(() => null)); keep.set("vote-picks", ""); keep.set("vote-fights", ""); setWon(false); setAgain([]); void load(base); };
  const until = round?.closes ? ` Voting closes ${when(round.closes)}.` : "", start = round?.soon && round.opens ? `Come back on ${when(round.opens)}.` : "";
  const batch = !!turn && !!campus?.votes[kind].open, turnSays = turn ? turnOver(turn) ? `Your batch could vote until ${when(turn.closes!)}.` : turn.closes ? `Your batch votes on ${span(turn, "long")}.` : `Your batch votes from ${when(turn.opens)}.` : "", shut = batch ? "Voting is closed for your batch" : "Voting is closed";
  const title = !round || !me ? "Your VITopia, your vote" : !inside ? (round.announced ? "The campus has chosen" : round.open ? `Your ${one}, your vote` : round.soon ? "Voting opens soon" : "Voting is closed") : results ? "The campus has chosen" : voted ? (late ? "You have already voted" : "Your vote is in") : round.open ? "Put your top three in the spotlight" : round.soon ? "Voting opens soon" : shut;
  const line = !round || !me ? "" : !inside ? (round.announced ? "The votes are counted." : round.open ? `Sign in, look at every ${one}, then choose your top three.${until}` : start || `Nobody can vote for the ${many} right now.`) : results ? `The ${top?.length === 3 ? `three most loved ${many}` : "results"}, picked by VIT-AP.` : voted ? (late ? "Your first vote stands and cannot be changed. These are the three you chose. Nothing you picked after that was counted." : `Thank you. These are the three ${many} you chose. A vote cannot be changed.`) : round.open ? `Pick three ${many}, put your favourite first, then lock them in. You vote once.${until}` : batch ? turnSays : start || `Nobody can vote for the ${many} right now.`;

  // the sign-in shows once voting has started, and again when the results are out
  const gate = board && me && round && (round.open || round.announced ? <Gate board={board} kind={kind} me={me} base={base} bad={bad} /> : bad && <p className="vt-bad" role="alert">{bad}</p>);

  const head2 = <>
      <header>
        {/* eslint-disable @next/next/no-img-element -- tiny, already WebP */}
        <span className="vt-plate"><img src={file("/vote/logo-vitopia.webp")} alt="VITopia" width={90} height={36} /><img src={file("/vote/logo-vitap.webp")} alt="VIT-AP University" width={90} height={28} /></span>
        {board && !duel && <img className="vt-ring" src={file("/vote/ring.svg")} alt="" width={600} height={600} />}
        {/* eslint-enable @next/next/no-img-element */}
        {me?.email && <span className="vt-who"><span>{me.email}</span><button type="button" onClick={() => void leave()}><LogOut size={16} aria-hidden />Sign out</button></span>}
      </header>
      <nav className="vt-kinds" aria-label="The two votes">{KINDS.map((k) => waits && k === "hoodie" ? <span key={k} className="vt-later"><Lock size={16} aria-hidden />Then hoodies</span> : <a key={k} href={KIND[k].hash} aria-current={k === kind || undefined}><i data-kind={k} aria-hidden />{capital(KIND[k].many)}{me?.votes?.[k].vote && <><Check size={20} strokeWidth={2.6} aria-hidden /><span className="sr-only">(you have voted)</span></>}</a>)}</nav></>;
  const closer = (from: Design[]) => close && shirts.get(close) && <Close d={shirts.get(close)!} list={from.length ? from : list} place={mine.indexOf(close)} play={playing && !duel} full={!left} go={(id) => { setClose(id); const at = list.findIndex((d) => d.id === id); if (at >= 0) setPage(Math.floor(at / PAGE)); }} pick={(d) => { toggle(d); setClose(null); }} />;
  if (!board && !down) return <main className="vt du"><div className="du-page">{head2}<div className="du-say"><h1 ref={head} tabIndex={-1}>One moment</h1></div></div></main>; // neither kind of round fetches the other's pictures
  if (duel && round) {
    const n = list.length, now2 = bout && score(bout), done = now2?.champion, of = (ids: string[]) => ids.map((id) => shirts.get(id)).filter((d): d is Design => !!d), mineOrder = of(voted ? my!.vote! : done ? ranking(bout!) : []);
    const say = results ? "The campus has chosen" : !inside ? (round.announced ? "The campus has chosen" : round.open ? `Your ${one}, your vote` : round.soon ? "Voting opens soon" : "Voting is closed") : voted ? (late ? "You have already voted" : `Your ${one} vote is in`) : !round.open ? (round.soon ? "Voting opens soon" : shut) : done ? "Your last one standing" : bout ? "Swipe out the one you like less" : `${n} ${many}, one winner`;
    const secret = `${start} The ${many} are backstage, keeping their secrets. Tap one and try your luck.`.trim();
    const more = results ? "Every vote is counted. This is the order." : !inside ? (round.open ? `Sign in, then let the ${many} fight it out, one against one.${until}` : round.announced ? "Every vote is counted." : secret) : voted ? (late ? "Your first vote stands and cannot be changed. This is the order you gave." : "Thank you. A vote cannot be changed.") : !round.open ? (batch ? turnSays : secret) : done ? "Happy with this? Send it. You can still undo your last swipe." : bout ? `Fight ${bout.outs.length + 1} of ${n - 1}` : until.trim();
    const again2 = <button type="button" className="vt-b" onClick={() => void load(base || location.pathname.replace(/\/$/, ""))}><RotateCw size={18} aria-hidden />Try again</button>;
    return <main className="vt du" data-kind={kind} data-won={won || undefined}><div className="du-page" data-fight={(playing && bout && !done) || undefined}>
      {head2}
      <div className="du-say"><h1 ref={head} tabIndex={-1}>{say}</h1>{more && <p suppressHydrationWarning /* a date can be written a little differently by the browser */>{more}</p>}</div>
      {inside && bad && <p className="vt-bad" role="alert">{bad}</p>}{down && <p className="vt-bad" role="alert">The designs did not load. {again2}</p>}
      {!inside && !round.open && !round.announced ? <>{gate}<Secrets kind={kind} /></> : !inside ? <div className="du-intro">{gate}{round.open && !!board?.turns?.length && <Times turns={board.turns} />}{round.open && <div><h2>How it works</h2><Rules kind={kind} /></div>}</div>
        : results ? <Order list={list} look={setClose} />
        : voted ? <><Order list={mineOrder} look={setClose} />{other && <a className="vt-b vt-lock du-send" href={KIND[other].hash} onClick={() => { if (location.hash === KIND[other].hash) dispatchEvent(new Event("hashchange")); /* the address may say so already */ head.current?.focus({ preventScroll: true }); }}>Now the {KIND[other].many}</a>}</>
        : !round.open ? <Secrets kind={kind} />
        : n < 2 ? <p>The {many} are not here yet.</p>
        : !bout ? <div className="du-intro"><div><h2>How it works</h2><Rules kind={kind} n={n} /></div><button type="button" className="vt-b vt-lock du-send" onClick={() => { setBad(""); setFights((f) => ({ ...f, [kind]: { order: list.map((d) => d.id), outs: [] } })); setNote(`Fight 1 of ${n - 1}.`); head.current?.focus({ preventScroll: true }); }}>Start the first fight</button></div>
        : done ? <><Order list={mineOrder} look={setClose} /><div className="vt-row du-send"><button type="button" className="vt-b vt-quiet" onClick={() => setFights((f) => ({ ...f, [kind]: { ...bout, outs: bout.outs.slice(0, -1) } }))}><Undo2 size={18} aria-hidden />Undo</button><button type="button" className="vt-b vt-lock" onClick={() => { setBad(""); setAsk(true); }}>Send my vote</button></div></>
        : <Arena fights={bout} shirts={shirts} busy={!!close || help} look={setClose} rules={() => setHelp(true)} change={(f, said) => { setFights((x) => ({ ...x, [kind]: f })); setNote(said); }} />}
      <p className="sr-only" role="status">{note}</p>{won && <Confetti />}</div>
      {closer(playing && bout && !done ? of(now2!.sides.filter((x): x is string => !!x)) : [])}
      {help && <Sheet label="Rules" close={() => setHelp(false)}><h2>How it works</h2><Rules kind={kind} n={n} /><div className="vt-row"><button type="button" className="vt-b" onClick={() => setHelp(false)}>Back to the fight</button></div></Sheet>}
      {ask && done && bout && board && <Cast kind={kind} ballot={{ outs: bout.outs }} title="Send your vote?" siteKey={board.siteKey} base={base} email={me?.email ?? ""} settled={settled} close={() => setAsk(false)}>
        <ol className="vt-final">{mineOrder.slice(0, 1).map((d) => <li key={d.id}><Still d={d} width={SPOT} /></li>)}</ol></Cast>}
    </main>;
  }

  return <main className="vt" data-won={won || undefined} data-kind={kind}>
    <div className="vt-stage">
      {head2}
      <div className="vt-say"><h1 ref={head} tabIndex={-1}>{title}</h1><p suppressHydrationWarning>{line}</p></div>
      {!inside ? <Waiting /> : <Stage key={kind} picks={shown} shirts={shirts} held={held} setHeld={setHeld} swap={swap} drop={(d) => toggle(d)} look={(id) => setClose(id)} play={playing} from={from} hidden={voted && !shown.some(Boolean)} />}
      <div className="vt-act">
        {inside && bad && <p className="vt-bad" role="alert">{bad}</p>}
        {down ? <p className="vt-bad" role="alert">The designs did not load. <button type="button" className="vt-b" onClick={() => void load(base || location.pathname.replace(/\/$/, ""))}><RotateCw size={18} aria-hidden />Try again</button></p>
          : playing ? (left ? <p className="vt-left">{left === 3 ? "Three spotlights are waiting." : `${left} more to pick.`}</p>
            : <button type="button" className="vt-b vt-lock" onClick={() => { setBad(""); setAsk(true); }}>Lock in my top 3</button>)
          : voted && other && <a className="vt-b" href={KIND[other].hash} onClick={() => { if (location.hash === KIND[other].hash) dispatchEvent(new Event("hashchange")); /* the address may say so already */ head.current?.focus({ preventScroll: true }); }}>Now choose your top 3 {KIND[other].many}</a>}
      </div>
      <p className="sr-only" role="status">{note}</p>
      {won && <Confetti />}
    </div>
    <div className="vt-rack" id="shirts" ref={rack}>
      {!inside && gate}
      {inside && list.length > 0 && <><div className="vt-rackhead"><h2 tabIndex={-1}>{results ? `Every ${one}` : `${list.length} ${many}`}</h2><p>{results ? "In order of points." : "Tap one to see it up close. The 3D ones come first, in a random order each time."}</p></div>
        <ul key={`${kind}${now}`}>{list.slice(first, first + PAGE).map((d, i) => <Card key={d.id} d={d} i={i} place={results ? -1 : mine.indexOf(d.id)} play={playing} full={!left} points={results?.find((r) => r.id === d.id)?.points} open={() => setClose(d.id)} pick={(el) => toggle(d, el)} />)}</ul>
        {pages > 1 && <nav className="vt-pages" aria-label={`More ${many}`}><button type="button" className="vt-b vt-quiet" disabled={now === 0} onClick={() => leaf(now - 1)}><ChevronLeft size={20} aria-hidden />Back</button><span>Page {now + 1} of {pages}</span><button type="button" className="vt-b" disabled={now === pages - 1} onClick={() => leaf(now + 1)}>Next<ChevronRight size={20} aria-hidden /></button></nav>}</>}
    </div>
    {closer([])}
    {ask && inside && board && round && <Cast kind={kind} ballot={{ picks }} title={`Lock in these three ${many}?`} siteKey={board.siteKey} base={base} email={me?.email ?? ""} settled={settled} close={() => setAsk(false)}>
      <ol className="vt-final">{picks.map((p) => shirts.get(p ?? "")).filter((d): d is Design => !!d).map((d, i) => <li key={d.id}><b>{PLACES[i]}</b><Still d={d} /><span>No. {d.n}{round.ranked && <small>{3 - i} {i === 2 ? "point" : "points"}</small>}</span></li>)}</ol></Cast>}
  </main>;
}

function Card({ d, i, place, play, full, points, open, pick }: { d: Design; i: number; place: number; play: boolean; full: boolean; points?: number; open: () => void; pick: (el: Element | null) => void }) {
  const box = useRef<HTMLLIElement>(null), over = useRef(false), turn = useRef<Turn>({ at: home(d), speed: 0 }); // pointing at a design turns it to its front
  const pose = useRef<Pose3D>((t, still, dt) => { const p = i * 1.7, s = turn.current, to = over.current ? 0 : home(d); ease(s, to, 6, dt); return { fast: moving(s, to), yaw: s.at + (still ? (i % 2 ? 0.3 : -0.3) : Math.sin(t * 0.55 + p) * 0.34), pitch: still ? 0 : Math.sin(t * 0.4 + p) * 0.04, roll: still ? 0 : Math.sin(t * 0.5 + p) * 0.02, lift: still ? 0 : Math.sin(t * 0.9 + p) * 0.035, time: t + p }; });
  return <li ref={box} className="vt-card" data-design={d.id} data-in={(play && place >= 0) || undefined} style={{ "--d": `${(i % 7) * -0.9}s` } as CSSProperties}>
    <button type="button" className="vt-look" aria-label={`Look at ${named(d)}`} onClick={open} onPointerEnter={(e) => { if (e.pointerType === "mouse") over.current = true; }} onPointerLeave={() => { over.current = false; }}><Shirt design={d} width={RACK} rack pose={pose} /></button>
    <div><p><Name d={d} /></p>{points !== undefined && <span>{points} {points === 1 ? "point" : "points"}</span>}
      {play && (place >= 0 ? <button type="button" className="vt-pick" aria-label={`Take back ${named(d)}`} onClick={() => pick(null)}><Undo2 size={18} aria-hidden />{PLACES[place]}</button>
        : <button type="button" className="vt-pick" aria-label={`Pick ${named(d)}`} disabled={full} onClick={() => pick(box.current?.querySelector(".sh") ?? null)}><Plus size={18} aria-hidden />Pick</button>)}</div></li>;
}

function Stage({ picks, shirts, held, setHeld, swap, drop, look, play, from, hidden }: { picks: Picks; shirts: Map<string, Design>; held: number | null; setHeld: (i: number | null) => void; swap: (a: number, b: number) => void; drop: (d: Design) => void; look: (id: string) => void; play: boolean; from: React.RefObject<Map<string, DOMRect>>; hidden: boolean }) {
  const spots = useRef<HTMLOListElement>(null), next = picks.indexOf(null);
  // Each design flies from wherever it was a moment ago: its place on the rack, or another spotlight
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
    <button type="button" className="vt-spot" disabled={!d && held === null} aria-label={d ? (play ? (held === null ? `${PLACES[i]}: ${named(d)}. Move it` : held === i ? "Leave it here" : `Swap with ${named(d)}`) : `${PLACES[i]}: ${named(d)}`) : held === null ? `${PLACES[i]} is empty` : `Move to ${WORDS[i]}`} onClick={() => tap(i)} onPointerDown={start(i)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      {d ? <span key={d.id} data-shirt={d.id} className="vt-hang"><Spot d={d} i={i} /></span> : <span className="vt-num" aria-hidden>{i + 1}</span>}</button>
    <span className="vt-tag"><b>{PLACES[i]}</b>{d && <span>No. {d.n}</span>}{d && play && <button type="button" aria-label={`Take back ${named(d)}`} onClick={() => drop(d)}><X size={16} aria-hidden /></button>}</span></li>; })}
    {play && held !== null && <li className="vt-hint"><ArrowLeftRight size={17} aria-hidden />Tap another spotlight to swap</li>}</ol>;
}
function Spot({ d, i }: { d: Design; i: number }) {
  const [spun] = useState(() => performance.now()), pose = useRef<Pose3D>((t, still) => ({ yaw: home(d) + (still ? 0.2 : Math.sin(t * 0.5 + i) * 0.42), pitch: still ? 0 : Math.sin(t * 0.4 + i) * 0.03, lift: still ? 0 : Math.sin(t * 0.85 + i * 2) * 0.03, time: t + i, zoom: 1.14 }));
  return <Shirt design={d} width={SPOT} pose={pose} spun={spun} />;
}

/** A native dialog: it keeps the keyboard inside, closes with Escape and gives focus back. */
function Sheet({ label, close, className = "", children }: { label: string; close: () => void; className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current!; d.showModal(); return () => d.close(); }, []);
  return <dialog ref={box} className={`vt-sheet ${className}`} aria-label={label} onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (e.target === box.current) close(); }}><div><button type="button" className="vt-x" aria-label="Close" onClick={close}><X size={22} aria-hidden /></button>{children}</div></dialog>;
}

const TILT = 0.2, GLIDE = 5.5; // a little to one side, so a design is seen to be solid; and how quickly it comes to rest
/** The close view: turn the design with a finger, the mouse or the button. Each one opens on its back. */
function Close({ d, list, place, play, full, go, pick }: { d: Design; list: Design[]; place: number; play: boolean; full: boolean; go: (id: string | null) => void; pick: (d: Design) => void }) {
  const s = useRef({ turn: { at: home(d) + TILT, speed: 0 }, tip: { at: 0, speed: 0 }, sway: { at: 1, speed: 0 }, to: home(d) + TILT, lean: 0, held: false, x: 0, y: 0 }), at = list.indexOf(d), [back, setBack] = useState(!!d.back), [sent, setSent] = useState(false), whole = d.frontFit === "whole", part = whole && !!d.original && d.original !== d.front, picture = part && !sent ? d.front : d.original ?? d.front; // part: the student sent a T-shirt and a hoodie in one picture, and each vote shows its own
  const pose = useRef<Pose3D>((t, still, dt) => {
    const v = s.current, fast = v.held || moving(v.turn, v.to) || moving(v.tip, v.lean);
    ease(v.turn, v.to, v.held ? 34 : GLIDE, dt); ease(v.tip, v.lean, v.held ? 34 : GLIDE, dt); ease(v.sway, fast ? 0 : 1, fast ? 9 : 2, dt); // it stops floating while it is turned
    return { yaw: v.turn.at + (still ? 0 : Math.sin(t * 0.6) * 0.16 * v.sway.at), pitch: v.tip.at, lift: still ? 0 : Math.sin(t * 0.9) * 0.02, time: t, zoom: 1.06, fast };
  });
  const flip = () => { const v = s.current, half = Math.round((v.to - TILT) / Math.PI) + 1; v.to = half * Math.PI + TILT; setBack(half % 2 !== 0); };
  const letGo = () => { const v = s.current; if (!v.held) return; v.held = false; v.lean = 0; v.to = rest(v.turn, GLIDE); setBack(Math.cos(v.to - TILT) < 0); };
  const step = (n: number) => { const next = list[(at + n + list.length) % list.length]!, v = s.current; v.to = v.turn.at = home(next) + TILT; v.turn.speed = 0; setBack(!!next.back); go(next.id); };
  return <Sheet label={capital(named(d))} close={() => go(null)} className="vt-close">
    {whole || sent ? <a className="vt-sent" href={picture} target="_blank" rel="noopener noreferrer" aria-label={`${capital(named(d))}, ${part && !sent ? `only the ${KIND[d.kind].one} part of the picture` : "the picture as it was sent"}. Open it in full size`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- resized by the site itself */}
      <img key={picture} src={pictureUrl(picture, CLOSE)} alt="" /></a> : <div className="vt-turn" role="img" aria-label={`${capital(named(d))}, ${back ? "back" : "front"}`} onPointerDown={(e) => { const v = s.current; v.held = true; v.to = v.turn.at; v.x = e.clientX; v.y = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { const v = s.current; if (!v.held) return; v.to += (e.clientX - v.x) * 0.011; v.lean = Math.max(-0.5, Math.min(0.5, v.lean + (e.clientY - v.y) * 0.004)); v.x = e.clientX; v.y = e.clientY; }} onPointerUp={letGo} onPointerCancel={letGo}>
      <span className="vt-pool" aria-hidden /><Shirt key={d.id} design={d} width={CLOSE} pose={pose} front={!back} /></div>}
    <div className="vt-row"><button type="button" className="vt-i" aria-label={`Previous ${KIND[d.kind].one}`} onClick={() => step(-1)}><ChevronLeft aria-hidden /></button><h2>{d.n ? `No. ${d.n}` : back ? "Back" : "Front"}</h2><button type="button" className="vt-i" aria-label={`Next ${KIND[d.kind].one}`} onClick={() => step(1)}><ChevronRight aria-hidden /></button></div>
    <div className="vt-row">{!whole && !sent && d.back && <button type="button" className="vt-b vt-quiet" onClick={flip}><RotateCw size={18} aria-hidden />{back ? "See the front" : "See the back"}</button>}
      {(part || !whole && d.original) && <button type="button" className="vt-b vt-quiet" onClick={() => setSent(!sent)}>{sent ? <ShirtIcon size={18} aria-hidden /> : <ImageIcon size={18} aria-hidden />}{!sent ? "See the original" : part ? `See only the ${KIND[d.kind].one}` : "See it in 3D"}</button>}
      {play && <button type="button" className="vt-b" disabled={place < 0 && full} onClick={() => pick(d)}>{place >= 0 ? `Take back from ${PLACES[place]}` : full ? "Spotlights are full" : "Put it in the spotlight"}</button>}</div></Sheet>;
}

/** What people see first. The designs are not on the page, or sent to it, until someone signs in. */
const turnOver = (t: Slot) => !!t.closes && Date.parse(t.closes) <= Date.now();
/** A batch's time, with the day said once when it starts and ends on the same one. */
const span = (t: Slot, month: "long" | "short") => {
  const say = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...o }).format(new Date(iso)), day = (iso: string) => say(iso, { day: "numeric", month, ...(month === "long" && { weekday: "long" }) }), hour = (iso: string) => say(iso, { hour: "numeric", minute: "2-digit" });
  return t.closes ? `${day(t.opens)}, ${hour(t.opens)} to ${day(t.opens) === day(t.closes) ? "" : `${day(t.closes)}, `}${hour(t.closes)}` : `From ${day(t.opens)}, ${hour(t.opens)}`;
};
/** Before the sign-in: when each batch votes, so that nobody signs in too early. */
const Times = ({ turns }: { turns: Slot[] }) => <div><h2>When your batch votes</h2><ul className="du-times">{turns.map((t) => <li key={t.batch ?? "rest"}><b>{t.batch === null ? "Other batches" : `${t.batch} batch`}</b><span suppressHydrationWarning>{span(t, "short")}</span></li>)}<li><b>Staff, @vitap.ac.in</b><span>Any time</span></li></ul></div>;
function Gate({ board, kind, me, base, bad }: { board: Board; kind: Kind; me: Me; base: string; bad: string }) {
  return <section className="vt-gate"><h2>{board.votes[kind].announced ? "Sign in to see the results" : `Sign in to see the ${KIND[kind].many}`}</h2>
    {board.ready ? <><p>Use your @vitap.ac.in or @vitapstudent.ac.in Google account. You sign in once for both votes, and vote once in each.</p>
      {bad && <p className="vt-bad" role="alert">{bad}</p>}
      <a className="vt-b" href={`${base}/google`}>Continue with Google</a></> : <p>Voting is not switched on yet.</p>}
    {me.privacy && <p className="vt-fine"><a href={me.privacy} target="_blank" rel="noopener noreferrer">What we keep about you</a></p>}</section>;
}
const Waiting = () => <ol className="vt-spots" aria-hidden>{[1, 2, 3].map((n) => <li key={n} data-place={n} data-lit><span className="vt-beam" /><span className="vt-pool" /><span className="vt-spot"><span className="vt-ghost"><span>?</span></span></span><span className="vt-tag"><b>{PLACES[n - 1]}</b></span></li>)}</ol>;

interface Turnstile { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void }
/** The last step: the robot check, then the vote is sent. ballot: a top three, or the fights. */
function Cast({ kind, ballot, title, siteKey, base, email, settled, close, children }: { kind: Kind; ballot: { picks: Picks } | { outs: string[] }; title: string; children: React.ReactNode; siteKey: string | null; base: string; email: string; settled: (r: string) => void; close: () => void }) {
  const [pass, setPass] = useState(""), [busy, setBusy] = useState(false), [stuck, setStuck] = useState(false), slot = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!siteKey) return; let id = "", gone = false; const w = window as unknown as { turnstile?: Turnstile };
    const show = () => { if (!gone && slot.current && w.turnstile) id = w.turnstile.render(slot.current, { sitekey: siteKey, action: "vote", theme: "light", size: "flexible", callback: (t: string) => { setPass(t); setStuck(false); }, "expired-callback": () => setPass(""), "error-callback": () => { setPass(""); setStuck(true); } }); };
    if (w.turnstile) show(); else { const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true; s.onload = show; s.onerror = () => setStuck(true); document.head.append(s); }
    return () => { gone = true; if (id) w.turnstile?.remove(id); };
  }, [siteKey]);
  const send = async () => {
    setBusy(true); let r = "offline";
    try { r = ((await (await fetch(`${base}/cast`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vote: kind, ...ballot, pass }) })).json()) as { result: string }).result; } catch { /* a second try is safe: the database counts one vote for each person */ }
    settled(r);
  };
  return <Sheet label="Lock in your vote" close={() => { if (!busy) close(); }}><h2>{title}</h2><p>You are voting as {email}. A vote is final and cannot be changed afterwards.</p>
    {children}
    {siteKey && <div className="vt-check" ref={slot} />}{stuck && <p role="alert" className="vt-bad">The robot check did not load. Turn off any ad blocker for this page, then open this again.</p>}
    <div className="vt-row"><button type="button" className="vt-b vt-quiet" disabled={busy} onClick={close}>Go back</button><button type="button" className="vt-b" disabled={busy || (!!siteKey && !pass)} onClick={send}>{busy ? "Sending" : siteKey && !pass ? "Checking" : "Cast my vote"}</button></div></Sheet>;
}
/** width: the size that the page has already fetched. */
function Still({ d, width = RACK }: { d: Design; width?: number }) { const pose = useRef<Pose3D>((t, still) => ({ yaw: home(d) + (still ? 0.2 : Math.sin(t * 0.6 + d.id.charCodeAt(0)) * 0.3), time: t })); return <Shirt design={d} width={width} pose={pose} />; }

const Confetti = () => <span className="vt-confetti" aria-hidden>{Array.from({ length: 46 }, (_, i) => <i key={i} style={{ "--x": `${(i * 37) % 100}%`, "--w": `${((i * 53) % 40) - 20}vw`, "--t": `${1.9 + ((i * 29) % 16) / 10}s`, "--r": `${(i * 97) % 720}deg`, "--e": `${((i * 13) % 9) / 14}s` } as CSSProperties} />)}</span>;
