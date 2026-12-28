"use client";
import { Undo2, X, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as Drag } from "react";
import { type Fights, score } from "@/lib/vote/fights";
import { KIND, type Kind } from "@/lib/vote/kinds";
import type { Shirt as Design } from "@/lib/vote/server";
import { pictureUrl, RACK, SPOT } from "./pictures";
import { Shirt, type Pose3D } from "./Shirt";
import { ease, home, moving, type Turn } from "./turn";

const AWAY = 340; // milliseconds a design takes to fly off
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How the vote works, in the words a voter needs. n: how many designs there are. */
export function Rules({ kind, n }: { kind: Kind; n?: number }) {
  const { one, many } = KIND[kind];
  return <ol className="du-rules">
    <li>Two {many} meet. Swipe out the one you like less, to the left or the right. The one you keep stays.</li>
    <li>The next {one} comes in against it{n ? `, until one of the ${n} is left. That is ${n - 1} fights` : ", until one is left"}.</li>
    <li>Each fight won is 1 point. Your last one standing has beaten them all, so it gets {n ? `the full ${n - 1} points` : "a point for each of the others"}.</li>
    <li>Everybody gets the {many} in a different, random order, so none has a better place.</li>
    <li>You can undo until you send your vote. After that it is final: one vote for T-shirts, one for hoodies.</li>
  </ol>;
}

