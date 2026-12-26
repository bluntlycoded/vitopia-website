import "server-only";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type OutputInfo } from "sharp";
import { backend, env } from "@/lib/env";

const MAX = 8 * 1024 * 1024;
type Bucket = "media" | "vault";
type Saved = { path: string; url: string; bucket: Bucket; width: number; height: number; bytes: number };
const folder = () => path.join(/* turbopackIgnore: true */ process.cwd(), env.localDir(), "uploads");

/** Only the server's own key opens the picture folders. Every caller has already checked who is asking. */
async function store(bucket: Bucket) { return (await import("@/lib/auth/supabase")).supabaseAdmin().storage.from(bucket); }
/** The stored file, or null when there is none. Whoever calls this has checked who may see it. */
export async function readUpload(bucket: Bucket, key: string): Promise<Buffer | null> {
  if (backend() === "local") return readFile(path.join(folder(), key)).catch(() => null);
  const { data, error } = await (await store(bucket)).download(key);
  if (error) { if (/not.?found|404/i.test(`${error.name} ${error.message}`) || (error as { status?: number }).status === 400) return null; throw new Error(error.message); }
  return Buffer.from(await data.arrayBuffer());
}
/** Decodes and re-encodes every upload, so what we store is always a real image with its metadata (and location) stripped. */
export async function storeImage(file: File, name: string): Promise<Saved | { error: string }> {
  if (file.size > MAX) return { error: "Pictures can be up to 8 MB." };
  let out: { data: Buffer; info: OutputInfo };
  try {
    const img = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 });
    const { format, pages = 1 } = await img.metadata();
    if (pages > 1) return { error: "Use a picture that does not move." };
    if (!format || !["jpeg", "png", "webp", "heif", "avif"].includes(format)) return { error: "Use a JPEG, PNG, WebP or AVIF picture." };
    out = await img.rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
  } catch { return { error: "That file is not a picture we can read." }; }
  const key = `${name}.webp`, size = { width: out.info.width, height: out.info.height, bytes: out.data.length };
  if (backend() === "local") {
    await mkdir(folder(), { recursive: true });
    await writeFile(path.join(folder(), key), out.data);
  } else {
    // the private folder: /media/<name> hands a picture out only once something published uses it
    const { error } = await (await store("vault")).upload(key, out.data, { contentType: "image/webp" });
    if (error) throw new Error(error.message);
  }
  return { path: key, url: `/media/${key}`, bucket: "vault", ...size };
}
/** Moves a picture from the old public folder to the private one. The old copy goes only once the new one has been read back and is the same. */
export async function hideImage(key: string, keepNew: () => Promise<void>): Promise<boolean> {
  if (!/^[a-z0-9-]+\.webp$/.test(key)) return false;
  if (backend() === "local") { await keepNew(); return true; } // one folder here
  const old = await readUpload("media", key); if (!old) return false;
  const vault = await store("vault"), { error } = await vault.upload(key, old, { contentType: "image/webp", upsert: true });
  if (error) throw new Error(error.message);
  const copy = await readUpload("vault", key); if (!copy?.equals(old)) throw new Error("The private copy does not match");
  await keepNew();
  await removeImage("media", key); return true;
}
export async function removeImage(bucket: Bucket, key: string): Promise<void> {
  if (!/^[a-z0-9-]+\.webp$/.test(key)) return;
  if (backend() === "local") { await unlink(path.join(folder(), key)).catch(() => {}); return; }
  await (await store(bucket)).remove([key]);
}
