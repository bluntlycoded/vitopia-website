const turns = (n: number, offset = 0) => Array.from({ length: n }, (_, i) => `rotate(${(i * 360) / n + offset})`);
/** A ring of round beads, drawn as one dotted circle. */
const Beads = ({ r, n, size }: { r: number; n: number; size: number }) => <circle r={r} pathLength={n} fill="none" stroke="#f0cf8c" strokeWidth={size} strokeLinecap="round" strokeDasharray="0 1" />;

/** The carved chariot wheel of the Konark sun temple: eight broad spokes with medallions, eight slim ones, a petalled and beaded rim. */
export function Chakra() {
  return <div className="my-chakra" aria-hidden><svg viewBox="-500 -500 1000 1000" focusable="false">
    <defs>
      <linearGradient id="ck-lit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#dcb873" /><stop offset=".45" stopColor="#976a29" /><stop offset="1" stopColor="#43280f" /></linearGradient>
      <linearGradient id="ck-edge" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#c3974b" /><stop offset=".5" stopColor="#6e471a" /><stop offset="1" stopColor="#341d0b" /></linearGradient>
      <linearGradient id="ck-spoke"><stop offset="0" stopColor="#603c17" /><stop offset=".45" stopColor="#cca25a" /><stop offset="1" stopColor="#4b2e0d" /></linearGradient>
      <radialGradient id="ck-boss" cx=".35" cy=".3"><stop offset="0" stopColor="#f0d294" /><stop offset=".5" stopColor="#9f702d" /><stop offset="1" stopColor="#3a200c" /></radialGradient>
      <path id="ck-petal" d="M0 -467 C13 -457 13 -438 0 -426 C-13 -438 -13 -457 0 -467Z" fill="url(#ck-boss)" />
      <path id="ck-leaf" d="M0 -74 C11 -62 9 -46 0 -36 C-9 -46 -11 -62 0 -74Z" fill="url(#ck-boss)" />
      <g id="ck-broad"><path d="M-9 -398 L-9 -330 C-34 -300 -34 -250 -11 -222 L-15 -92 H15 L11 -222 C34 -250 34 -300 9 -330 L9 -398Z" fill="url(#ck-spoke)" stroke="#2c180a" strokeWidth="3" /><circle cy="-276" r="19" fill="url(#ck-boss)" stroke="#2c180a" strokeWidth="3" /><circle cy="-276" r="7" fill="#43280f" /><path d="M-20 -396 H20 L10 -376 H-10Z" fill="url(#ck-spoke)" /></g>
      <g id="ck-slim"><path d="M-5 -398 L-3.5 -92 H3.5 L5 -398Z" fill="url(#ck-spoke)" /><circle cy="-250" r="9" fill="url(#ck-boss)" /></g>
    </defs>
    <circle r="446" fill="none" stroke="url(#ck-lit)" strokeWidth="84" /><circle r="446" fill="none" stroke="#341d0b" strokeWidth="50" opacity=".55" /><circle r="488" fill="none" stroke="url(#ck-edge)" strokeWidth="12" /><circle r="404" fill="none" stroke="url(#ck-edge)" strokeWidth="12" />
    {turns(48).map((t) => <use key={t} href="#ck-petal" transform={t} />)}<Beads r={478} n={96} size={7} /><Beads r={414} n={84} size={7} />
    {turns(8).map((t) => <use key={t} href="#ck-broad" transform={t} />)}{turns(8, 22.5).map((t) => <use key={t} href="#ck-slim" transform={t} />)}
    <circle r="96" fill="url(#ck-lit)" stroke="#2c180a" strokeWidth="4" /><circle r="76" fill="#43280f" />{turns(16).map((t) => <use key={t} href="#ck-leaf" transform={t} />)}<circle r="34" fill="url(#ck-boss)" stroke="#2c180a" strokeWidth="3" />
  </svg></div>;
}
