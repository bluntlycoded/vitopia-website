/**
 * How far the moving sky has flown (0 to 1) when the home page is scrolled to y. "Who is the guest?" has a zoom of its own, so the
 * sky all but waits while its gates go by, then takes the movement over as the last one passes and flies on down the page.
 * start: where the guest section begins; pinned: how far it scrolls while it stands still; screen: the height of the window.
 */
export function skyPath(y: number, max: number, guest: { start: number; pinned: number; screen: number } | null): number {
  if (max <= 0) return 0;
  const at = Math.min(Math.max(y, 0), max), plain = at / max;
  if (!guest || guest.pinned <= 0) return plain;
  const { start, pinned, screen } = guest, stops: [number, number][] = [[0, 0], [start, 0.1], [start + pinned * 0.68, 0.18], [start + pinned + screen * 0.9, 0.54], [max, 1]];
  if (stops.some(([s], i) => i > 0 && s <= stops[i - 1]![0])) return plain; // the section is not where this path expects it
  const i = stops.findIndex(([s], k) => k > 0 && at <= s), [y0, p0] = stops[i - 1]!, [y1, p1] = stops[i]!;
  return p0 + ((at - y0) / (y1 - y0)) * (p1 - p0);
}
