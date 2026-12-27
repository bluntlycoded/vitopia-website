"use client";
import { useEffect } from "react";

/* Phones: Home's Sports and Culturals boards lie on each other as two cards. The back one shows at the edge, with its name down that edge; a swipe, or a tap on the edge, brings it to the front. Its look is in Home.tsx.
   The one edge button stays where it is in the page and only changes its name and side, so the keyboard's place is not lost. Without this script the boards stay the row that scrolls. */
const PHONE = "(max-width:760px) and (orientation:portrait)", START = 8, FAR = 55; // px: where a drag begins, and how far it has to go to turn the cards

export function CardDeck() {
  useEffect(() => {
    const deck = document.querySelector<HTMLElement>("#glance .gboards"), cards = deck ? [...deck.querySelectorAll<HTMLElement>(":scope > .gboard")] : [];
    if (!deck || cards.length !== 2) return;
    const phone = matchMedia(PHONE), off = new AbortController(), on = { signal: off.signal }, names = cards.map((c) => c.querySelector("h2")?.textContent?.trim() ?? "");
    const edge = document.createElement("button"), word = document.createElement("span"); edge.type = "button"; edge.className = "gedge"; edge.append(word);
    let front = 0, id = -1, x = 0, y = 0, d = 0, at = 0, drag = false, ended = -1e4;

    const show = (n: number) => {
      front = n; deck.dataset.on = String(n); cards.forEach((c, i) => { c.inert = i !== n; });
      word.textContent = names[1 - n]!; edge.setAttribute("aria-label", `Show ${names[1 - n]}`);
    };
    const drop = () => { id = -1; drag = false; deck.classList.remove("drag"); deck.style.removeProperty("--d"); deck.style.removeProperty("--turn"); };
    const fit = () => {
      drop();
      if (phone.matches) { deck.scrollLeft = 0; deck.append(edge); show(front); }
      else { edge.remove(); delete deck.dataset.on; cards.forEach((c) => { c.inert = false; }); }
    };

    deck.addEventListener("pointerdown", (e) => { if (!phone.matches || !e.isPrimary || e.button) return; id = e.pointerId; x = e.clientX; y = e.clientY; d = 0; at = e.timeStamp; }, on);
    deck.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return; d = e.clientX - x;
      if (!drag) { if (Math.abs(d) < START || Math.abs(d) < Math.abs(e.clientY - y)) return; drag = true; deck.classList.add("drag"); deck.setPointerCapture(id); }
      const v = (front ? d > 0 : d < 0) ? d : d * .2; // the way that has no card gives only a little
      deck.style.setProperty("--d", `${v}px`); deck.style.setProperty("--turn", `${v / 50}deg`);
    }, on);
    deck.addEventListener("pointerup", (e) => {
      if (e.pointerId !== id) return; const way = front ? d : -d, flick = way > 24 && way / (e.timeStamp - at || 1) > .5, turn = drag && (way > FAR || flick);
      if (drag) ended = e.timeStamp; drop(); if (turn) show(1 - front);
    }, on);
    deck.addEventListener("pointercancel", (e) => { if (e.pointerId === id) drop(); }, on);
    // the end of a drag is not a press on what lies under it (a press from the keyboard has no detail)
    deck.addEventListener("click", (e) => { if (e.detail && e.timeStamp - ended < 350) { e.preventDefault(); e.stopPropagation(); } }, { ...on, capture: true });
    deck.addEventListener("dragstart", (e) => { if (phone.matches) e.preventDefault(); }, on);
    edge.addEventListener("click", () => show(1 - front), on);
    phone.addEventListener("change", fit, on);
    fit();
    return () => { off.abort(); drop(); edge.remove(); delete deck.dataset.on; cards.forEach((c) => { c.inert = false; }); };
  }, []);
  return null;
}
