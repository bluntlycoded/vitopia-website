"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { SiteLink } from "@/components/shared/SiteContext";
import type { Rasa } from "@/types/content";
import { SYMBOLS } from "./face";
import { RasaMask } from "./RasaMask";
import { RASAS } from "./rasas";
import { setRasa } from "./store";

/** Nine emotions around one face. Choosing one changes the face, the cloth and where it leads. */
export function RasaWheel({ links }: { links: Record<Rasa, { href: string; label: string }> }) {
  const [i, setI] = useState(0);
  const still = useReducedMotion();
  const r = RASAS[i]!;
  const pick = (n: number) => { const k = (n + 9) % 9; setI(k); setRasa(RASAS[k]!.id); return k; };
  return (
    <div className="nr-wheel-wrap">
      <div className="nr-wheel" role="group" aria-label="Choose one of the nine emotions" onKeyDown={(e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (step) { e.preventDefault(); const k = pick(i + step); e.currentTarget.querySelectorAll("button")[k]?.focus(); }
      }}>
        <RasaMask rasa={r.id} />
        {RASAS.map((x, k) => { const a = (k / 9) * Math.PI * 2 - Math.PI / 2; return (
          <button key={x.id} type="button" aria-pressed={k === i} onClick={() => pick(k)} style={{ left: `${(50 + 44 * Math.cos(a)).toFixed(3)}%`, top: `${(50 + 44 * Math.sin(a)).toFixed(3)}%`, "--c": x.cloth, "--ci": x.ink } as React.CSSProperties}>
            <svg viewBox="0 0 48 48" aria-hidden><path d={SYMBOLS[x.id]} fillRule="evenodd" /></svg><span>{x.name}</span></button>); })}
      </div>
      <div className="nr-now" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={r.id} initial={still ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: still ? 0 : -10 }} transition={{ duration: still ? 0 : 0.2 }}>
            <p className="nr-deva" lang="sa">{r.deva}</p><h2>{r.name}, {r.meaning.toLowerCase()}</h2><p>{r.line}</p><SiteLink className="btn" href={links[r.id].href}>{links[r.id].label}</SiteLink>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
