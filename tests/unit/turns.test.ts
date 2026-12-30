import { describe, expect, it } from "vitest";
import { batchesNow, batchOf, outOfTurn, turnsSchema, type Turn } from "@/lib/vote/turns";
const at = (h: number) => Date.UTC(2027, 0, 10, h), iso = (h: number) => new Date(at(h)).toISOString();
const turns: Turn[] = [{ batch: 26, opens: iso(4), closes: iso(6) }, { batch: 25, opens: iso(6), closes: iso(8) }, { batch: 24, opens: iso(8), closes: null }, { batch: null, opens: iso(10), closes: null }];
const student = (reg: string) => `asha.${reg}@vitapstudent.ac.in`;
describe("a time for each batch", () => {
  it("reads the batch from a student's address", () => {
    for (const [mail, batch] of [[student("26bce7001"), 26], [student("26MIS7001"), 26], [student("24"), null], ["25bcd7123@vitapstudent.ac.in", 25], ["asha.k.21bce20001@vitapstudent.ac.in", 21], ["asha.rao@vitapstudent.ac.in", null], ["asha2026bce1@vitapstudent.ac.in", null]] as const) expect(batchOf(mail), mail).toBe(batch);
  });
  it("lets each batch in at its own time only, to the minute", () => {
    const may = (reg: string, now: number) => outOfTurn(student(reg), turns, now) === null;
    expect([may("26bce7001", at(4) - 1), may("26bce7001", at(4)), may("26bce7001", at(6) - 1), may("26bce7001", at(6))]).toEqual([false, true, true, false]);
    expect([may("25mis7001", at(5)), may("25mis7001", at(6)), may("25mis7001", at(8))]).toEqual([false, true, false]);
    expect([may("24bce7001", at(7)), may("24bce7001", at(8)), may("24bce7001", at(20))]).toEqual([false, true, true]); // no end
    for (const other of ["23bce7001", "22mis7001", "rao"]) expect([may(other, at(9)), may(other, at(10))], other).toEqual([false, true]);
    expect(outOfTurn(student("25bce7001"), turns, at(5))).toEqual(turns[1]);
  });
  it("lets staff vote at any time, and everyone when no times are set", () => {
    for (const h of [0, 5, 23]) expect(outOfTurn("dean.26bce7001@vitap.ac.in", turns, at(h))).toBeNull();
    expect(outOfTurn(student("23bce7001"), [], at(1))).toBeNull();
  });
  it("refuses times that leave students out or cannot be", () => {
    const ok = (t: Turn[], on = true) => turnsSchema.safeParse({ on, turns: t }).success;
    expect(ok(turns)).toBe(true); expect(ok([], false)).toBe(true); expect(ok([])).toBe(false); expect(ok(turns.slice(0, 3))).toBe(false); expect(ok([...turns, turns[0]!])).toBe(false); expect(ok([{ ...turns[3]!, closes: iso(9) }])).toBe(false);
  });
  it("knows the four batches on campus", () => { expect(batchesNow(new Date("2026-12-30"))).toEqual([26, 25, 24, 23]); expect(batchesNow(new Date("2027-02-10"))).toEqual([26, 25, 24, 23]); expect(batchesNow(new Date("2027-07-10"))).toEqual([27, 26, 25, 24]); });
});
