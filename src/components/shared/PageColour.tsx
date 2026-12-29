"use client";
import { useState } from "react";
/**
 * The colour behind the page. The page's own script code (nonce) is kept from the first moment: when the theme changes on an open page, the new colour
 * comes with a new code, which this page's content policy does not know.
 */
export function PageColour({ colour, nonce }: { colour: string; nonce?: string }) {
  const [first] = useState(nonce);
  return <style nonce={first} suppressHydrationWarning>{`html{background:${colour}}`}</style>;
}
