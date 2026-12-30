import type { CSSProperties, ReactNode } from "react";

export type Seat = { key: string; href: string; away: boolean; level: string; face: ReactNode };
const LEVEL: Record<string, string> = { title: "Title sponsor", platinum: "Platinum", gold: "Gold", silver: "Silver", partner: "Partner", media: "Media partner" };
export const levelName = (tier: string) => LEVEL[tier] ?? tier;
/** Before any sponsor is confirmed: one open seat of each kind. */
export const OPEN_LEVELS = Object.values(LEVEL);

/** Six at most go round together, or their names would touch on a phone; more than that take turns, in groups as even as they can be. */
const MOST = 6, STAY = 14;
const css = (v: Record<string, string | number>) => v as CSSProperties;

/**
 * The sponsors circle the VITopia logo on a tilted ring: large and bright in front, small and faint behind it. CSS alone moves them; they wait under the pointer, for the keyboard and with
 * Pause (.vx-belt-stop in Home.tsx), and stand in plain rows for people who ask for less motion. Each goes left and right with one movement and up and down with another, a quarter of a turn apart: together a ring.
 */
export function SponsorOrbit({ seats, nonce }: { seats: Seat[]; nonce?: string }) {
  const n = Math.max(1, Math.ceil(seats.length / MOST)), groups = Array.from({ length: n }, (_, g) => seats.slice(Math.round(g * seats.length / n), Math.round((g + 1) * seats.length / n))), part = 100 / n, at = (k: number) => `${(part * k).toFixed(2)}%`;
  const turns = n < 2 ? "" : `@media (prefers-reduced-motion:no-preference){.vx-orbit ul{animation:vx-orbit-turn ${n * STAY}s linear var(--at) infinite}@keyframes vx-orbit-turn{0%{opacity:0;visibility:visible}${at(.07)},${at(.93)}{opacity:1;visibility:visible}${at(1)}{opacity:0;visibility:visible}${(part + .01).toFixed(2)}%,100%{opacity:0;visibility:hidden}}}`;
  return <div className="vx-orbit"><style nonce={nonce} suppressHydrationWarning>{ORBIT + turns}</style><i /><i />
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className="vx-orbit-sun" src="/brand/vitopia-logo-2027.webp" width={970} height={382} alt="" loading="lazy" />
    {groups.map((group, g) => <ul key={g} style={css({ "--at": `${(g - n) * STAY}s` })}>{group.map((s, i) => <li key={s.key} style={css({ "--p": -i / group.length })}><span>
      <a href={s.href} {...(s.away ? { target: "_blank", rel: "noopener noreferrer sponsored" } : {})}><small>{s.level}</small>{s.face}</a></span></li>)}</ul>)}
  </div>;
}

const ORBIT = `
.vx-orbit{position:relative;height:430px;max-width:1200px;margin:0 auto;container-type:inline-size;--rx:min(50cqw - 106px,450px);--ry:148px;--T:36s;--gold:#ffc65c;--line:rgb(173 195 225/.32)}html.light .vx-orbit{--gold:#9a6100;--line:rgb(24 37 53/.28)}
.vx-orbit>i{position:absolute;left:50%;top:50%;width:calc(var(--rx)*2);height:calc(var(--ry)*2);translate:-50% -50%;border:1.5px solid var(--line);border-radius:50%}.vx-orbit>i+i{width:calc(var(--rx)*2 + 38px);height:calc(var(--ry)*2 + 30px);border:1.5px dashed var(--gold);opacity:.4}
.vx-orbit-sun{position:absolute;left:50%;top:50%;width:min(46cqw,390px);height:auto;translate:-50% -50%;z-index:2;pointer-events:none}
.vx-orbit ul{margin:0;padding:0;list-style:none}.vx-orbit li{position:absolute;left:50%;top:50%;width:0;height:0}.vx-orbit li span{display:block;width:0;height:0}
.vx-orbit a{position:absolute;translate:-50% -50%;box-sizing:border-box;width:max-content;padding:11px 24px;border-radius:40px;border:1.5px solid #ffc65c;background:#11182c;color:#fff4df;text-align:center;text-decoration:none}.vx-orbit :is(a,b,small){text-shadow:none!important}
.vx-orbit small{display:block;font:600 .92rem/1.2 "Roboto Condensed Variable",system-ui,sans-serif;color:#ffc65c}.vx-orbit b{display:block;font:400 1.38rem/1.15 "Lilita One",sans-serif;letter-spacing:.01em;white-space:nowrap}
.vx-orbit a:has(img){background:#fff8ea}.vx-orbit a:has(img) small{color:#6b4300}.vx-orbit a img{display:block;width:auto;height:auto;max-width:150px;max-height:48px;margin:3px auto 0;object-fit:contain}
.vx-orbit a:focus-visible{outline:3px solid var(--gold);outline-offset:4px}@media (hover:hover){.vx-orbit a:hover b{color:#ffc65c}}
@media (max-width:760px){.vx-orbit{height:236px;--ry:72px;--rx:35.5cqw}.vx-orbit a{padding:6px 7px}.vx-orbit b{font-size:.84rem}.vx-orbit small{font-size:.78rem}.vx-orbit a img{max-width:92px;max-height:34px}.vx-orbit-sun{width:33cqw}}
@media (max-width:374px){.vx-orbit a{padding:5px}.vx-orbit b{font-size:.76rem}.vx-orbit small{font-size:.72rem}.vx-orbit a img{max-width:76px;max-height:28px}}
@media (prefers-reduced-motion:no-preference){
.vx-orbit li{animation:vx-orbit-x calc(var(--T)/2) cubic-bezier(.364,0,.636,1) calc(var(--p)*var(--T)) infinite alternate,vx-orbit-z var(--T) linear calc(var(--p)*var(--T)) infinite}.vx-orbit li span{animation:vx-orbit-y calc(var(--T)/2) cubic-bezier(.364,0,.636,1) calc(var(--p)*var(--T) - var(--T)*.25) infinite alternate}
@keyframes vx-orbit-x{from{translate:calc(var(--rx)*-1) 0}to{translate:var(--rx) 0}}@keyframes vx-orbit-y{from{transform:translateY(calc(var(--ry)*-1)) scale(.7);opacity:.55}to{transform:translateY(var(--ry)) scale(1.06);opacity:1}}@keyframes vx-orbit-z{0%,49.9%{z-index:1}50%,100%{z-index:3}}
.vx-belt:has(.vx-belt-stop input:checked,.vx-orbit a:focus-visible) .vx-orbit *{animation-play-state:paused}@media (hover:hover){.vx-orbit:has(a:hover) *{animation-play-state:paused}}}
@media (prefers-reduced-motion:reduce){.vx-orbit{height:auto;padding:18px 10px 0}.vx-orbit>i{display:none}.vx-orbit-sun{position:static;translate:none;display:block;margin:0 auto 18px}.vx-orbit ul{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin-top:14px}.vx-orbit :is(li,li span,a){position:static;translate:none;width:auto;height:auto}.vx-orbit a{display:block}}
`;
