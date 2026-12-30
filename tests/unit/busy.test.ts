import { describe, expect, it } from "vitest";
import { BUSY, noAnswer, patiently, struggling } from "@/lib/database/busy";
const fail = (code: string) => Object.assign(new Error(code), { code }), now = async () => {};
describe("a database without room", () => {
  it("is asked again while the work has not started", async () => {
    let n = 0; expect(await patiently(async (go) => { if (++n < 3) throw fail("53300"); go(); return "ok"; }, now)).toBe("ok"); expect(n).toBe(3); expect(struggling()).toBe(false);
  });
  it("never repeats work that had started", async () => {
    let n = 0; await expect(patiently(async (go) => { n++; go(); throw fail("CONNECTION_CLOSED"); }, now)).rejects.toMatchObject({ digest: BUSY }); expect(n).toBe(1); expect(struggling()).toBe(true);
  });
  it("gives up after three tries and says so to the page", async () => {
    let n = 0; await expect(patiently(async () => { n++; throw fail("CONNECT_TIMEOUT"); }, now)).rejects.toMatchObject({ digest: BUSY }); expect(n).toBe(3);
  });
  it("leaves every other error as it is", async () => {
    let n = 0; const e = fail("23505"); await expect(patiently(async () => { n++; throw e; }, now)).rejects.toBe(e); expect(n).toBe(1); expect("digest" in e).toBe(false); expect(noAnswer(null)).toBe(false);
  });
});
