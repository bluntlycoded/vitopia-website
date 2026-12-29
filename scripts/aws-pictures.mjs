// Puts the uploaded pictures from an encrypted file into the private S3 bucket. Load the database first (aws-load.mjs): a picture the library does not know counts as a stray.
//   MEDIA_BUCKET=... node scripts/aws-pictures.mjs FILE        with the AWS sign-in of this computer; asks for the file's passphrase. Doing it again does no harm.
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { GetObjectCommand, GetPublicAccessBlockCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { unseal } from "./lib-backup.mjs";
import { deliver } from "./lib-pictures.mjs";
const file = process.argv[2], Bucket = process.env.MEDIA_BUCKET?.trim();
if (!file || !Bucket) throw new Error("Usage: aws-pictures.mjs FILE with MEDIA_BUCKET set");
let pass = process.env.LOAD_PASSPHRASE; if (!pass) { const ask = createInterface({ input: process.stdin, output: process.stdout }); pass = (await ask.question("Passphrase of the file: ")).trim(); ask.close(); }
let data; try { data = unseal(readFileSync(file), pass); } catch (e) { console.error("The file could not be opened. Is the passphrase right?", e.message); process.exit(1); }
const s3 = new S3Client({ region: process.env.AWS_REGION?.trim() || "ap-south-1" }), at = (name) => ({ Bucket, Key: `pictures/${name}` }); // the folder the website reads (src/lib/admin/s3.ts)
try {
  const done = await deliver(data, {
    closed: async () => { try { const c = (await s3.send(new GetPublicAccessBlockCommand({ Bucket }))).PublicAccessBlockConfiguration; return !!(c?.BlockPublicAcls && c.IgnorePublicAcls && c.BlockPublicPolicy && c.RestrictPublicBuckets); } catch (e) { if (e.name === "NoSuchPublicAccessBlockConfiguration") return false; throw e; } },
    read: async (name) => { try { return Buffer.from(await (await s3.send(new GetObjectCommand(at(name)))).Body.transformToByteArray()); } catch (e) { if (e.name === "NoSuchKey") return null; throw e; } },
    write: async (name, body) => { await s3.send(new PutObjectCommand({ ...at(name), Body: body, ContentType: "image/webp" })); },
  });
  console.log(`Done: ${done.all} pictures are in the bucket and whole, ${done.added} of them new.`);
} catch (e) { console.error("Stopped:", e.name, e.message); process.exitCode = 1; }
