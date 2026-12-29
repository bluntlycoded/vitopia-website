import "server-only";
import type { S3Client } from "@aws-sdk/client-s3";
import { env } from "@/lib/env";

/* Uploaded pictures on AWS: one private bucket, which only the server's own AWS role can open. /media/<name> decides who gets to see what. */
const FOLDER = "pictures/";
let client: S3Client | undefined;
async function s3() {
  const sdk = await import("@aws-sdk/client-s3");
  client ??= new sdk.S3Client({ region: env.awsRegion(), maxAttempts: 2 });
  return { sdk, send: client, at: (key: string) => ({ Bucket: env.mediaBucket(), Key: FOLDER + key }) };
}
/** Only the store's clear answer counts: any other error (no permission, too busy) says nothing about the file. */
const missing = (e: unknown) => { const x = e as { name?: string; $metadata?: { httpStatusCode?: number } }; return x.name === "NoSuchKey" || x.name === "NotFound" || (x.$metadata?.httpStatusCode === 404 && x.name !== "NoSuchBucket"); };
const soon = () => ({ abortSignal: AbortSignal.timeout(15_000) });

export async function s3Read(key: string): Promise<Buffer | null> {
  const { sdk, send, at } = await s3();
  try { const r = await send.send(new sdk.GetObjectCommand(at(key)), soon()); return Buffer.from(await r.Body!.transformToByteArray()); }
  catch (e) { if (missing(e)) return null; throw e; }
}
export async function s3Write(key: string, data: Buffer): Promise<void> {
  const { sdk, send, at } = await s3();
  await send.send(new sdk.PutObjectCommand({ ...at(key), Body: data, ContentType: "image/webp" }), soon());
}
/** Deletes a file and makes sure that it is gone. */
export async function s3Remove(key: string): Promise<void> {
  const { sdk, send, at } = await s3();
  await send.send(new sdk.DeleteObjectCommand(at(key)), soon());
  try { await send.send(new sdk.HeadObjectCommand(at(key)), soon()); } catch (e) { if (missing(e)) return; throw e; }
  throw new Error("The store still has the file");
}
export async function s3List(): Promise<{ name: string; at: number }[]> {
  const { sdk, send } = await s3(), all: { name: string; at: number }[] = []; let next: string | undefined;
  do {
    const r = await send.send(new sdk.ListObjectsV2Command({ Bucket: env.mediaBucket(), Prefix: FOLDER, ContinuationToken: next }), soon());
    all.push(...(r.Contents ?? []).map((f) => ({ name: f.Key!.slice(FOLDER.length), at: f.LastModified?.getTime() ?? 0 })).filter((f) => f.name)); next = r.NextContinuationToken;
  } while (next);
  return all;
}
