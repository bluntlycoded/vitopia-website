import { isCampusEmail } from "@/lib/auth/campus-email";
import { env } from "@/lib/env";
import { enter, type Door } from "@/lib/auth/google";
import { ownPage } from "@/lib/vote/server";
export const dynamic = "force-dynamic";
/** Used by the automatic tests only, on a developer's computer; no page links to it. It exists only with TEST_SIGN_IN=1, and never on a hosted server or with the live database (src/lib/env.ts). */
export async function POST(req: Request) {
  if (!env.testSignIn()) return new Response("Not found", { status: 404 });
  if (!ownPage(req)) return new Response(null, { status: 403 });
  const { email = "", door = "vote" } = (await req.json()) as { email?: string; door?: Door }, to = email.trim().toLowerCase();
  const no = door === "vote" && !isCampusEmail(to) ? "domain" : await enter(door, { id: `test:${to}`, email: to }); // everything after Google's own part
  return no ? Response.json({ no }, { status: 403 }) : new Response(null, { status: 204 });
}
