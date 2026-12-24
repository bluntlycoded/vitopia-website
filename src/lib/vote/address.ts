import { ownAddress } from "@/lib/address";
/** The T-shirt vote has its own address too: VOTE_URL. */
const vote = ownAddress("VOTE_URL", "/merchvoting");
export const voteUrl = vote.url, insideVote = vote.inside;
export const votePath = (path: string) => `/shirt-vote${path === "/" ? "" : path}`;
export const isVoteOnly = (path: string) => /^\/shirt-vote(\/|$)/.test(path);
/** Stricter than the main site: no other site may frame it, and the only outside script is Cloudflare's bot check. */
export const voteHeaders = (dev: boolean, pictures: string | null): Record<string, string> => ({
  "Content-Security-Policy": ["default-src 'none'", `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${dev ? " 'unsafe-eval'" : ""}`, "style-src 'self' 'unsafe-inline'", `img-src 'self' data: blob:${pictures ? ` https://${pictures}` : ""}`, "font-src 'self'", `connect-src 'self' blob:${dev ? " ws:" : ""}`, "worker-src 'self' blob:", "frame-src https://challenges.cloudflare.com", "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'", "object-src 'none'"].join("; "),
  "X-Frame-Options": "DENY", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "strict-origin", "Cross-Origin-Opener-Policy": "same-origin",
});
