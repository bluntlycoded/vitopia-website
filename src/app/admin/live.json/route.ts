import { liveFor } from "@/lib/admin/live";
import { getUser } from "@/lib/auth/session";
import { struggling } from "@/lib/database/busy";
import type { Role } from "@/lib/auth/permissions";
export const dynamic = "force-dynamic";
const NEVER = { "Cache-Control": "private, no-store" }, say = (status: number) => Response.json({ error: status === 401 ? "sign in" : status === 403 ? "no role" : "busy" }, { status, headers: NEVER });
/** The live tracker's numbers for whoever is signed in, chosen by their role. The page asks every 15 seconds while someone looks at it. */
export async function GET() {
  if (struggling()) return say(503); // visitors and voters come first while the database is full; the page keeps its last numbers
  try {
    const user = await getUser();
    if (!user || user.todo) return say(401);
    if (!user.role) return say(403);
    return Response.json(await liveFor(user as { id: string; role: Role }), { headers: NEVER });
  } catch (e) { console.error("Live tracker:", e instanceof Error ? e.message : "failed"); return say(503); }
}
