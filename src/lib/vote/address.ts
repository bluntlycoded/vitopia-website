import { ownAddress } from "@/lib/address";
/** The T-shirt vote has its own address too: VOTE_URL. */
const vote = ownAddress("VOTE_URL", "/merchvoting");
export const voteUrl = vote.url, insideVote = vote.inside;
export const votePath = (path: string) => `/shirt-vote${path === "/" ? "" : path}`;
export const isVoteOnly = (path: string) => /^\/shirt-vote(\/|$)/.test(path);
/** Beside its own content policy (lib/csp). */
export const voteHeaders = { "X-Frame-Options": "DENY", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "strict-origin" };
