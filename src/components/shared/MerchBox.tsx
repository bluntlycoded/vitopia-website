"use client";
import { useState } from "react";

/** The wrapped box: pressing it lifts the lid and says what there is to say so far. */
export function MerchBox({ edition }: { edition?: string }) {
  const [open, setOpen] = useState(false);
  return <div className="mbox-wrap">
    <button type="button" className="mbox" data-open={open || undefined} aria-expanded={open} aria-label={open ? "Close the merchandise box" : "Open the merchandise box"} onClick={() => setOpen(!open)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <span className="mbox-in" aria-hidden><img src="/art/merch_box.webp" alt="" width={784} height={720} loading="lazy" /><i className="mbox-glow" /><img className="mbox-lid" src="/art/merch_lid.webp" alt="" width={784} height={720} loading="lazy" />{Array.from({ length: 7 }, (_, i) => <i key={i} className={`mbox-star s${i}`} />)}</span>
    </button>
    <p className="lead mbox-say" role="status" key={String(open)}>{open ? "Merch coming soon" : edition ? `${edition} merchandise` : "Merchandise"}</p>
    {!open && <p className="mbox-hint" aria-hidden>Tap the box to open it</p>}
  </div>;
}
