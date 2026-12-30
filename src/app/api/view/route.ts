import { z } from "zod";
import { struggling } from "@/lib/database/busy";
import { asPublic } from "@/lib/database/client";
import { clientIp, limitBulk } from "@/lib/auth/rate-limit";
import { SQL } from "@/lib/database/query";
import { fromOwnPage } from "@/lib/origin";
import { pageAt } from "@/lib/public-pages";
import { securityEvent } from "@/lib/security-log";
import { THEME_SLUGS } from "@/lib/theme/definitions";
import { readViewPass, VIEWS_PER_PASS } from "@/lib/view-pass";

const body = z.strictObject({ path: z.string().max(120), theme: z.enum(THEME_SLUGS), pass: z.string().max(100) });
const done = () => new Response(null, { status: 204 });
/** From one internet address, on all servers together. High, because a whole campus can share one; going over only means that a view is not counted. */
const MINUTE = 900, HOUR = 20_000;
/**
 * Counts page views per day. No cookies, addresses or identifiers are stored. Counted are only real pages, asked for by our own pages, with a pass that
 * the page brought along (lib/view-pass) and in the theme that is on. Everything else is passed over in silence: the answer is the same, so it helps nobody to try.
 */
export async function POST(req: Request) {
  if (!fromOwnPage(req) || !req.headers.get("content-type")?.startsWith("application/json")) return new Response(null, { status: 403 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const page = pageAt(parsed.data.path), pass = readViewPass(parsed.data.pass);
  if (!page || !pass || struggling()) return done(); // a view that is not counted is better than a visitor who is turned away
  const ip = clientIp(req.headers);
  if (!(await limitBulk(`view-pass:${pass}`, VIEWS_PER_PASS, 12 * 3600, 5))) return done();
  if (!(await limitBulk(`view:${ip}`, MINUTE, 60)) || !(await limitBulk(`view-hour:${ip}`, HOUR, 3600))) { if (await limitBulk(`view-note:${ip}`, 1, 3600, 1)) securityEvent("rate_limited", { ip, detail: "page views" }); return done(); }
  const { path, entry } = page, { theme } = parsed.data;
  // the database knows which entries are published, and visitors' own rights decide what it finds
  const known = !entry ? SQL`true` : entry.of === "events" ? SQL`exists (select from public.events where slug = $3 and status = 'published')` : SQL`exists (select from public.festival_editions where slug = $3 and status = 'published')`;
  await asPublic((sql) => sql(SQL`select app.record_page_view($1,$2) where ${known} and exists (select from public.site_state s join public.themes t on t.id = s.active_theme_id where t.slug = $2)`, entry ? [path, theme, entry.slug] : [path, theme]));
  return done();
}