/** One design in 3D. A tap turns it round, a swipe throws it out. */
function Fighter({ d, side, enter, away, swiped }: { d: Design; side: 0 | 1; enter: boolean; away: number; swiped: (way: number) => void }) {
  const [front, setFront] = useState(!d.back), to = useRef(home(d)), turn = useRef<Turn>({ at: home(d), speed: 0 }), box = useRef<HTMLButtonElement>(null), hold = useRef<{ x: number; y: number; t: number; on: boolean } | null>(null), skip = useRef(false);
  const pose = useRef<Pose3D>((t, still, dt) => { const s = turn.current, q = side * 2.1; ease(s, to.current, 6, dt); return { fast: moving(s, to.current), yaw: s.at + (still ? 0.12 : Math.sin(t * 0.6 + q) * 0.2), pitch: still ? 0 : Math.sin(t * 0.4 + q) * 0.03, lift: still ? 0 : Math.sin(t * 0.9 + q) * 0.02, time: t + q, zoom: 1.16 }; });
  const flip = () => { if (skip.current) { skip.current = false; return; } if (!d.back) return; to.current += Math.PI; setFront(!front); };
  const place = (x: number, held: boolean) => { const el = box.current!; el.style.transform = x ? `translate(${x}px, ${-Math.abs(x) * 0.08}px) rotate(${x * 0.05}deg)` : ""; el.toggleAttribute("data-held", held); el.style.setProperty("--out", String(Math.min(1, Math.abs(x) / 90))); };
  useEffect(() => { if (away) { const el = box.current!; if (!calm()) el.animate([{}, { transform: `translate(${away * innerWidth}px, -9vh) rotate(${away * 32}deg)`, opacity: 0.4 }], { duration: AWAY, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" }); } }, [away]);
  const start = (e: Drag) => { skip.current = false; if (e.button === 0 && !away) hold.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, on: false }; };
  const move = (e: Drag) => { const h = hold.current; if (!h) return; const x = e.clientX - h.x; if (!h.on && Math.abs(x) > 8 && Math.abs(x) > Math.abs(e.clientY - h.y)) { h.on = true; e.currentTarget.setPointerCapture(e.pointerId); } if (h.on) place(x, true); };
  const end = (e: Drag) => { const h = hold.current; hold.current = null; if (!h?.on) return; skip.current = true; const x = e.clientX - h.x, quick = Math.abs(x) / Math.max(1, e.timeStamp - h.t) > 0.55 && Math.abs(x) > 40; if (e.type === "pointerup" && (quick || Math.abs(x) > Math.min(130, e.currentTarget.clientWidth * 0.34))) swiped(Math.sign(x)); else place(0, false); };
  return <button ref={box} type="button" className="du-shirt" data-shirt={d.id} data-enter={enter || undefined} aria-label={d.back ? `${KIND[d.kind].one} ${d.n}, ${front ? "front" : "back"}. Turn it round` : `${KIND[d.kind].one} ${d.n}`} onClick={flip} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
    <Shirt design={d} width={SPOT} pose={pose} front={front} /><span className="du-stamp" aria-hidden>Out</span></button>;
}

/** The fight itself. change: the fights so far, after a swipe or an undo. */
export function Arena({ fights, shirts, change, look, rules, busy }: { fights: Fights; shirts: Map<string, Design>; change: (f: Fights, note: string) => void; look: (id: string) => void; rules: () => void; busy: boolean }) {
  const { sides } = score(fights), all = fights.order.length, n = fights.outs.length, [gone, setGone] = useState<{ side: 0 | 1; way: number } | null>(null), lock = useRef(false);
  const out = (side: 0 | 1, way = side ? 1 : -1) => {
    const id = sides[side]; if (!id || lock.current) return; lock.current = true; setGone({ side, way });
    const next = { ...fights, outs: [...fights.outs, id] }, stays = shirts.get(sides[1 - side]!)!, comes = shirts.get(fights.order[n + 2] ?? "");
    setTimeout(() => { lock.current = false; setGone(null); change(next, `No. ${shirts.get(id)!.n} is out. ${comes ? `No. ${stays.n} stays and meets No. ${comes.n}. Fight ${n + 2} of ${all - 1}.` : `No. ${stays.n} is your last one standing.`}`); }, calm() ? 0 : AWAY);
  };
  const keys = useRef(out); useEffect(() => { keys.current = out; });
  useEffect(() => {
    if (busy) return;
    const on = (e: KeyboardEvent) => { const side = e.key === "ArrowLeft" ? 0 : e.key === "ArrowRight" ? 1 : null; if (side === null || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); keys.current(side); };
    addEventListener("keydown", on); return () => removeEventListener("keydown", on);
  }, [busy]);
  // the next one's pictures come in while these two are being looked at
  const after = shirts.get(fights.order[n + 2] ?? "");
  useEffect(() => { if (!after) return; const t = setTimeout(() => { for (const u of [after.back, after.front]) if (u) new Image().src = pictureUrl(u, SPOT); }, 900); return () => clearTimeout(t); }, [after]);
  return <section className="du-arena" aria-label={`Fight ${n + 1} of ${all - 1}`}>
    <div className="du-ring">{([0, 1] as const).map((side) => { const d = shirts.get(sides[side] ?? ""); return d && <div key={side} className="du-side" data-side={side}>
      <Fighter key={d.id} d={d} side={side} enter={n > 0 && fights.order.indexOf(d.id) === n + 1} away={gone?.side === side ? gone.way : 0} swiped={(way) => out(side, way)} />
      <div className="du-bar"><b>No. {d.n}</b><button type="button" className="du-look" aria-label={`Look closer at ${KIND[d.kind].one} ${d.n}`} onClick={() => look(d.id)}><ZoomIn size={22} aria-hidden /></button><button type="button" className="vt-b du-out" aria-label={`Swipe out ${KIND[d.kind].one} ${d.n}`} onClick={() => out(side)}><X size={20} aria-hidden />Out</button></div></div>; })}
      <span className="du-vs" aria-hidden>vs</span></div>
    <div className="du-foot"><button type="button" className="du-text" disabled={!n} onClick={() => { if (!lock.current) change({ ...fights, outs: fights.outs.slice(0, -1) }, "The last swipe is undone."); }}><Undo2 size={18} aria-hidden />Undo</button>
      <span className="du-dots" aria-hidden>{fights.order.slice(1).map((id, i) => <i key={id} data-done={i < n || undefined} data-now={i === n || undefined} />)}</span>
      <button type="button" className="du-text" onClick={rules}>Rules</button></div></section>;
}

function Small({ d, i }: { d: Design; i: number }) { const pose = useRef<Pose3D>((t, still) => ({ yaw: home(d) + (still ? 0.2 : Math.sin(t * 0.5 + i) * 0.24), time: t + i, zoom: 1.1 })); return <Shirt design={d} width={RACK} rack pose={pose} />; }
function Big({ d }: { d: Design }) { const [spun] = useState(() => performance.now()), pose = useRef<Pose3D>((t, still) => ({ yaw: home(d) + (still ? 0.2 : Math.sin(t * 0.5) * 0.42), lift: still ? 0 : Math.sin(t * 0.85) * 0.03, time: t, zoom: 1.16 })); return <Shirt design={d} width={SPOT} pose={pose} spun={spun} />; }
const points = (n: number) => `${n} ${n === 1 ? "point" : "points"}`;
/** The winner, large, and the others behind it, best first. */
export function Order({ list, won, look }: { list: Design[]; won?: Map<string, number>; look: (id: string) => void }) {
  const [top, ...rest] = list; if (!top) return null;
  const open = (d: Design) => `Look closer at ${KIND[d.kind].one} ${d.n}`;
  return <div className="du-order"><button type="button" className="du-top" aria-label={open(top)} onClick={() => look(top.id)}><Big key={top.id} d={top} /><span><b>No. {top.n}</b>{won && ` ${points(won.get(top.id) ?? 0)}`}</span></button>
    {rest.length > 0 && <ol className="du-rest" start={2}>{rest.map((d, i) => <li key={d.id} style={{ "--d": `${(i % 7) * -0.9}s` } as CSSProperties}><button type="button" aria-label={open(d)} onClick={() => look(d.id)}><Small d={d} i={i} /></button><span><b>No. {d.n}</b>{won && <small>{points(won.get(d.id) ?? 0)}</small>}</span></li>)}</ol>}</div>;
}
/** The designs, side by side, when there is nothing to choose. */
export const Line = ({ list, look }: { list: Design[]; look: (id: string) => void }) => <ul className="du-rest">{list.map((d, i) => <li key={d.id}><button type="button" aria-label={`Look closer at ${KIND[d.kind].one} ${d.n}`} onClick={() => look(d.id)}><Small d={d} i={i} /></button><span><b>No. {d.n}</b></span></li>)}</ul>;
