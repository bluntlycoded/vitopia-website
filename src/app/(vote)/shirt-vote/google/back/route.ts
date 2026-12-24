import { googleAnswer } from "@/lib/auth/google";
import { voteUrl } from "@/lib/vote/address";
export const dynamic = "force-dynamic";
/** Google's answer for every sign-in on the site comes here while the vote is on the main website's address (src/lib/auth/google.ts). */
export const POST = (req: Request) => googleAnswer(req, `${voteUrl()}?no=google`);
export const GET = () => new Response(null, { status: 303, headers: { Location: `${voteUrl()}?no=google` } });
