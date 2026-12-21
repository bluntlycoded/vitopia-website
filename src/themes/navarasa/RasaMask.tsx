"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { Rasa } from "@/types/content";
import { LOOKS, brow, lid } from "./face";
import { rasa as def } from "./rasas";

const spring = { type: "spring", stiffness: 120, damping: 17 } as const;
/** Painted stage face in the manner of temple murals. Lids and brows morph; the mouth cuts. */
export function RasaMask({ rasa, className = "" }: { rasa: Rasa; className?: string }) {
  const l = LOOKS[rasa], d = def(rasa), still = useReducedMotion();
  const t = still ? { duration: 0 } : spring;
  const half = (side: 1 | -1) => (
    <g transform={side === -1 ? "scale(-1 1)" : undefined}>
      <motion.path initial={false} animate={{ d: lid(l) }} transition={t} fill="#FFF9EC" stroke="#160A0C" strokeWidth="6" strokeLinejoin="round" />
      <motion.circle initial={false} animate={{ cx: 45 + l.px * side, cy: -9 + l.py, r: l.pr }} transition={t} fill="#160A0C" />
      {l.extra === "spark" && <circle cx={49} cy={-18} r="3.4" fill="#fff" />}
      <path d="M78 -14 q16 -4 22 -16 q0 18 -20 24Z" fill="#160A0C" />
      <motion.path initial={false} animate={{ d: brow(l) }} transition={t} fill="none" stroke="#160A0C" strokeWidth="9" strokeLinecap="round" />
      <path d="M96 6 Q92 66 52 104" fill="none" stroke="#FFF9EC" strokeWidth="7" /><path d="M88 14 Q82 62 48 94" fill="none" stroke="#C01B2B" strokeWidth="4" />
      <circle cx="112" cy="30" r="13" fill="#E9B23C" stroke="#8A5410" strokeWidth="3" /><circle cx="112" cy="30" r="5" fill="#B3121D" /><path d="M112 43 l-9 20 h18Z" fill="#E9B23C" /><circle cx="112" cy="70" r="5" fill="#FFF9EC" />
    </g>
  );
  return (
    <svg viewBox="-180 -232 360 392" className={`nr-mask ${className}`} role="img" aria-label={`Painted face showing ${d.name}, ${d.meaning.toLowerCase()}`}>
      <circle cy="-46" r="174" fill="#8A5410" /><circle cy="-46" r="168" fill="#E9B23C" /><g>{Array.from({ length: 32 }, (_, i) => <path key={i} transform={`rotate(${i * 11.25} 0 -46)`} d="M0 -210 q9 16 0 32 q-9 -16 0 -32Z" fill={i % 2 ? "#B3121D" : "#1C6B4E"} />)}</g>
      <circle cy="-46" r="126" fill="#B3121D" /><g>{Array.from({ length: 24 }, (_, i) => <circle key={i} transform={`rotate(${i * 15} 0 -46)`} cx="0" cy="-160" r="4.5" fill="#FFF9EC" />)}</g>
      <path d="M-84 -66 L-66 -146 L-34 -118 L0 -204 L34 -118 L66 -146 L84 -66Z" fill="#E9B23C" stroke="#8A5410" strokeWidth="4" strokeLinejoin="round" /><circle cy="-116" r="13" fill="#1C6B4E" stroke="#FFF9EC" strokeWidth="3" /><circle cx="-52" cy="-98" r="8" fill="#B3121D" /><circle cx="52" cy="-98" r="8" fill="#B3121D" /><circle cy="-206" r="8" fill="#B3121D" />
      <motion.path initial={false} animate={{ fill: d.cloth }} transition={{ duration: still ? 0 : 0.6 }} d="M-102 -58 Q0 -96 102 -58 Q112 40 62 102 Q32 136 0 138 Q-32 136 -62 102 Q-112 40 -102 -58Z" stroke="#160A0C" strokeWidth="6" />
      <path d="M-100 -56 Q0 -92 100 -56" fill="none" stroke="#E9B23C" strokeWidth="10" strokeDasharray="2 12" strokeLinecap="round" />
      <path d="M0 -78 q10 18 0 38 q-10 -20 0 -38Z" fill="#B3121D" stroke="#FFF9EC" strokeWidth="2.5" />
      {half(1)}{half(-1)}
      <path d="M-5 -6 Q-9 26 -15 36 Q0 47 15 36 Q9 26 5 -6" fill="none" stroke="#160A0C" strokeWidth="4.5" strokeLinecap="round" /><circle cx="-17" cy="36" r="5" fill="none" stroke="#E9B23C" strokeWidth="3" />
      <AnimatePresence mode="wait" initial={false}>
        <motion.g key={rasa} initial={still ? false : { opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: still ? 0 : 0.14 }}>
          <path d={l.mouth} fill={l.teeth ? "#4A0710" : "#B3121D"} stroke="#160A0C" strokeWidth="4" strokeLinejoin="round" />{l.teeth && <path d={l.teeth} fill="#FFF9EC" />}
          {l.extra === "tear" && <path d="M52 14 q10 16 0 24 q-10 -8 0 -24Z M-52 22 q8 13 0 20 q-8 -7 0 -20Z" fill="#CFE6F5" stroke="#160A0C" strokeWidth="2.5" />}
          {l.extra === "fangs" && <path d="M-26 64 l5 26 l7 -24Z M26 64 l-5 26 l-7 -24Z" fill="#FFF9EC" stroke="#160A0C" strokeWidth="2" />}
          {l.extra === "moustache" && <path d="M0 54 Q-24 48 -44 62 Q-60 64 -60 48 Q-70 74 -42 74 Q-18 70 0 60 Q18 70 42 74 Q70 74 60 48 Q60 64 44 62 Q24 48 0 54Z" fill="#160A0C" />}
          {l.extra === "tongue" && <path d="M6 76 q14 4 18 -2 q4 24 -8 24 q-10 0 -10 -22Z" fill="#D9576A" stroke="#160A0C" strokeWidth="3" />}
        </motion.g>
      </AnimatePresence>
    </svg>
  );
}
