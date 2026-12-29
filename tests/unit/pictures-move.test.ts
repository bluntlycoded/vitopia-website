// The uploaded pictures on their way from Supabase to AWS. The bucket here is a pretend one.
import { expect, it } from "vitest";
import { seal, unseal } from "../../scripts/lib-backup.mjs";
import { collect, deliver } from "../../scripts/lib-pictures.mjs";
const webp = (text: string) => { const body = Buffer.concat([Buffer.from("WEBP"), Buffer.from(text)]), head = Buffer.alloc(8); head.write("RIFF"); head.writeUInt32LE(body.length, 4); return Buffer.concat([head, body]); };
const old = new Map([["a-1.webp", webp("one")], ["b-2.webp", webp("two!")]]), list = [...old].map(([name, b]) => ({ name, bytes: b.length })), read = async (n: string) => old.get(n) ?? null;
const bucket = (closed = true, spoil = false) => { const has = new Map<string, Buffer>(); return { has, closed: async () => closed, read: async (n: string) => has.get(n) ?? null, write: async (n: string, d: Buffer) => { has.set(n, spoil ? d.subarray(1) : d); } }; };
const PASS = "a long enough passphrase";
it("arrive byte for byte, and a second time adds nothing", async () => {
  const file = unseal(seal(await collect(list, read), PASS), PASS), to = bucket();
  expect(await deliver(file, to)).toEqual({ all: 2, added: 2 }); for (const [n, b] of old) expect(to.has.get(n)!.equals(b)).toBe(true);
  expect(await deliver(file, to)).toEqual({ all: 2, added: 0 });
});
it("are not saved when one is missing or cut short", async () => {
  await expect(collect([...list, { name: "c.webp", bytes: 9 }], read)).rejects.toThrow(/whole/); await expect(collect(list, async (n) => old.get(n)!.subarray(0, 14))).rejects.toThrow(/whole/); await expect(collect([{ name: "../x.webp", bytes: 1 }], read)).rejects.toThrow(/name/);
});
it("never go into an open bucket, over another picture, or half", async () => {
  const file = await collect(list, read), open = bucket(false); await expect(deliver(file, open)).rejects.toThrow(/closed/); expect(open.has.size).toBe(0);
  const other = bucket(); other.has.set("a-1.webp", webp("else")); await expect(deliver(file, other)).rejects.toThrow(/another picture/); expect(other.has.size).toBe(1);
  await expect(deliver(file, bucket(true, true))).rejects.toThrow(/whole/); await expect(deliver({ kind: "x" }, bucket())).rejects.toThrow(/not a file of pictures/);
});
