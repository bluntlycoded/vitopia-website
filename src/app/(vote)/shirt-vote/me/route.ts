import { env } from "@/lib/env";
import { missing, myVote, rack, voter } from "@/lib/vote/server";
export const dynamic = "force-dynamic";
/** Who is signed in, their saved vote, and the shirts. Without a sign-in there are no shirts in the answer. */
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" }, privacy = `${env.siteUrl()}/privacy`;
  try {
    const who = missing().length ? null : await voter();
    if (!who) return Response.json({ email: null, vote: null, shirts: [], results: null, privacy }, { headers });
    const [vote, all] = await Promise.all([myVote(who), rack()]);
    return Response.json({ email: who.email, vote, ...all, privacy }, { headers });
  } catch (e) { console.error("Shirt vote:", e); return Response.json({ error: "unavailable" }, { status: 503, headers }); }
}
