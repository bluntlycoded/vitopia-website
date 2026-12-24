/** How far a scene has been lightened: 0 everything, 1 lower resolution, 2 lower still and no glows on the stage, 3 no 3D for now: a picture of it instead. */
export type Pace = 0 | 1 | 2 | 3;
/** Picks the next step from the usual time between frames, in milliseconds. It only ever gets lighter, so the picture never flips back and forth. */
export function nextPace(now: Pace, frame: number): Pace {
  if (now === 3 || frame <= 28) return now; // 36 frames a second or better
  if (frame > 80 && now === 0) return 2; // far too slow, so skip a step
  if (now === 2) return frame > 50 ? 3 : 2; // under 20 even when lightened
  return (now + 1) as Pace;
}
export const median = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1] ?? 0;
