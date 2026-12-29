import { z } from "zod";
import { asPublic } from "@/lib/database/client";
import { clientIp, limitBulk } from "@/lib/auth/rate-limit";
import { THEME_SLUGS } from "@/lib/theme/definitions";
import { SQL } from "@/lib/database/query";

const body = z.object({ path: z.string().regex(/^\/[a-z0-9/_-]*$/).max(120), theme: z.enum(THEME_SLUGS) });
/** Counts page views per day. No cookies, addresses or identifiers are stored. */
export async function POST(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403 });
  // A whole campus can share one address, so the limit is high, and going over it only means the view is not counted.
  if (!(await limitBulk(`view:${clientIp(req.headers)}`, 1500, 60))) return new Response(null, { status: 204 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  await asPublic((sql) => sql(SQL`select app.record_page_view($1,$2)`, [parsed.data.path, parsed.data.theme]));
  return new Response(null, { status: 204 });
}
