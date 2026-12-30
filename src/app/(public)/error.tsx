"use client";
import { useEffect } from "react";
import { Busy } from "@/components/shared/Busy";
import { BUSY } from "@/lib/database/busy";
export default function PublicError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  if (error.digest === BUSY) return <Busy />;
  return <div className="page page-error"><section className="sheet" role="alert"><h1>This page did not load</h1><p>Something went wrong on our side. Try again in a moment.</p><button type="button" className="btn" onClick={reset}>Try again</button></section></div>;
}
