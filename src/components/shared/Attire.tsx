import type { CSSProperties } from "react";

/** The people of the festival. Each is a computer-made figure of nobody in particular, rendered at 600 by 1080 on a clear ground. */
export type PersonName = "cricketer" | "hooper" | "pochampally" | "kasavu" | "kanchipuram" | "dancer" | "drummer" | "pancha" | "halfsaree";
const H = 636, W = (H * 600) / 1080; // the picture is taller and wider than its frame, so a raised bat or ball may reach past it
export function Person({ name, className = "", style }: { name: PersonName; className?: string; style?: CSSProperties }) {
  return <svg viewBox="0 -4 224 468" className={`person ${className}`} style={style} aria-hidden focusable="false"><image href={`/people/${name}.webp`} x={112 - W / 2} y={464 - H * 0.985} width={W} height={H} /></svg>;
}
