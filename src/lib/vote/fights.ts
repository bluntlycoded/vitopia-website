/** One design against another: the one that stays meets the next, until one is left. The database works the points out again by the same rules (app.cast_shirt_fights). */
export interface Fights { /** every design, in the order they come in */ order: string[]; /** who was swiped out of each fight */ outs: string[] }
export interface Score { /** who stands left and right now; null once that side has nobody left to send in */ sides: [string | null, string | null]; points: Map<string, number>; champion: string | null }

export function score({ order, outs }: Fights): Score {
  const sides: Score["sides"] = [order[0] ?? null, order[1] ?? null], points = new Map(order.map((id) => [id, 0])); let next = 2;
  for (const out of outs) { const s = sides[0] === out ? 0 : 1, stays = sides[1 - s]!; points.set(stays, points.get(stays)! + 1); sides[s] = order[next++] ?? null; }
  const champion = order.length > 1 && outs.length === order.length - 1 ? (sides[0] ?? sides[1]) : null;
  if (champion) points.set(champion, order.length - 1); // it has beaten all the others, however late it came in
  return { sides, points, champion };
}
/** Best first. */
export const ranking = (f: Fights) => { const { points, champion } = score(f); return [...f.order].sort((a, b) => Number(b === champion) - Number(a === champion) || points.get(b)! - points.get(a)!); };

/** What the browser kept from before, if it still fits the order this voter has now. */
export function resume(kept: unknown, now: string[]): Fights | null {
  const { order, outs } = (kept ?? {}) as Partial<Record<keyof Fights, unknown>>;
  if (!Array.isArray(order) || !Array.isArray(outs) || order.join() !== now.join() || outs.length >= order.length) return null;
  const f: Fights = { order: now, outs: [] };
  for (const out of outs) { if (typeof out !== "string" || !score(f).sides.includes(out)) return null; f.outs.push(out); }
  return f;
}
