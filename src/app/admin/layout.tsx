import type { Metadata, Viewport } from "next";
import { Instrument_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "./admin.css";
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-admin", display: "swap" });
export const metadata: Metadata = { title: { default: "VITopia admin", template: "%s | VITopia admin" }, robots: { index: false, follow: false },
  // on a phone: "Add to Home screen" makes an app of it (app.webmanifest/route.ts; iPhones read the last two)
  manifest: "/vitapadmins/app.webmanifest", appleWebApp: { capable: true, title: "VITopia admin", statusBarStyle: "default" }, icons: { icon: "/brand/favicon.png", apple: "/brand/admin-app-180.png" } };
export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };
export const dynamic = "force-dynamic";
export default function AdminRoot({ children }: { children: ReactNode }) { return <div className={`adm ${sans.variable}`}>{children}</div>; }
