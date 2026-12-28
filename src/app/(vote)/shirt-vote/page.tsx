import type { Metadata } from "next";
import { Vote } from "@/components/vote/Vote";
import { Haptics } from "@/themes/maya/Haptics";
import "./vote.css";
export const metadata: Metadata = { title: { absolute: "Vote for the VITopia T-shirt and hoodie" }, description: "VIT-AP picks the VITopia T-shirt and hoodie. Choose your top three of each.", robots: { index: false, follow: false } };
/** The same page for everyone; what changes (the designs, who you are) arrives separately. Made on each visit, because its scripts carry a code that works once (src/lib/csp.ts). */
export const dynamic = "force-dynamic";
export default function Page() { return <><Haptics /><Vote /></>; }
