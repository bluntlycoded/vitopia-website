import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Instrument_Sans } from "next/font/google";
import { Haptics } from "@/themes/maya/Haptics";
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-admin", display: "swap" });
export const metadata: Metadata = { title: { absolute: "VITopia sports portal", template: "%s | VITopia sports portal" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
/** The sports portal: plain and light, with none of the public website around it. */
export default function PortalRoot({ children }: { children: ReactNode }) { return <div className={sans.variable}><Haptics />{children}</div>; }
