"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import past from "@/content/past2026.json";

const CABINS = 12, TURN = 84_000; // photos riding at once, and the time of one full turn
/** The caption without its date: the wheel says the year. */
const words = (cap: string) => cap.split(",")[0]!;
const small = (f: string) => `/art/past26/${f}_s.webp`;

/**
 * The photographs of VITopia 2026 on a giant wheel. It rolls by itself, faster while the page is scrolled, and can be pushed round by hand. CSS moves it; the script changes
 * a cabin's photograph at the foot of the wheel, where it is out of sight, so every one of them has its turn. It waits while off the screen, under the pointer, for the keyboard and with
 * Pause; for people who ask for less motion it stands still.
 */
/* eslint-disable @next/next/no-html-link-for-pages, @next/next/no-img-element */
export function PhotoWheel({ nonce }: { nonce?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cabins = [...el.querySelectorAll<HTMLElement>("li")], shown = cabins.map((_, i) => i), off = new AbortController(), { signal } = off;
    const turning = [el.querySelector("svg")!, ...cabins].flatMap((e) => e.getAnimations()); // the turn itself, not the swing of each cabin
    const start = turning.map((a) => Number(a.currentTime ?? 0));
    turning.forEach((a, i) => { a.currentTime = start[i]! + TURN * 50; }); // far from its beginning, so it can be pushed backwards too
    const push = (ms: number) => { for (const a of turning) a.currentTime = Number(a.currentTime) + ms; };

    cabins.forEach((c, i) => c.addEventListener("animationiteration", (e) => {
      if (e.target !== c) return;
      const p = past[shown[i] = (shown[i]! + CABINS) % past.length]!, img = c.querySelector("img")!;
      img.src = small(p.f); img.alt = p.alt; c.querySelector("span")!.textContent = words(p.cap);
    }, { signal }));

    let near = false, last = scrollY, speed = 0, frame = 0, x: number | null = null, moved = 0, before = 0;
    const roll = (now: number) => { // what is left of a push dies away
      frame = 0; const dt = Math.min(50, now - before || 16); before = now;
      if (x === null) push(speed * dt); speed *= Math.exp(-dt / 420);
      if (Math.abs(speed) > .05 && near) frame = requestAnimationFrame(roll);
    };
    const go = (s: number) => { speed = Math.max(-14, Math.min(14, s)); if (!frame) { before = 0; frame = requestAnimationFrame(roll); } };
    const eye = new IntersectionObserver(([e]) => { near = !!e?.isIntersecting; el.toggleAttribute("data-away", !near); if (near) el.querySelectorAll("img").forEach((i) => { i.loading = "eager"; }); }, { rootMargin: "200px" });
    eye.observe(el);
    const held = () => !!el.parentElement?.querySelector<HTMLInputElement>("input")?.checked;
    addEventListener("scroll", () => { const d = scrollY - last; last = scrollY; if (near && x === null && !held() && Math.abs(d) < 400) go(speed + d * .05); }, { passive: true, signal });
    // by hand: the wheel follows the finger, and rolls on when it is let go
    const perPx = () => TURN / (2 * Math.PI * (el.querySelector("svg")!.clientWidth / 2 || 400));
    el.addEventListener("pointerdown", (e) => { if (e.button) return; x = e.clientX; moved = 0; speed = 0; }, { signal });
    addEventListener("pointermove", (e) => { if (x === null) return; const d = e.clientX - x; x = e.clientX; moved += Math.abs(d); push(d * perPx()); speed = d * perPx() / 16; if (moved > 6) el.setAttribute("data-held", ""); }, { signal });
    const drop = () => { if (x === null) return; x = null; el.removeAttribute("data-held"); if (moved > 6) go(speed); };
    for (const t of ["pointerup", "pointercancel"] as const) addEventListener(t, drop, { signal });
    el.addEventListener("dragstart", (e) => e.preventDefault(), { signal });
    el.addEventListener("click", (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, { capture: true, signal });
    return () => { off.abort(); eye.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  return <section className="vx-wheel" aria-labelledby="vxwheel"><style nonce={nonce} suppressHydrationWarning>{CSS}</style>
    <div className="rule"><h2 id="vxwheel">Round we go again</h2></div>
    <div className="vw-room"><div className="vw" ref={ref}>
      <svg viewBox="-500 -500 1000 1000" aria-hidden>
        {Array.from({ length: CABINS }, (_, i) => <path key={i} d="M-7-90 0-484 7-90M-60-300-0-484 60-300" transform={`rotate(${(i * 360) / CABINS})`} />)}
        <circle r="300" /><circle r="484" className="vw-rim" /><circle r="462" />
        <circle r="484" className="vw-bulbs" pathLength={144} /><circle r="484" className="vw-bulbs vw-odd" pathLength={144} />
      </svg>
      <p className="vw-hub"><span>VITOPIA</span><b>2026</b></p>
      <ul>{past.slice(0, CABINS).map((p, i) => <li key={p.f} style={{ "--i": i } as CSSProperties}>
        <a href="/gallery"><img src={small(p.f)} alt={p.alt} width={520} height={347} loading="lazy" decoding="async" draggable={false} /><span>{words(p.cap)}</span></a></li>)}</ul>
    </div></div>
    <div className="vw-more"><label className="vx-belt-stop"><input type="checkbox" /><span>Pause</span></label><a href="/gallery">See all the photos</a></div>
  </section>;
}
/* eslint-enable @next/next/no-html-link-for-pages, @next/next/no-img-element */

const CSS = `
.vx-wheel{position:relative;padding-block:clamp(28px,5vw,64px) 24px}.vw-room{container-type:inline-size}
.vw{--R:min(50cqw,560px);--w:calc(var(--R)*.41);--T:${TURN}ms;position:relative;height:calc(var(--R)*1.13);overflow:hidden;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-mask:linear-gradient(#000 88%,transparent),linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent);-webkit-mask-composite:source-in;mask:linear-gradient(#000 88%,transparent),linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent);mask-composite:intersect}.vw[data-held]{cursor:grabbing}
.vw svg{position:absolute;max-width:none;left:50%;top:0;width:calc(var(--R)*2);height:calc(var(--R)*2);margin-left:calc(var(--R)*-1);overflow:visible;fill:none;stroke:#7d6bd0;stroke-width:2.5;stroke-opacity:.6}
.vw svg .vw-rim{stroke:#ffc65c;stroke-width:5;stroke-opacity:.9}.vw svg .vw-bulbs{stroke:#fff1c4;stroke-width:13;stroke-linecap:round;stroke-dasharray:0 2;stroke-opacity:1}.vw svg .vw-odd{stroke-dashoffset:1;stroke:#ff9d3c}
.vw-hub{position:absolute;left:50%;top:var(--R);translate:-50% -50%;margin:0;width:calc(var(--R)*.4);aspect-ratio:1;border-radius:50%;box-sizing:border-box;border:4px solid #ffc65c;background:#1b1244;display:grid;place-content:center;text-align:center;padding-bottom:calc(var(--R)*.1);z-index:2}
.vw-hub b{font:400 calc(var(--R)*.115)/1 "Lilita One",sans-serif;color:#ffc65c}.vw-hub{gap:2px}.vw-hub span{letter-spacing:.02em;font:600 calc(9px + var(--R)*.016)/1.2 "Roboto Condensed Variable",system-ui,sans-serif;color:#fff4df}
.vw ul{list-style:none;margin:0;padding:0}.vw li{--a:calc(var(--i)*360deg/${CABINS} - 60deg);position:absolute;left:50%;top:var(--R);width:0;height:0;transform:rotate(var(--a)) translateY(calc(var(--R)*-.968)) rotate(calc(var(--a)*-1))}
.vw a{position:absolute;left:calc(var(--w)/-2);top:calc(var(--R)*.045);width:var(--w);box-sizing:border-box;display:block;border:3px solid #ffc65c;border-radius:12px 12px 20px 20px;background:#1b1244;color:#fff4df;text-decoration:none;transform-origin:50% calc(var(--R)*-.045)}
.vw a::before{content:"";position:absolute;left:50%;bottom:100%;width:calc(var(--R)*.1);height:calc(var(--R)*.045);translate:-50% 0;background:#ffc65c;clip-path:polygon(44% 0,56% 0,100% 100%,90% 100%,50% 18%,10% 100%,0 100%)}
.vw img{display:block;width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:9px 9px 0 0;pointer-events:none}.vw a span{display:block;padding:5px 8px 7px;font:600 clamp(.74rem,calc(var(--R)*.029),.98rem)/1.15 "Roboto Condensed Variable",system-ui,sans-serif;text-align:center;text-wrap:balance}
.vw a:focus-visible{outline:3px solid #fff;outline-offset:3px}.vw-more{display:flex;justify-content:center;align-items:center;gap:18px;margin-top:14px}.vw-more .vx-belt-stop{margin:0}.vw-more a{color:var(--cream);text-decoration:underline;text-underline-offset:4px;padding:6px 0}
@media (max-width:760px){.vw{--R:92cqw;--w:calc(var(--R)*.43)}}
@media (prefers-reduced-motion:no-preference){
.vw svg{animation:vw-rim var(--T) linear infinite}.vw li{animation:vw-ride var(--T) linear calc((var(--i) + 4)*var(--T)/-${CABINS}) infinite}.vw a{animation:vw-swing 4.4s ease-in-out calc(var(--i)*-1.3s) infinite alternate}.vw-bulbs{animation:vw-lit 1.1s steps(1) infinite}.vw-odd{animation-delay:-.55s}
@keyframes vw-rim{to{transform:rotate(360deg)}}@keyframes vw-ride{from{transform:rotate(180deg) translateY(calc(var(--R)*-.968)) rotate(-180deg)}to{transform:rotate(540deg) translateY(calc(var(--R)*-.968)) rotate(-540deg)}}@keyframes vw-swing{from{transform:rotate(-2.4deg)}to{transform:rotate(2.4deg)}}@keyframes vw-lit{50%{stroke-opacity:.35}}
.vw[data-away] *,.vx-wheel:has(.vx-belt-stop input:checked,.vw a:focus-visible) .vw *{animation-play-state:paused}@media (hover:hover){.vw:not([data-held]):has(a:hover) *{animation-play-state:paused}}}
@media (min-width:761px) and (max-width:1179px){.vx-wheel .rule{padding-inline:var(--gap)}}
@media (prefers-reduced-motion:reduce){.vx-wheel .vx-belt-stop{display:none}}
`;
