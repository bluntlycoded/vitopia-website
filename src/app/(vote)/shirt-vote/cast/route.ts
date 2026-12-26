import { z } from "zod";
import { clientIp, guard, limit, limitBulk } from "@/lib/auth/rate-limit";
import { securityEvent } from "@/lib/security-log";
import { KINDS } from "@/lib/vote/kinds";
import { castVote, human, missing, ownPage, voter } from "@/lib/vote/server";
export const dynamic = "force-dynamic";
const Ballot = z.strictObject({ vote: z.enum(KINDS), picks: z.tuple([z.uuid(), z.uuid(), z.uuid()]).refine((p) => new Set(p).size === 3), pass: z.string().max(2048) });
const say = (result: string, status = 200) => Response.json({ result }, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(req: Request) {
  if (!ownPage(req) || !req.headers.get("content-type")?.startsWith("application/json")) return say("refused", 403);
  if (missing().length) return say("closed", 503);
  const who = await voter();
  if (!who) return say("signin", 401);
  const ip = clientIp(req.headers), slow = async () => { if (await limit(`vote-note:${ip}`, 1, 600)) securityEvent("vote_blocked", { who: who.email, ip }); return say("slow", 429); }; // one line is enough
  if (!(await limitBulk(`cast-ip:${ip}`, 3000, 600))) return slow(); // high enough for a hostel behind one address
  const may = await guard([`shirt:${who.id}`, 10, 60]); if (may === "down") return say("unsaved", 503);
  if (may === "over") return slow(); // by person, because a whole campus can share one internet address
  const text = await req.text();
  let ballot: z.infer<typeof Ballot>;
  try { if (text.length > 4000) throw 0; ballot = Ballot.parse(JSON.parse(text)); } catch { return say("picks", 400); }
  if (!(await human(ballot.pass))) return say("human", 403);
  try { const r = await castVote(who, ballot.vote, ballot.picks); return say(r, { counted: 200, already: 409, closed: 409, picks: 400, account: 403 }[r]); }
  catch (e) { console.error("Vote not saved:", e); return say("unsaved", 503); }
}
