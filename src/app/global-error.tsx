"use client";
import { Busy } from "@/components/shared/Busy";
import { BUSY } from "@/lib/database/busy";
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  if (error.digest === BUSY) return <html lang="en-IN"><head><title>VITopia is very busy</title><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body style={{ margin: 0 }}><Busy /></body></html>;
  return <html lang="en-IN"><body style={{ background: "#16052D", color: "#FFF5E1", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
    <main style={{ padding: 24, maxWidth: 480 }}><h1>VITopia did not load</h1><p>Something went wrong on our side. Try again in a moment.</p><button type="button" onClick={reset} style={{ padding: "12px 20px", font: "inherit" }}>Try again</button></main></body></html>;
}
