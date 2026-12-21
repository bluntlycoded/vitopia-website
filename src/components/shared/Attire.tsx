import { useId, type CSSProperties, type ReactNode } from "react";

/** Original illustrations of people in Indian dress. Flat shapes, woven-pattern fills, no photographs. */
interface Cloth { main: string; blouse: string; border: string; weave: "ikat" | "buta" | "peaks" | "bandhani" | "plain" }
export const SKIN = ["#8D5535", "#A9683F", "#74432A", "#B97A4E"];
export const HAIR = "#1D1016";
const GOLD = "#F2B632";

function Weave({ id, c }: { id: string; c: Cloth }) {
  const marks: Record<Cloth["weave"], ReactNode> = {
    ikat: <><path d="M0 10 L10 0 L20 10 L10 20Z" fill={c.border} opacity=".85" /><path d="M6 10 L10 6 L14 10 L10 14Z" fill={c.blouse} /></>,
    buta: <path d="M10 4 q6 5 0 12 q-6 -7 0 -12Z" fill={c.border} />,
    peaks: <path d="M0 20 L10 6 L20 20Z" fill={c.border} opacity=".6" />,
    bandhani: <><circle cx="5" cy="5" r="1.8" fill={c.border} /><circle cx="15" cy="15" r="1.8" fill={c.border} /><circle cx="15" cy="5" r="1" fill="#fff" /><circle cx="5" cy="15" r="1" fill="#fff" /></>,
    plain: null,
  };
  return <pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill={c.main} />{marks[c.weave]}</pattern>;
}
export const Face = ({ x = 112, y = 72, skin, moustache = false }: { x?: number; y?: number; skin: string; moustache?: boolean }) => (
  <g transform={`translate(${x - 112} ${y - 72})`}>
    <rect x="103" y="92" width="18" height="28" rx="8" fill={skin} /><ellipse cx="112" cy="72" rx="23" ry="28" fill={skin} />
    <g fill="none" stroke={HAIR} strokeWidth="2.2" strokeLinecap="round"><path d="M98 72 q5 4 10 0 M116 72 q5 4 10 0" /><path d="M97 63 q6 -4 11 -1 M116 62 q6 -3 11 1" strokeWidth="1.8" /></g>
    <path d="M106 87 q6 5 12 0" fill="none" stroke="#A3222E" strokeWidth="2.6" strokeLinecap="round" />
    {moustache && <path d="M101 82 q5 -5 11 -1 q6 -4 11 1" fill="none" stroke={HAIR} strokeWidth="3.4" strokeLinecap="round" />}
  </g>
);
export const Limb = ({ d, c, w: sw = 14 }: { d: string; c: string; w?: number }) => <path d={d} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />;

