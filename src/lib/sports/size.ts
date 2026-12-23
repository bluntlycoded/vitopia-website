/** A starting point for the player limits, read from the event page's team size. An admin can change it. */
export function sizeHint(participation: string, teamSize: string): [number, number] {
  if (participation === "solo") return [1, 1];
  const n = [...teamSize.matchAll(/\d+/g)].map((m) => Number(m[0])).filter((x) => x > 0 && x <= 40);
  if (n.length) return [Math.min(...n), Math.max(...n)];
  return /pair/i.test(teamSize) ? [2, 2] : /relay/i.test(teamSize) ? [4, 4] : [2, 15];
}
