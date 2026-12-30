"use client";
import { Undo2, X, ZoomIn } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent as Drag } from "react";
import { type Fights, score } from "@/lib/vote/fights";
import { forEachKind, KIND, type Kind } from "@/lib/vote/kinds";
import type { Shirt as Design } from "@/lib/vote/server";
import { pictureUrl, SPOT } from "./pictures";
import { Shirt, type Pose3D } from "./Shirt";
import { ease, home, moving, type Turn } from "./turn";

const SIDE = ["First", "Second"], AWAY = 340; // milliseconds a design takes to fly off
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** How the vote works, in the words a voter needs. n: how many designs there are. */
export function Rules({ kind, n }: { kind: Kind; n?: number }) {
  return <ol className="du-rules">
    <li>Two {KIND[kind].many} appear. Swipe away the one you like less.</li>
    <li>Keep going until one is left. That is your favourite!{n ? ` It takes ${n - 1} ${n === 2 ? "swipe" : "swipes"}.` : ""}</li>
    <li>Send your vote. You cannot change it after that.</li>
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
  return <button ref={box} type="button" className="du-shirt" data-shirt={d.id} data-enter={enter || undefined} aria-label={d.back ? `${SIDE[side]} ${KIND[d.kind].one}, ${front ? "front" : "back"}. Turn it round` : `${SIDE[side]} ${KIND[d.kind].one}`} onClick={flip} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
    <Shirt design={d} width={SPOT} pose={pose} front={front} /><span className="du-stamp" aria-hidden>Out</span></button>;
}

/** The fight itself. change: the fights so far, after a swipe or an undo. */
export function Arena({ fights, shirts, change, look, rules, busy }: { fights: Fights; shirts: Map<string, Design>; change: (f: Fights, note: string) => void; look: (id: string) => void; rules: () => void; busy: boolean }) {
  const { sides } = score(fights), all = fights.order.length, n = fights.outs.length, [gone, setGone] = useState<{ side: 0 | 1; way: number } | null>(null), lock = useRef(false);
  const out = (side: 0 | 1, way = side ? 1 : -1) => {
    const id = sides[side]; if (!id || lock.current) return; lock.current = true; setGone({ side, way });
    const next = { ...fights, outs: [...fights.outs, id] }, one = KIND[shirts.get(id)!.kind].one, comes = n + 2 < all;
    setTimeout(() => { lock.current = false; setGone(null); change(next, `The ${SIDE[side]!.toLowerCase()} ${one} is out. ${comes ? `A new one comes in. Fight ${n + 2} of ${all - 1}.` : "The other is your last one standing."}`); }, calm() ? 0 : AWAY);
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
      <div className="du-bar"><button type="button" className="du-look" aria-label={`Look closer at the ${SIDE[side]!.toLowerCase()} ${KIND[d.kind].one}`} onClick={() => look(d.id)}><ZoomIn size={22} aria-hidden /></button><button type="button" className="vt-b du-out" aria-label={`Out: the ${SIDE[side]!.toLowerCase()} ${KIND[d.kind].one}`} onClick={() => out(side)}><X size={20} aria-hidden />Out</button></div></div>; })}
      <span className="du-vs" aria-hidden>vs</span></div>
    <div className="du-foot"><button type="button" className="du-text" disabled={!n} onClick={() => { if (!lock.current) change({ ...fights, outs: fights.outs.slice(0, -1) }, "The last swipe is undone."); }}><Undo2 size={18} aria-hidden />Undo</button>
      <span className="du-dots" aria-hidden>{fights.order.slice(1).map((id, i) => <i key={id} data-done={i < n || undefined} data-now={i === n || undefined} />)}</span>
      <button type="button" className="du-text" onClick={rules}>Rules</button></div></section>;
}

function Small({ d, i }: { d: Design; i: number }) { const pose = useRef<Pose3D>((t, still) => ({ yaw: home(d) + (still ? 0.2 : Math.sin(t * 0.5 + i) * 0.24), time: t + i, zoom: 1.1 })); return <Shirt design={d} width={SPOT} rack pose={pose} />; }
function Big({ d }: { d: Design }) { const [spun] = useState(() => performance.now()), pose = useRef<Pose3D>((t, still) => ({ yaw: home(d) + (still ? 0.2 : Math.sin(t * 0.5) * 0.42), lift: still ? 0 : Math.sin(t * 0.85) * 0.03, time: t, zoom: 1.16 })); return <Shirt design={d} width={SPOT} pose={pose} spun={spun} />; }
/** The winner, large, and the others behind it, best first. No numbers: those are for the dashboard. */
export function Order({ list, look }: { list: Design[]; look: (id: string) => void }) {
  const [top, ...rest] = list; if (!top) return null;
  return <div className="du-order"><div className="du-top"><button type="button" aria-label={`Look closer at the winning ${KIND[top.kind].one}`} onClick={() => look(top.id)}><Big key={top.id} d={top} /></button></div>{rest.length > 0 && <Line list={rest} look={look} from={2} />}</div>;
}
/** The designs, side by side. */
const Line = ({ list, look, from = 1 }: { list: Design[]; look: (id: string) => void; from?: number }) => <ol className="du-rest">{list.map((d, i) => <li key={d.id}><button type="button" aria-label={`Look closer at ${KIND[d.kind].one} ${i + from} of ${list.length + from - 1}`} onClick={() => look(d.id)}><Small d={d} i={i} /></button></li>)}</ol>;

/** While voting is closed: two mystery ones, which are nobody's design. A tap spins one round, and its back gives nothing away. */
const SECRETS = forEachKind((kind) => ["navy", "gold"].map((c): Design => ({ id: `secret-${c}`, kind, n: 0, front: `/vote/secret-${c}-front.webp`, back: `/vote/secret-${c}-back.webp`, frontFit: "print", backFit: "print" })));
export const Secrets = ({ kind }: { kind: Kind }) => <div className="du-secrets" key={kind}><Secret d={SECRETS[kind][0]!} side={0} /><span className="du-vs" aria-hidden>vs</span><Secret d={SECRETS[kind][1]!} side={1} /></div>;
function Secret({ d, side }: { d: Design; side: 0 | 1 }) {
  const [front, setFront] = useState(true), to = useRef(0), turn = useRef<Turn>({ at: 0, speed: 0 }), lean = side ? -0.32 : 0.32; // they face each other a little
  const pose = useRef<Pose3D>((t, still, dt) => { const s = turn.current, q = side * 2.1; ease(s, to.current, 5, dt); return { fast: moving(s, to.current), yaw: s.at + lean + (still ? 0 : Math.sin(t * 0.7 + q) * 0.24), pitch: still ? 0 : Math.sin(t * 0.45 + q) * 0.04, roll: still ? 0 : Math.sin(t * 0.6 + q) * 0.03, lift: still ? 0 : Math.sin(t * 0.95 + q) * 0.03, time: t + q, zoom: 1.14 }; });
  return <button type="button" data-side={side} aria-label={`${SIDE[side]} mystery ${KIND[d.kind].one}, ${front ? "a question mark" : "it says: nice try"}. Turn it round`} onClick={() => { to.current += Math.PI * (front ? 3 : 1); setFront(!front); }}><Shirt design={d} width={SPOT} pose={pose} front={front} /></button>;
}
