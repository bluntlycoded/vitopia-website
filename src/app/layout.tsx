import { env } from "@/lib/env";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { fontVariables } from "@/lib/theme/fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl()),
  title: { default: "VITopia", template: "%s | VITopia" },
  icons: { icon: [{ url: "/favicon.ico", sizes: "48x48" }, { url: "/brand/icon-2027-clear.png", type: "image/png", sizes: "384x384" }], apple: "/brand/icon-2027-clear.png" },
};
export default function RootLayout({ children }: { children: ReactNode }) {
  // The opening titles add a class to <html> before hydration, hence suppressHydrationWarning.
  return <html lang="en-IN" className={fontVariables} suppressHydrationWarning><body>{children}</body></html>;
}
