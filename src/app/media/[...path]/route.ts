import sharp from "sharp";
import { readUpload } from "@/lib/admin/storage";
import { canView } from "@/lib/auth/permissions";
import { getUser } from "@/lib/auth/session";
import { asPublic, asUser, asVoteDesk } from "@/lib/database/client";
import { env } from "@/lib/env";
import { passLeft } from "@/lib/media/pass";
import { WIDTHS } from "@/lib/media/sizes";
import { SQL } from "@/lib/database/query";
export const dynamic = "force-dynamic";

type Bucket = "media" | "vault";
/**
 * Every uploaded picture. Three kinds of people may see one, checked in this order:
 *  1. someone in the vote, with a signed link that runs out (lib/media/pass);
 *  2. anyone, when something published uses it (the database decides: policy "pictures on show are public");
 *  3. staff who are signed in.
 * To everyone else a private picture and one that does not exist look the same.
 */
async function find(name: string, pass: string | null): Promise<{ bucket: Bucket; cache: string } | null> {
  const secret = env.authSecret(), left = secret && pass ? passLeft(secret, name, pass) : 0;
  if (left) {
    const [m] = await asVoteDesk((sql) => sql<{ b: Bucket | null }>(SQL`select app.shirt_picture($1) as b`, [name]));
    if (m?.b) return { bucket: m.b, cache: `public, max-age=${Math.min(left, 3600)}, s-maxage=${Math.min(left, 3600)}` };
  }
  const mine = SQL`select bucket from public.media where path = $1`, [shown] = await asPublic((sql) => sql<{ bucket: Bucket }>(mine, [name]));
  if (shown) return { bucket: shown.bucket, cache: "public, max-age=3600, s-maxage=600" }; // short on the network, so that unpublishing takes hold
  const user = await getUser();
  const look = user?.role === "viewer"; // they have the live tracker alone, which shows the designs in the vote
  if (!look && !canView(user?.role, "overview")) return null;
  const [row] = await asUser(user!.id, (sql) => sql<{ bucket: Bucket }>(look ? SQL`select bucket from public.media where path = $1 and id in (select front_id from public.shirt_designs)` : mine, [name]));
  return row ? { bucket: row.bucket, cache: "private, max-age=600" } : null;
}
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const none = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  const name = (await params).path.join("/"), q = new URL(req.url).searchParams, w = q.get("w");
  if (!/^[a-z0-9-]+\.webp$/.test(name) || (w !== null && !WIDTHS.some((x) => String(x) === w))) return none();
  try {
    const at = await find(name, q.get("k"));
    const file = at && await readUpload(at.bucket, name);
    if (!file) return none();
    const body = w ? await sharp(file, { limitInputPixels: 60_000_000 }).resize({ width: Number(w), withoutEnlargement: true }).webp({ quality: Number(w) > 700 ? 85 : 75 }).toBuffer() : file;
    return new Response(new Uint8Array(body), { headers: { "Content-Type": "image/webp", "Content-Disposition": "inline", "Cache-Control": at.cache, ...(at.cache.startsWith("private") && { Vary: "Cookie" }), ...(q.has("k") && { "X-Robots-Tag": "noindex" }) } });
  } catch (e) { console.error("Picture:", e instanceof Error ? e.message : "failed"); return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
