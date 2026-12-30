import { z } from "zod";
import { CAMPUS, clientIp, guard, limit, limitBulk } from "@/lib/auth/rate-limit";
import { securityEvent } from "@/lib/security-log";
import { KINDS } from "@/lib/vote/kinds";
import { castFights, castVote, human, missing, ownPage, voter, waitsFor } from "@/lib/vote/server";
export const dynamic = "force-dynamic";
const pass = z.string().max(2048), vote = z.enum(KINDS), ids = (least: number, most: number) => z.array(z.uuid()).min(least).max(most).refine((p) => new Set(p).size === p.length);
/** A top three, or the fights of a 1 vs 1 round. The database takes only the kind that the round is. */
const Ballot = z.union([z.strictObject({ vote, picks: ids(3, 3), pass }), z.strictObject({ vote, outs: ids(1, 11), pass })]);
const say = (result: string, status = 200) => Response.json({ result }, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(req: Request) {
  if (!ownPage(req) || !req.headers.get("content-type")?.startsWith("application/json")) return say("refused", 403);
  if (missing().length) return say("closed", 503);
  if (Number(req.headers.get("content-length")) > 4000) return say("picks", 400); // a vote is short, so nothing longer is even read
  const who = await voter();
  if (!who) return say("signin", 401);
  const ip = clientIp(req.headers), slow = async () => { if (await limit(`vote-note:${ip}`, 1, 600)) securityEvent("vote_blocked", { who: who.email, ip }); return say("slow", 429); }; // one line is enough
  if (!(await limitBulk(`cast-ip:${ip}`, CAMPUS, 600))) return slow();
  const may = await guard([`shirt:${who.id}`, 10, 60]); if (may === "down") return say("unsaved", 503);
  if (may === "over") return slow(); // by person, because a whole campus can share one internet address
  const text = await req.text();
  let ballot: z.infer<typeof Ballot>;
  try { if (text.length > 4000) throw 0; ballot = Ballot.parse(JSON.parse(text)); } catch { return say("picks", 400); }
  try { if (await waitsFor(who)) return say("batch", 403); } catch (e) { console.error("Vote not saved:", e); return say("unsaved", 503); }
  if (!(await human(ballot.pass))) return say("human", 403);
  try { const r = "outs" in ballot ? await castFights(who, ballot.vote, ballot.outs) : await castVote(who, ballot.vote, ballot.picks); return say(r, { counted: 200, already: 409, closed: 409, picks: 400, account: 403 }[r]); }
  catch (e) { console.error("Vote not saved:", e); return say("unsaved", 503); }
}
