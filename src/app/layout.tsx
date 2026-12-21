import type { Metadata } from "next";
import type { ReactNode } from "react";
import { fontVariables } from "@/lib/theme/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "VITopia", template: "%s | VITopia" },
  icons: { icon: "/brand/icon.png" },
};
export default function RootLayout({ children }: { children: ReactNode }) {
  // The opening titles add a class to <html> before hydration, hence suppressHydrationWarning.
  return <html lang="en-IN" className={fontVariables} suppressHydrationWarning><body>{children}</body></html>;
}
