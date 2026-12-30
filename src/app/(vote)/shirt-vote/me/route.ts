import { voteUrl } from "@/lib/vote/address";
import { forEachKind } from "@/lib/vote/kinds";
import { inOrder, missing, myVotes, racks, voter, waitsFor } from "@/lib/vote/server";
export const dynamic = "force-dynamic";
/** Who is signed in, and for each vote what they saved and its designs. Without a sign-in, or before voting starts, there are no designs in the answer. turn: when their batch votes, if that is not now; they get no designs then either. */
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" }, privacy = `${voteUrl()}/privacy`;
  try {
    const who = missing().length ? null : await voter();
    if (!who) return Response.json({ email: null, votes: null, privacy }, { headers });
    const [mine, all, turn] = await Promise.all([myVotes(who), racks(), waitsFor(who)]);
    return Response.json({ email: who.email, turn, votes: forEachKind((k) => { const { shown, shirts, results } = all[k]; return { vote: mine[k], results, shirts: (shown && (!turn || results)) || mine[k] ? inOrder(who, k, shirts) : [] }; }), privacy }, { headers });
  } catch (e) { console.error("Shirt vote:", e); return Response.json({ error: "unavailable" }, { status: 503, headers }); }
}
