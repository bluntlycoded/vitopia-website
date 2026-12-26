"use client";
import { useEffect, useState } from "react";
import { Figure, type FigureName } from "@/components/shared/Figures";

const KINDS: [FigureName, string][] = [["singer", "A singer"], ["guitarist", "A band"], ["dancer", "A dancer"], ["comic", "A comedian"]];
const KEY = "vitopia:guess";
/** A visitor's own guess, written on a festival ticket. It is kept in this browser only: nothing is sent anywhere. */
export function GuestGuess({ edition, dates }: { edition: string; dates: string }) {
  const [kind, setKind] = useState(0), [name, setName] = useState(""), [kept, setKept] = useState(false), [note, setNote] = useState("");
  useEffect(() => { const t = setTimeout(() => { try { const g = JSON.parse(localStorage.getItem(KEY) ?? "null") as { kind?: number; name?: string } | null; if (g?.name && KINDS[g.kind ?? 0]) { setKind(g.kind ?? 0); setName(String(g.name).slice(0, 40)); setKept(true); } } catch { /* storage blocked or unreadable: start empty */ } }, 0); return () => clearTimeout(t); }, []);
  const guess = name.trim();
  const keep = () => { if (!guess) return; try { localStorage.setItem(KEY, JSON.stringify({ kind, name: guess })); } catch { /* still shown until the page closes */ } setKept(true); setNote("Your guess is on the ticket."); };
  const share = async () => {
    const text = `My guess for the ${edition} guest: ${guess}. What is yours?`, url = location.origin + "/guest";
    try { if (navigator.share) { await navigator.share({ text, url }); return; } await navigator.clipboard.writeText(`${text} ${url}`); setNote("Copied. Paste it to your friends."); }
    catch (e) { if ((e as Error).name !== "AbortError") setNote("Sharing is not possible in this browser."); }
  };
  return <section className="gg" aria-labelledby="gg-title">
    <form onSubmit={(e) => { e.preventDefault(); keep(); }}>
      <h2 id="gg-title">Who do you think it is?</h2><p>Write your guess on a ticket and see if you were right on the day of the reveal.</p>
      <fieldset><legend>I think it is</legend><div className="gg-kinds">{KINDS.map(([f, t], i) => <label key={f}><input type="radio" name="kind" checked={kind === i} onChange={() => { setKind(i); setKept(false); }} /><span><Figure name={f} />{t}</span></label>)}</div></fieldset>
      <label className="gg-name">Name<input value={name} maxLength={40} autoComplete="off" onChange={(e) => { setName(e.target.value); setKept(false); setNote(""); }} /></label>
      <div className="actions"><button className="btn" type="submit" disabled={!guess}>Keep my guess</button>{kept && <button className="btn btn-quiet" type="button" onClick={share}>Share it</button>}</div>
      <p className="gg-note" role="status">{note || "Your guess stays on this device."}</p>
    </form>
    <div className="gg-ticket" data-kept={kept || undefined} aria-hidden><div className="gg-art"><Figure name={KINDS[kind]![0]} /></div><div className="gg-words"><span>My guess for {edition}</span><b data-long={guess.length > 14 || undefined}>{guess || "?"}</b><span>{KINDS[kind]![1]}</span></div><div className="gg-stub"><span>{dates}</span></div></div>
  </section>;
}
