import type { Metadata } from "next";
import { Vote } from "@/components/vote/Vote";
import "./vote.css";
export const metadata: Metadata = { title: { absolute: "Vote for the VITopia T-shirt" }, description: "VIT-AP picks the VITopia T-shirt. Choose your top three.", robots: { index: false, follow: false } };
/** The same page for everyone, made once at build time. What changes (shirts, who you are) arrives separately. */
export const dynamic = "force-static";
export default function Page() { return <Vote />; }
