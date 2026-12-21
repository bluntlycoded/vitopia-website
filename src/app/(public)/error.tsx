"use client";
import { useEffect } from "react";
export default function PublicError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <div className="page page-error"><section className="sheet" role="alert"><h1>This page did not load</h1><p>The festival database did not answer. Try again in a moment.</p><button type="button" className="btn" onClick={reset}>Try again</button></section></div>;
}
