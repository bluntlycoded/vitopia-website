"use client";
export default function PanelError({ reset }: { reset: () => void }) { return <div className="head" role="alert"><div><h1>This page did not load</h1><p>The database did not answer. Nothing you saved is lost.</p><button type="button" className="b main" onClick={reset}>Try again</button></div></div>; }
