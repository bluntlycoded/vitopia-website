import type { Fit, Shape } from "@/components/vote/fit";
import shapes from "./shapes.json";

/**
 * The outlines of the shirts whose pictures went in through the dashboard, which has no field for an outline. Found by the addresses of both pictures,
 * so a design whose picture is changed loses its outline, as it does in the database. An outline in the database always comes first.
 */
const known = new Map(Object.entries(shapes as unknown as Record<string, Shape>));
export const shapeFor = (d: { front: string; back: string | null; shape?: Shape | null }): Shape | null => d.shape ?? known.get(`${d.front} ${d.back}`) ?? null;
/** The design with its outline. The database calls a hoodie without one a flat picture ("whole"); with one it is worn like the rest. */
export function withShape<T extends { front: string; back: string | null; frontFit: Fit; shape?: Shape | null }>(d: T): T {
  const shape = shapeFor(d);
  return d.shape || !shape ? d : { ...d, shape, frontFit: d.frontFit === "whole" ? "print" : d.frontFit };
}
