import { z } from "zod";
/** Each batch votes at its own time, so that the whole campus does not come at once. A batch is the year in a student's address: asha.26bce7001@vitapstudent.ac.in is of batch 26.
 *  Times are set on the dashboard and hold for both votes. They only narrow a round that is open: they never open one. */
export interface Turn { /** null: every student whose batch is not in the list. */ batch: number | null; opens: string; closes: string | null }
const time = z.iso.datetime();
export const turnsSchema = z.object({ on: z.boolean(), turns: z.array(z.object({ batch: z.number().int().min(0).max(99).nullable(), opens: time, closes: time.nullable() })).max(12) })
  .refine((v) => v.turns.every((t) => !t.closes || Date.parse(t.closes) > Date.parse(t.opens)), "Each batch has to finish after it starts.")
  .refine((v) => new Set(v.turns.map((t) => t.batch)).size === v.turns.length, "A batch is in the list twice.")
  .refine((v) => !v.on || v.turns.some((t) => t.batch === null), "Set a start time for the other batches too, so that nobody is left out."); // without it, a student outside the list could never vote
export type Turns = z.infer<typeof turnsSchema>;

const STUDENTS = "@vitapstudent.ac.in";
/** The batch in a student's address, or null when it names none. */
export const batchOf = (email: string): number | null => { const m = /(?:^|\D)(\d{2})[a-z]{2,4}\d*$/.exec(email.trim().toLowerCase().replace(/@.*$/, "")); return m ? Number(m[1]) : null; };
/** The time of this person's batch when that is not now. Null: they may vote. Everyone who is not a student may vote at any time. */
export function outOfTurn(email: string, turns: Turn[], now = Date.now()): Turn | null {
  if (!turns.length || !email.trim().toLowerCase().endsWith(STUDENTS)) return null;
  const batch = batchOf(email), t = turns.find((x) => x.batch !== null && x.batch === batch) ?? turns.find((x) => x.batch === null);
  return t && Date.parse(t.opens) <= now && (!t.closes || Date.parse(t.closes) > now) ? null : t ?? null;
}
/** The four batches on campus, newest first: a new one joins in the middle of the year. */
export function batchesNow(now = new Date()): number[] { const y = now.getUTCFullYear() % 100 - (now.getUTCMonth() < 5 ? 1 : 0); return [y, y - 1, y - 2, y - 3]; }
