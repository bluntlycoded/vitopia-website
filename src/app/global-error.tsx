"use client";
export default function GlobalError({ reset }: { reset: () => void }) {
  return <html lang="en-IN"><body style={{ background: "#16052D", color: "#FFF5E1", fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
    <main style={{ padding: 24, maxWidth: 480 }}><h1>VITopia did not load</h1><p>The festival database did not answer. Try again in a moment.</p><button type="button" onClick={reset} style={{ padding: "12px 20px", font: "inherit" }}>Try again</button></main></body></html>;
}
