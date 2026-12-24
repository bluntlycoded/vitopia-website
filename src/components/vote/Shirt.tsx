"use client";
import { useEffect, useRef, type CSSProperties, type RefObject } from "react";
import type { Shirt as Design } from "@/lib/vote/server";
import { CLOSE, pictureUrl, RACK } from "./pictures";
import type { Pose } from "./studio";
import { troupe, type Member } from "./troupe";

export type Pose3D = (t: number, still: boolean) => Pose;
/** A floating 3D shirt. The flat one underneath shows at once, and stays if the device cannot do 3D. */
export function Shirt({ design: d, width, rack = false, pose, spun = 0 }: { design: Design; width: number; rack?: boolean; pose: RefObject<Pose3D>; spun?: number }) {
  const own = useRef<HTMLCanvasElement>(null), member = useRef<Member | null>(null);
  useEffect(() => {
    const el = own.current!;
    let gone = false, leave = () => {};
    void troupe().then((t) => { if (gone || !t) return; member.current = { canvas: el, look: d, width, rack, pose: (a, b) => pose.current(a, b), spun, solo: width === CLOSE }; leave = t.add(member.current); });
    return () => { gone = true; leave(); delete el.dataset.on; el.parentElement?.removeAttribute("data-float"); };
    // a new turn (spun) is passed on below without starting over
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, width, rack, pose]);
  useEffect(() => { if (member.current) member.current.spun = spun; }, [spun]);
  const pic = pictureUrl(d.front, RACK);
  return <span className="sh" aria-hidden><canvas ref={own} /><span className="sh-flat" style={{ "--pic": `url("${pic}")` } as CSSProperties}>
    {/* eslint-disable-next-line @next/next/no-img-element -- the same small file the 3D shirt uses, so it is downloaded once */}
    <img src={pic} alt="" loading="lazy" decoding="async" data-full={d.frontFull || undefined} /></span></span>;
}
