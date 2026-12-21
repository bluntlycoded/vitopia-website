import { readFile } from "node:fs/promises";
import path from "node:path";
import { backend, env } from "@/lib/env";

/** Serves uploads for the local backend. In production files come from Supabase Storage. */
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const name = (await params).path.join("/");
  if (backend() !== "local" || !/^[a-z0-9-]+\.webp$/.test(name)) return new Response("Not found", { status: 404 });
  try {
    const file = await readFile(path.join(/* turbopackIgnore: true */ process.cwd(), env.localDir(), "uploads", name));
    return new Response(new Uint8Array(file), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch { return new Response("Not found", { status: 404 }); }
}
