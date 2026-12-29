import type { Metadata } from "next";
import { notFound } from "next/navigation";
// named here as well as in not-found.tsx: without it the browser tab goes back to the home page's title once the page has loaded
export const metadata: Metadata = { title: "Page not found", alternates: { canonical: null } };
export default function Missing() { notFound(); }
