// The uploaded pictures as one encrypted file, and from there into the AWS bucket. Used by pictures-save.mjs and aws-pictures.mjs, tried out in tests/unit/pictures-move.test.ts.
import { createHash } from "node:crypto";
const NAME = /^[a-z0-9-]+\.webp$/, sum = (b) => createHash("sha256").update(b).digest("hex");
const isWebp = (b) => b.length > 12 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP" && b.readUInt32LE(4) + 8 === b.length;
/** list: [{ name, bytes }], read(name) gives the file. Every picture has to be there and whole, or there is no file at all. */
export async function collect(list, read) {
  const pictures = [];
  for (const { name, bytes } of list) {
    if (!NAME.test(name)) throw new Error("A file has an unexpected name");
    const data = await read(name); if (!data || data.length !== bytes || !isWebp(data)) throw new Error(`${name} did not arrive whole`);
    pictures.push({ name, sum: sum(data), data: data.toString("base64") });
  }
  return { kind: "vitopia-pictures", made: new Date().toISOString(), pictures };
}
/** store: { closed(), read(name), write(name, data) }. Reads every picture back and compares it. A picture that is there already with other content stops it. */
export async function deliver(file, store) {
  if (file?.kind !== "vitopia-pictures") throw new Error("This is not a file of pictures");
  const all = file.pictures.map((p) => ({ ...p, data: Buffer.from(p.data, "base64") }));
  for (const p of all) if (!NAME.test(p.name) || !isWebp(p.data) || sum(p.data) !== p.sum) throw new Error("A picture in the file is damaged");
  if (!(await store.closed())) throw new Error("The bucket is not closed to the public. Turn on all four settings of Block Public Access first");
  const todo = []; for (const p of all) { const has = await store.read(p.name); if (!has) todo.push(p); else if (sum(has) !== p.sum) throw new Error(`${p.name} is there already, with another picture in it`); }
  for (const p of todo) { await store.write(p.name, p.data); const back = await store.read(p.name); if (!back || sum(back) !== p.sum) throw new Error(`${p.name} did not arrive whole. Run this again`); }
  return { all: all.length, added: todo.length };
}
