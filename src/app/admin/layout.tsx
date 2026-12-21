import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./admin.css";
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-admin", display: "swap" });
export const metadata: Metadata = { title: { default: "VITopia admin", template: "%s | VITopia admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default function AdminRoot({ children }: { children: ReactNode }) { return <div className={`adm ${sans.variable}`}>{children}</div>; }