function Saree({ id, c, skin, raise }: { id: string; c: Cloth; skin: string; raise?: boolean }) {
  const f = `url(#${id})`;
  return <>
    <circle cx="86" cy="58" r="17" fill={HAIR} /><path d="M72 50 q-8 14 4 26" fill="none" stroke="#FFF" strokeWidth="6" strokeDasharray="1 7" strokeLinecap="round" />
    <path d="M150 122 C176 210 194 300 202 384 L170 392 C164 300 152 220 136 160Z" fill={f} /><path d="M202 384 L170 392" stroke={c.border} strokeWidth="12" />
    <Limb d="M88 126 C70 152 62 178 84 206" c={skin} /><Limb d="M88 124 L78 148" c={c.blouse} w={19} />
    <path d="M84 118 C96 109 128 109 142 118 L139 180 L89 180Z" fill={c.blouse} /><path d="M92 176 L138 176 L142 204 L86 204Z" fill={skin} />
    <path d="M86 198 C76 280 60 382 48 458 L182 458 C172 380 154 270 143 198Z" fill={f} />
    <g stroke="#000" strokeOpacity=".2" strokeWidth="3" fill="none"><path d="M106 204 C100 300 92 380 84 456 M114 204 C112 300 110 380 108 456 M122 204 C126 300 130 380 134 456" /></g>
    <path d="M47 451 L183 451" stroke={c.border} strokeWidth="15" /><path d="M47 442 L183 442" stroke={c.blouse} strokeWidth="3" />
    <path d="M84 224 C112 206 132 172 140 114 C152 110 160 120 158 136 C152 180 124 226 84 246Z" fill={f} /><path d="M84 246 C124 226 152 180 158 136" fill="none" stroke={c.border} strokeWidth="6" />
    {raise ? <><Limb d="M144 126 L174 104 L170 58" c={skin} /><path d="M160 74 L180 74 M161 81 L179 81" stroke={GOLD} strokeWidth="4" /><g transform="translate(170 54) rotate(10)"><path d="M0 0 L-31 -30 A43 43 0 0 1 31 -30Z" fill={c.blouse} stroke={GOLD} strokeWidth="3" strokeLinejoin="round" /><path d="M0 0 L-19 -38 M0 0 L-7 -42 M0 0 L7 -42 M0 0 L19 -38" stroke={GOLD} strokeWidth="2" /><path d="M0 -4 L0 10" stroke={GOLD} strokeWidth="5" strokeLinecap="round" /></g></>
      : <><Limb d="M144 126 C166 146 172 168 152 196" c={skin} /><path d="M151 178 L168 186 M148 185 L163 193" stroke={GOLD} strokeWidth="4" /></>}
    <path d="M68 172 L84 178 M70 164 L85 170" stroke={GOLD} strokeWidth="4" />
    <Face skin={skin} /><path d="M86 74 C84 32 140 30 138 72 C130 54 120 48 112 46 C102 48 92 56 86 74Z" fill={HAIR} /><path d="M112 46 L112 56" stroke={GOLD} strokeWidth="3" />
    <circle cx="89" cy="82" r="4" fill={GOLD} /><circle cx="135" cy="82" r="4" fill={GOLD} /><path d="M98 112 q14 18 28 0" fill="none" stroke={GOLD} strokeWidth="5" />
  </>;
}
function Dancer({ id, c, skin }: { id: string; c: Cloth; skin: string }) {
  const f = `url(#${id})`;
  return <>
    <Limb d="M90 132 L44 112 L70 50" c={skin} /><Limb d="M134 132 L180 112 L154 50" c={skin} /><Limb d="M90 132 L70 123" c={c.blouse} w={20} /><Limb d="M134 132 L154 123" c={c.blouse} w={20} />
    <path d="M62 66 L76 72 M162 66 L148 72" stroke={GOLD} strokeWidth="6" /><path d="M70 50 l-8 -16 M70 50 l2 -18 M154 50 l8 -16 M154 50 l-2 -18" stroke={skin} strokeWidth="5" strokeLinecap="round" />
    <path d="M86 122 C98 112 126 112 138 122 L134 206 L90 206Z" fill={c.blouse} />
    <path d="M88 204 L42 330 L66 432 L92 432 L92 352 L132 352 L132 432 L158 432 L182 330 L136 204Z" fill={f} />
    <path d="M84 236 L112 206 L140 236 L160 330 Q112 366 64 330Z" fill={c.border} />
    <g stroke={c.blouse} strokeWidth="4" fill="none"><path d="M112 210 L112 346 M106 214 L88 340 M118 214 L136 340 M100 220 L72 332 M124 220 L152 332" /></g>
    <path d="M64 330 Q112 366 160 330" fill="none" stroke={GOLD} strokeWidth="8" /><path d="M88 208 L136 208" stroke={GOLD} strokeWidth="12" />
    <path d="M66 420 L92 420 M132 420 L158 420" stroke={GOLD} strokeWidth="10" strokeDasharray="5 3" /><Limb d="M78 438 L58 446" c={skin} w={12} /><Limb d="M146 438 L166 446" c={skin} w={12} />
    <Face skin={skin} y={82} /><path d="M86 84 C84 40 140 40 138 84 C130 64 120 58 112 57 C104 58 94 64 86 84Z" fill={HAIR} /><path d="M88 66 Q112 34 136 66" fill="none" stroke="#fff" strokeWidth="7" strokeDasharray="1 7" strokeLinecap="round" /><path d="M94 62 Q112 48 130 62" fill="none" stroke={GOLD} strokeWidth="5" /><path d="M112 54 L112 64" stroke={GOLD} strokeWidth="4" />
    <circle cx="88" cy="94" r="5" fill={GOLD} /><circle cx="136" cy="94" r="5" fill={GOLD} /><path d="M96 122 q16 22 32 0 M100 122 q12 40 24 0" fill="none" stroke={GOLD} strokeWidth="4" />
  </>;
}
function Drummer({ id, c, skin }: { id: string; c: Cloth; skin: string }) {
  const f = `url(#${id})`;
  return <>
    <path d="M90 340 L84 450 L106 450 L112 350 L118 450 L140 450 L134 340Z" fill="#FFF3DC" /><path d="M78 452 L108 452 M116 452 L148 452" stroke="#6B2E12" strokeWidth="12" strokeLinecap="round" />
    <path d="M80 124 C96 112 128 112 144 124 L156 352 L68 352Z" fill={f} /><path d="M68 346 L156 346" stroke={c.border} strokeWidth="9" /><path d="M112 118 L112 220" stroke={c.border} strokeWidth="7" />
    <path d="M84 122 L112 240 M140 122 L112 240" stroke={c.blouse} strokeWidth="9" fill="none" />
    <g><rect x="38" y="212" width="148" height="72" rx="30" fill="#B4532A" /><ellipse cx="46" cy="248" rx="14" ry="36" fill="#FFE9C9" /><ellipse cx="178" cy="248" rx="14" ry="36" fill="#FFE9C9" /><path d="M60 214 L84 282 L108 214 L132 282 L156 214 L168 280" fill="none" stroke={GOLD} strokeWidth="4" /></g>
    <Limb d="M82 132 L44 176 L26 226" c={c.main} w={20} /><Limb d="M28 218 L24 240" c={skin} w={13} /><Limb d="M142 132 L184 164 L200 208" c={c.main} w={20} /><Limb d="M198 204 L202 222" c={skin} w={13} /><path d="M206 200 L186 252" stroke="#5B2A12" strokeWidth="5" strokeLinecap="round" />
    <Face skin={skin} moustache /><path d="M84 64 C80 24 146 20 142 62 C128 52 98 52 84 64Z" fill={c.blouse} /><path d="M84 60 C96 34 122 30 142 48 M88 44 C104 28 128 26 140 38" fill="none" stroke={c.border} strokeWidth="5" /><path d="M138 32 q20 -16 14 -30 q-16 6 -20 26" fill={c.border} />
  </>;
}
function Pancha({ id, c, skin }: { id: string; c: Cloth; skin: string }) {
  const f = `url(#${id})`;
  return <>
    <Limb d="M86 132 L52 108 L42 58" c={c.main} w={20} /><Limb d="M44 70 L40 46" c={skin} w={13} /><Limb d="M138 132 C164 160 166 190 146 220" c={c.main} w={20} /><Limb d="M150 212 L140 228" c={skin} w={13} />
    <path d="M82 122 C96 111 128 111 142 122 L148 250 L76 250Z" fill={c.main} />
    <path d="M76 240 C66 320 60 390 56 446 L108 446 L112 330 L118 446 L170 446 C164 380 158 310 148 240Z" fill="#FFF6E3" />
    <path d="M56 440 L108 440 M118 440 L170 440" stroke={c.border} strokeWidth="10" /><path d="M112 244 L104 446 M112 244 L122 446" stroke={c.border} strokeWidth="6" />
    <path d="M94 118 C86 180 84 230 82 320 L104 320 C104 230 106 180 112 122Z" fill={f} /><path d="M82 314 L104 314" stroke={c.border} strokeWidth="8" /><path d="M90 116 C104 128 126 128 140 118" fill="none" stroke={f} strokeWidth="15" />
    <Limb d="M80 452 L62 456" c={skin} w={11} /><Limb d="M144 452 L162 456" c={skin} w={11} />
    <Face skin={skin} moustache /><path d="M86 66 C84 32 142 30 138 66 C130 52 96 50 86 66Z" fill={HAIR} />
  </>;
}
function HalfSaree({ id, c, skin }: { id: string; c: Cloth; skin: string }) {
  const f = `url(#${id})`;
  return <>
    <path d="M86 70 C60 130 70 200 58 262" fill="none" stroke={HAIR} strokeWidth="13" strokeLinecap="round" /><path d="M72 130 L82 134 M68 176 L78 178" stroke="#FFF" strokeWidth="6" strokeLinecap="round" />
    <Limb d="M88 128 L48 156 L18 134" c={skin} /><Limb d="M88 128 L68 142" c={c.blouse} w={19} /><Limb d="M138 128 L178 146 L206 116" c={skin} /><Limb d="M138 128 L158 138" c={c.blouse} w={19} />
    <path d="M86 118 C98 110 126 110 140 118 L136 176 L92 176Z" fill={c.blouse} /><path d="M94 172 L134 172 L138 198 L90 198Z" fill={skin} />
    <path d="M88 194 C60 260 26 360 8 432 Q112 474 216 432 C196 360 164 260 138 194Z" fill={f} />
    <path d="M10 424 Q112 466 214 424" fill="none" stroke={c.border} strokeWidth="19" /><path d="M20 392 Q112 430 204 392" fill="none" stroke={c.blouse} strokeWidth="5" />
    <g stroke="#000" strokeOpacity=".16" strokeWidth="3" fill="none"><path d="M100 200 C80 290 58 370 44 440 M112 200 L112 450 M124 200 C144 290 166 370 180 440" /></g>
    <path d="M88 200 C110 190 128 160 136 114 C146 110 152 118 150 130 C146 170 124 212 90 226Z" fill={c.border} /><path d="M148 124 C170 170 190 210 214 232 L204 250 C176 224 154 184 140 150Z" fill={c.border} />
    <path d="M88 198 L138 198" stroke={GOLD} strokeWidth="7" /><path d="M30 138 L36 150 M192 122 L200 130" stroke={GOLD} strokeWidth="5" />
    <Face skin={skin} /><path d="M86 74 C84 32 140 30 138 72 C130 54 120 48 112 46 C102 48 92 56 86 74Z" fill={HAIR} /><path d="M112 46 L112 56" stroke={GOLD} strokeWidth="3" /><circle cx="89" cy="82" r="4" fill={GOLD} /><circle cx="135" cy="82" r="4" fill={GOLD} /><path d="M98 112 q14 16 28 0" fill="none" stroke={GOLD} strokeWidth="5" />
  </>;
}
const PEOPLE = {
  pochampally: { Art: Saree, raise: false, skin: 0, c: { main: "#C2185B", blouse: "#1C3FA8", border: "#F2B632", weave: "ikat" } },
  kasavu: { Art: Saree, raise: true, skin: 2, c: { main: "#FFF1D6", blouse: "#0E7C5A", border: "#E0A526", weave: "plain" } },
  kanchipuram: { Art: Saree, raise: true, skin: 1, c: { main: "#6A1B9A", blouse: "#E65100", border: "#F2B632", weave: "buta" } },
  dancer: { Art: Dancer, raise: false, skin: 1, c: { main: "#E65100", blouse: "#B3121D", border: "#0E7C5A", weave: "peaks" } },
  drummer: { Art: Drummer, raise: false, skin: 0, c: { main: "#FF8C00", blouse: "#C2185B", border: "#FFE08A", weave: "bandhani" } },
  pancha: { Art: Pancha, raise: false, skin: 2, c: { main: "#1C6E8C", blouse: "#B3121D", border: "#C62828", weave: "peaks" } },
  halfsaree: { Art: HalfSaree, raise: false, skin: 3, c: { main: "#0E7C5A", blouse: "#C2185B", border: "#FF8C00", weave: "bandhani" } },
} as const satisfies Record<string, { Art: (p: { id: string; c: Cloth; skin: string; raise?: boolean }) => ReactNode; raise: boolean; skin: number; c: Cloth }>;
export type PersonName = keyof typeof PEOPLE;
export function Person({ name, className = "", style }: { name: PersonName; className?: string; style?: CSSProperties }) {
  const id = "w" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const { Art, c, skin, raise } = PEOPLE[name];
  return <svg viewBox="0 -4 224 468" className={`person ${className}`} style={style} aria-hidden focusable="false"><defs><Weave id={id} c={c} /></defs><Art id={id} c={c} skin={SKIN[skin]!} raise={raise} /></svg>;
}
