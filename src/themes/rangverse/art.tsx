/** Hand-plotted brush lettering. Each stroke is one pull of a loaded brush, drawn on in writing order. */
const LETTERS: { x: number; strokes: string[] }[] = [
  { x: 0, strokes: ["M10 14 C24 52 38 96 52 134", "M52 134 C64 92 80 46 104 4"] },
  { x: 122, strokes: ["M18 12 C24 52 16 92 22 134"] },
  { x: 164, strokes: ["M2 22 C38 12 74 20 112 8", "M58 18 C52 58 62 98 54 136"] },
  { x: 288, strokes: ["M62 12 C12 10 0 62 14 100 C28 140 88 138 102 92 C112 50 92 8 46 18"] },
  { x: 412, strokes: ["M20 12 C26 52 16 96 22 138", "M14 18 C62 -4 110 22 94 58 C82 84 46 84 22 78"] },
  { x: 524, strokes: ["M18 12 C24 52 16 92 22 134"] },
  { x: 566, strokes: ["M4 136 C22 92 40 48 56 4", "M56 4 C70 50 86 94 106 132", "M24 94 C46 84 66 90 92 86"] },
];
export function BrushWordmark({ title }: { title: string }) {
  const custom = title.trim().toLowerCase() !== "vitopia";
  if (custom) return <h1 className="rv-title rv-title-text">{title}</h1>;
  let n = 0;
  const strokes = LETTERS.flatMap((l) => l.strokes.map((d) => ({ d, x: l.x, i: n++ })));
  const layer = (cls: string) => <g className={cls}>{strokes.map((s) => <path key={s.i} d={s.d} pathLength={1} transform={`translate(${s.x} 0)`} style={{ animationDelay: `${0.15 + s.i * 0.09}s` }} />)}</g>;
  return (
    <h1 className="rv-title">
      <span className="sr-only">VITopia</span>
      <svg viewBox="-26 -26 730 196" aria-hidden focusable="false">
        <defs><filter id="rv-dry" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.018 0.16" numOctaves="2" seed="4" /><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G" /></filter></defs>
        <g filter="url(#rv-dry)">{layer("ink ink-3")}{layer("ink ink-2")}{layer("ink ink-1")}</g>
        <g className="ink-dots"><circle cx="118" cy="-8" r="5" /><circle cx="132" cy="158" r="7" /><circle cx="404" cy="-12" r="4" /><circle cx="694" cy="30" r="6" /><circle cx="272" cy="160" r="5" /><circle cx="520" cy="164" r="4" /></g>
      </svg>
    </h1>
  );
}
const ring = (n: number, f: (a: number) => React.ReactNode) => Array.from({ length: n }, (_, i) => <g key={i} transform={`rotate(${(360 / n) * i})`}>{f(i)}</g>);
/** Kalamkari-style sun: petals, vines and dotted outlines around a glowing core. */
export function KalamkariSun() {
  return (
    <svg viewBox="-200 -200 400 400" className="rv-sun" aria-hidden focusable="false" data-spin="50">
      <g className="s1">{ring(24, () => <path d="M0 -186 Q12 -160 0 -140 Q-12 -160 0 -186Z" />)}</g>
      <g className="s2">{ring(12, () => <><path d="M0 -146 C30 -128 26 -96 0 -84 C-26 -96 -30 -128 0 -146Z" /><path className="line" d="M0 -138 L0 -92 M0 -120 L10 -130 M0 -120 L-10 -130 M0 -106 L9 -114 M0 -106 L-9 -114" /></>)}</g>
      <g className="s3">{ring(36, () => <circle cx="0" cy="-151" r="2.4" />)}</g>
      <circle r="82" className="core" /><g className="s4">{ring(16, () => <path d="M0 -76 Q14 -56 0 -40 Q-14 -56 0 -76Z" />)}</g>
      <circle r="38" className="core2" /><g className="s4">{ring(8, () => <path d="M0 -32 Q8 -20 0 -8 Q-8 -20 0 -32Z" />)}</g>
    </svg>
  );
}
/** A torn, loaded paint edge used where one colour field runs into the next. */
export function PaintEdge({ className = "" }: { className?: string }) {
  return <svg className={`rv-edge ${className}`} viewBox="0 0 1440 130" preserveAspectRatio="none" aria-hidden focusable="false"><path d="M0 130 V58 C40 40 70 74 118 60 C160 48 172 18 214 30 C250 40 246 92 288 88 C330 84 330 34 382 36 C440 38 442 76 500 70 C552 64 560 10 616 18 C664 26 650 104 700 100 C744 96 742 48 800 46 C858 44 868 80 922 74 C980 68 980 22 1034 28 C1080 34 1078 88 1126 84 C1172 80 1180 38 1236 40 C1290 42 1296 70 1346 62 C1390 56 1408 34 1440 44 V130Z" /></svg>;
}
/** Kalamkari vine, repeated as a border. */
export function VineBorder() {
  return <svg className="rv-vine" aria-hidden focusable="false" height="44" width="100%"><defs><pattern id="rv-vine" width="120" height="44" patternUnits="userSpaceOnUse"><path d="M0 22 C20 2 40 2 60 22 C80 42 100 42 120 22" fill="none" stroke="currentColor" strokeWidth="2.5" /><path d="M30 8 q-10 12 0 22 q10 -10 0 -22Z M90 36 q-10 -12 0 -22 q10 10 0 22Z" fill="currentColor" /><circle cx="60" cy="22" r="5" fill="currentColor" /><circle cx="0" cy="22" r="5" fill="currentColor" /><circle cx="120" cy="22" r="5" fill="currentColor" /><circle cx="12" cy="36" r="2" fill="currentColor" /><circle cx="48" cy="38" r="2" fill="currentColor" /><circle cx="72" cy="6" r="2" fill="currentColor" /><circle cx="108" cy="8" r="2" fill="currentColor" /></pattern></defs><rect width="100%" height="44" fill="url(#rv-vine)" /></svg>;
}
