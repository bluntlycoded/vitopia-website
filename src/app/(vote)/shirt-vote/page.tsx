import type { Metadata } from "next";
import { KeepPictures } from "@/components/shared/KeepPictures";
import { Vote } from "@/components/vote/Vote";
import { voteUrl } from "@/lib/vote/address";
import { boardSoon, missing, voter } from "@/lib/vote/server";
import "./vote.css";
export const metadata: Metadata = { title: { absolute: "Vote for the VITopia T-shirt and hoodie" }, description: "VIT-AP picks the VITopia T-shirt and hoodie.", robots: { index: false, follow: false } };
/** Someone who has not signed in gets the finished first screen at once, without waiting for the scripts. Anyone else's designs arrive separately. Made on each visit, because its scripts carry a code that works once (src/lib/csp.ts). */
export const dynamic = "force-dynamic";
export default async function Page() {
  const home = voteUrl(), [board, who] = await Promise.all([boardSoon(), missing().length ? null : voter()]);
  return <><KeepPictures /><Vote start={home && board && !who ? { board, base: new URL(home).pathname.replace(/\/$/, ""), privacy: `${home}/privacy` } : null} /></>;
}
