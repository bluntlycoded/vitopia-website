"use client";
import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import type { Shirt as Design } from "@/lib/vote/server";
import { ROUND, SEES, type Side } from "./fit";
import { CLOSE, pictureUrl, RACK, SPOT } from "./pictures";
import type { Pose } from "./studio";
import { troupe, type Member } from "./troupe";

/** dt: seconds since it was last asked. Infinity: go straight there, for people who have asked for less movement. */
export type Pose3D = (t: number, still: boolean, dt: number) => Pose;
interface Props { design: Design; width: number; rack?: boolean; pose: RefObject<Pose3D>; spun?: number; front?: boolean }
/** A floating shirt in 3D, or the designer's picture as it is when it does not show a clear front and back. */
export function Shirt(p: Props) {
  // eslint-disable-next-line @next/next/no-img-element -- resized by the site itself, at the same widths as the shirts
  return p.design.frontFit === "whole" ? <span className="sh" data-whole aria-hidden><img src={pictureUrl(p.design.front, p.width)} alt="" loading="lazy" decoding="async" /></span> : <Solid {...p} />;
}
const pc = (v: number) => `${(v * 100).toFixed(2)}%`;
/** Cuts the shirt out of the designer's picture, at the size and place the 3D one will take. */
function cut({ at, o }: Side, round: number): CSSProperties {
  const [x, y, w, h] = at.map((v) => v / 1000) as [number, number, number, number], all = 2 * SEES;
  return { left: pc((x + SEES) / all), top: pc((SEES - y - h) / all), width: pc(w / all), height: pc(h / all), clipPath: `polygon(${Array.from({ length: round }, (_, i) => `${pc((o[2 * i]! / 1000 - x) / w)} ${pc((y + h - o[2 * i + 1]! / 1000) / h)}`).join()})` };
}
/** The flat one underneath shows at once, and stays if the device cannot do 3D. It shows the back too, unless the front is asked for. */
function Solid({ design: d, width, rack = false, pose, spun = 0, front = false }: Props) {
  const own = useRef<HTMLCanvasElement>(null), member = useRef<Member | null>(null);
  useEffect(() => {
    const el = own.current!;
    let gone = false, leave = () => {};
    void troupe().then((t) => { if (gone || !t) return; const m: Member = { canvas: el, look: d, width, rack, pose: (...a) => pose.current(...a), spun, solo: width === CLOSE }; member.current = m; leave = t.add(m); });
    return () => { gone = true; leave(); delete el.dataset.on; el.parentElement?.removeAttribute("data-float"); };
    // a new turn (spun) is passed on below without starting over
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, width, rack, pose]);
  useEffect(() => { if (member.current) member.current.spun = spun; }, [spun]);
  const back = !front && !!d.back, pic = pictureUrl(back ? d.back! : d.front, d.n ? RACK : SPOT); // in a round of fights (no numbers) every view uses the one size
  return <span className="sh" aria-hidden><canvas ref={own} /><span className="sh-flat" data-kind={d.kind} data-own={!!d.shape || undefined} style={d.shape ? undefined : ({ "--pic": `url("${pic}")` } as CSSProperties)}>
    {/* eslint-disable-next-line @next/next/no-img-element -- the same small file the 3D shirt uses, so it is downloaded once */}
    <img src={pic} alt="" loading="lazy" decoding="async" data-fit={d.shape ? undefined : back ? d.backFit : d.frontFit} style={d.shape ? cut(back ? d.shape.b : d.shape.f, ROUND[d.kind]) : undefined} /></span></span>;
}
