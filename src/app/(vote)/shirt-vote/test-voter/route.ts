import { isCampusEmail } from "@/lib/auth/campus-email";
import { backend } from "@/lib/env";
import { enter, type Door } from "@/lib/auth/google";
import { ownPage } from "@/lib/vote/server";
export const dynamic = "force-dynamic";
/** Used by the automatic tests only, on a developer's computer; no page links to it. With the live database this address does not exist. */
export async function POST(req: Request) {
  if (backend() !== "local") return new Response("Not found", { status: 404 });
  if (!ownPage(req)) return new Response(null, { status: 403 });
  const { email = "", door = "vote" } = (await req.json()) as { email?: string; door?: Door }, to = email.trim().toLowerCase();
  const no = door === "vote" && !isCampusEmail(to) ? "domain" : await enter(door, { id: `test:${to}`, email: to }); // everything after Google's own part
  return no ? Response.json({ no }, { status: 403 }) : new Response(null, { status: 204 });
}
