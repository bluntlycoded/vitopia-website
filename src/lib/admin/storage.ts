import "server-only";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type OutputInfo } from "sharp";
import { backend, env } from "@/lib/env";

const MAX = 8 * 1024 * 1024;
type Saved = { path: string; url: string; width: number; height: number; bytes: number };
const folder = () => path.join(/* turbopackIgnore: true */ process.cwd(), env.localDir(), "uploads");

/** Decodes and re-encodes every upload, so what we store is always a real image with its metadata (and location) stripped. */
export async function storeImage(file: File, name: string): Promise<Saved | { error: string }> {
  if (file.size > MAX) return { error: "Pictures can be up to 8 MB." };
  let out: { data: Buffer; info: OutputInfo };
  try {
    const img = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 });
    const { format } = await img.metadata();
    if (!format || !["jpeg", "png", "webp", "heif", "avif"].includes(format)) return { error: "Use a JPEG, PNG, WebP or AVIF picture." };
    out = await img.rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
  } catch { return { error: "That file is not a picture we can read." }; }
  const key = `${name}.webp`, size = { width: out.info.width, height: out.info.height, bytes: out.data.length };
  if (backend() === "local") {
    await mkdir(folder(), { recursive: true });
    await writeFile(path.join(folder(), key), out.data);
    return { path: key, url: `/media/${key}`, ...size };
  }
  const { supabaseServer } = await import("@/lib/auth/supabase");
  const bucket = (await supabaseServer()).storage.from("media");
  const { error } = await bucket.upload(key, out.data, { contentType: "image/webp", cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return { path: key, url: bucket.getPublicUrl(key).data.publicUrl, ...size };
}
export async function removeImage(key: string): Promise<void> {
  if (!/^[a-z0-9-]+\.webp$/.test(key)) return;
  if (backend() === "local") { await unlink(path.join(folder(), key)).catch(() => {}); return; }
  const { supabaseServer } = await import("@/lib/auth/supabase");
  await (await supabaseServer()).storage.from("media").remove([key]);
}
