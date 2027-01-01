"use client";
import { file } from "@/lib/files";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { going } from "@/components/shared/Offline";
import { useSitePath } from "@/components/shared/SiteContext";
import { stills } from "./people";
import { SongDisc } from "./SongDisc";

/*
 * The home page runs in a frame laid over the site, and the VITopia song plays in the site around it. Moving between
 * pages swaps only the page, never this layer, so the song carries on until the visitor pauses it, and the side menu
 * and the phone bar stay where they are.
 */

// ---------- the song: the sound of VIT-AP's VITopia film, a file of this site, looping. Its name carries a code of its contents: a new file needs a new name
const OWN_SONG = "/song/vitopia-9c09adf2.mp3"; let SONG = file(OWN_SONG);
type State = { playing: boolean; muted: boolean; held: boolean; volume: number };
/** How loud the visitor likes it, kept for the next visit. */
const LOUD = "vx:volume", loud = (v?: number) => { try { if (v !== undefined) localStorage.setItem(LOUD, String(v)); const n = parseFloat(localStorage.getItem(LOUD) ?? ""); return n >= 0 && n <= 1 ? n : .8; } catch { return v ?? .8; } };
/** iPhones and iPads leave loudness to their own buttons: a page's setting is ignored there. */
const canSet = () => { const a = new Audio(); a.volume = .5; return a.volume === .5; };

let state: State = { playing: false, muted: false, held: false, volume: .8 }, audio: HTMLAudioElement | null = null, want = false, held = false;
const subs = new Set<() => void>(), emit = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
/** On phones the song rests while the site is out of sight (another app, a locked screen), and carries on when it is back. */
let resting = false;
const rests = () => {
  if (document.hidden) { if (state.playing && matchMedia("(pointer: coarse)").matches) { resting = true; audio?.pause(); } }
  else if (resting) { resting = false; if (want && !held) begin(); }
};
function player(): HTMLAudioElement {
  if (audio) return audio;
  const a = (audio = new Audio()); a.loop = true; a.preload = "metadata"; state = { ...state, volume: loud() }; a.volume = state.volume; a.src = SONG;
  a.onplaying = () => { if (!want || held) a.pause(); else emit({ playing: true }); };
  // a pause that the site did not ask for is the visitor's own: headphones pulled out, or the phone's own controls
  a.onpause = () => { if (!held && !resting) want = false; emit({ playing: false }); };
  // the connection broke: the next Play, or the next touch, asks for the song again, from where it was
  a.onerror = () => { SONG = OWN_SONG; at = a.currentTime || at; audio = null; emit({ playing: false }); };
  if (at) a.currentTime = at;
  document.removeEventListener("visibilitychange", rests); document.addEventListener("visibilitychange", rests);
  return a;
}
/** Browsers refuse sound until the visitor has touched the page: autoStart below asks again then. */
const begin = () => { const a = player(); a.muted = state.muted; void a.play().catch(() => undefined); };
/** The opening is on: the song waits for its film to end (or Skip). */
let waiting = false, stopped = false, rested = false, at = 0;
/**
 * The song plays by default. With the opening, it starts as the film ends, already loaded. Without it (another
 * page opened first, or a return visit) it is asked to start as the site opens, and since browsers only let sound start
 * after the visitor's first tap, click or key, that first touch anywhere on the site starts it too.
 * Pressing Pause stops it for the rest of the visit.
 */
const QUIET = "vx:song-off";
const quiet = (v?: boolean) => { try { if (v === undefined) return !!sessionStorage.getItem(QUIET); if (v) sessionStorage.setItem(QUIET, "1"); else sessionStorage.removeItem(QUIET); } catch { /* storage blocked: this page only */ } return !!v; };
/** A phone plays nothing before the first tap. Asking earlier only fetches 2 MB of the song while the page itself still needs the line. */
const dumb = () => matchMedia("(pointer: coarse)").matches && navigator.userActivation?.hasBeenActive === false;
const GESTURES = ["pointerdown", "keydown", "touchstart", "click"] as const;   // on a touch screen only the click, at the end of a tap, may start sound
/** Whether nothing would be covered in this part of the screen: no words, nothing to press, no picture and no card. The home page is looked at inside its frame. */
function empty(x: number, y: number, w: number, h: number) {
  const frame = document.querySelector(".vx-mark") && document.querySelector<HTMLIFrameElement>(".vx-frame:not([data-away])"), doc = frame ? frame.contentDocument : document, win = doc?.defaultView; if (!doc || !win) return false;
  const seen = new Set<Element>(), over = (r: DOMRect) => r.width > 0 && r.left < x + w && r.right > x && r.top < y + h && r.bottom > y;
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 4; j++) for (const e of doc.elementsFromPoint(x + (w * i) / 6, y + (h * j) / 4)) {
    if (seen.has(e)) continue; seen.add(e);
    const mark = e.closest("svg")?.getBoundingClientRect(); if (mark && mark.width < 90 && !e.closest(".vx-song, .my-dock, .my-sky")) return false; // a small sign or symbol that belongs to the words beside it
    if (e === doc.documentElement || e === doc.body || e.closest(".vx-song, .my-dock, .my-sky, [aria-hidden='true']")) continue;
    if (e.matches("a, button, input, select, textarea, label, summary, img, video, iframe, canvas")) return false;
    const back = win.getComputedStyle(e).backgroundColor; if (back !== "rgba(0, 0, 0, 0)" && e.getBoundingClientRect().width < win.innerWidth * .97) return false; // a card; a band across the whole page is only a background
    for (const n of e.childNodes) if (n.nodeType === 3 && n.nodeValue?.trim()) { const words = doc.createRange(); words.selectNodeContents(n); if ([...words.getClientRects()].some(over)) return false; }
  }
  return true;
}
/** Whether the home page's About section lies behind the song (AboutScene.tsx): there it waits at the edge, also while the page moves, so it covers none of the section's buttons. */
const inAbout = () => { try { return !!document.querySelector<HTMLIFrameElement>(".vx-frame:not([data-away])")?.contentDocument?.querySelector("#about[data-under]"); } catch { return false; } };
/** Phones: the song is a circle while the page moves. Once the page stands still it opens into its pill if that would cover nothing, and if even the circle would cover something it slides to the edge of the screen (stage.css). */
let still = 0, pulled = false, pushed = false;
function room(moving: boolean) {
  if (moving) pulled = false; else if (pulled) return;   // pulled out by hand it stays out until the page moves
  const mark = (on: boolean) => document.documentElement.toggleAttribute("data-vx-wide", on);
  const tuck = (on: boolean) => document.documentElement.toggleAttribute("data-vx-tuck", on);
  if (!matchMedia("(max-width: 760px)").matches) { clearTimeout(still); tuck(false); return mark(false); }
  if (moving) { mark(false); calmNudge(); } clearTimeout(still);
  if (pushed) { mark(false); return tuck(true); }   // put away by hand it stays away until it is pulled out
  if (moving && inAbout()) tuck(true);
  still = window.setTimeout(() => {
    if (inAbout()) { mark(false); return tuck(true); }
    const song = document.querySelector<HTMLElement>(".vx-song"); if (!song || !matchMedia("(max-width: 760px)").matches) { tuck(false); return mark(false); }
    // its own place, wherever it has slid to (a transform does not change these)
    const x = song.offsetLeft, y = song.offsetTop, h = song.offsetHeight;
    try { const free = empty(x, y, h, h); tuck(!free); if (!free) nudge(); mark(free && empty(x, y, parseFloat(getComputedStyle(song).getPropertyValue("--song-w")), h)); } catch { tuck(false); mark(false); }
  }, 400);
}
/** Phones: the pill opened by hand, or put away at the edge by hand. Opened, it stays open until the page moves; put away, it stays away until it is opened. */
function byHand(open: boolean) { const root = document.documentElement; calmNudge(); clearTimeout(still); pulled = open; pushed = !open; root.toggleAttribute("data-vx-tuck", !open); root.toggleAttribute("data-vx-wide", open); }
/** The first time the song tucks itself away on this device, its tab leans out twice, to show that it can be pulled (stage.css). */
const NUDGED = "vitopia-song-nudged"; let nudging = 0;
function nudge() {
  const root = document.documentElement; try { if (localStorage.getItem(NUDGED)) return; } catch { return; }
  if (root.hasAttribute("data-vx-menu") || document.querySelector("dialog[open]") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  root.setAttribute("data-vx-nudge", ""); clearTimeout(nudging);
  nudging = window.setTimeout(() => { root.removeAttribute("data-vx-nudge"); try { localStorage.setItem(NUDGED, "1"); } catch { /* storage blocked */ } }, 1900);
}
const calmNudge = () => { clearTimeout(nudging); document.documentElement.removeAttribute("data-vx-nudge"); };
/**
 * Phones: a swipe to the right beside the tucked song pulls it out, opened into its pill, and a swipe to the left on the song puts it away again. The outer
 * 40 pixels belong to the phone, whose own Back swipe starts there and cannot be stopped by a page, so the swipe counts from beside the tab; one on the tab
 * itself counts too, where the phone lets it through. It only listens: what lies under the finger is pressed and scrolled as always, and a row that itself
 * moves sideways keeps its swipes. Over rows marked data-song-yields a small unseen patch beside the tab (.vx-grab) takes the swipe instead of the row.
 */
function pullable(w: Window) {
  let from: { x: number; y: number; out: boolean } | null = null; const root = document.documentElement;
  const set = (d: number) => { root.toggleAttribute("data-vx-pulling", d > 0); if (d > 0) root.style.setProperty("--pull", `${d}px`); else root.style.removeProperty("--pull"); };
  const sideways = (e: Element | null) => { for (; e; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(w.getComputedStyle(e).overflowX)) return true; return false; };
  const start = (e: TouchEvent) => {
    from = null; set(0); const song = document.querySelector<HTMLElement>(".vx-song"), t = e.touches[0]; if (!song || !t || e.touches.length > 1 || !matchMedia("(max-width: 760px)").matches) return;
    const on = t.target as Element, own = !!on.closest?.(".vx-song"), out = root.hasAttribute("data-vx-tuck");
    if (!own && (!out || t.clientX < 40 || t.clientX > 170 || Math.abs(t.clientY - song.offsetTop - song.offsetHeight / 2) > 64 || on.closest?.("input, select, textarea, dialog, .my-dock") || sideways(on))) return;
    calmNudge(); from = { x: t.clientX, y: t.clientY, out };
  };
  const move = (e: TouchEvent) => {
    const t = e.touches[0]; if (!from || !t) return; const d = (t.clientX - from.x) * (from.out ? 1 : -1), dy = Math.abs(t.clientY - from.y);
    if (e.touches.length > 1 || dy > 24 || (dy > 8 && dy > d)) { from = null; return set(0); }
    if (d < 36) return set(d > dy ? d : 0);
    const { out } = from; from = null; byHand(out); root.style.removeProperty("--pull");
  };
  const end = () => { from = null; set(0); };
  w.addEventListener("touchstart", start, { passive: true }); w.addEventListener("touchmove", move, { passive: true }); w.addEventListener("touchend", end); w.addEventListener("touchcancel", end);
  return () => { end(); w.removeEventListener("touchstart", start); w.removeEventListener("touchmove", move); w.removeEventListener("touchend", end); w.removeEventListener("touchcancel", end); };
}
/** Away from the top of a page the side menus are flat lines of icons (data-vx-line, stage.css). Going down a page the song card folds to its moving bars; going up, or at the top, its button is there again (wider screens; phones: room). */
let lastY = 0;
const fold = (y: number) => { room(true); document.documentElement.toggleAttribute("data-vx-line", y > 160); if (Math.abs(y - lastY) < 14 && y > 160) return; document.documentElement.toggleAttribute("data-vx-small", y > 160 && y > lastY); lastY = y; };
/** Marks <html> while the home page's painting fills the whole screen, so the sky hidden behind it can rest (themes/maya/Scene.tsx). The query is the one that makes the painting that tall in Home.tsx. */
const heroMark = (on: boolean) => { document.documentElement.toggleAttribute("data-vx-hero", on && matchMedia("(min-width: 861px) and (min-aspect-ratio: 1.15)").matches); };
/** The home page scrolls in its own frame: Maya's sky behind it follows that scroll, and the pointer, as on every other page. */
function follow(w: Window) {
  const top = window as Window & { __vxScroll?: number }, d = w.document.documentElement;
  let queued = 0;
  // resting behind another page it says nothing: that page's own scroll moves the sky
  const read = () => { queued = 0; if (w.frameElement?.hasAttribute("data-away")) return; fold(w.scrollY); const max = d.scrollHeight - w.innerHeight; top.__vxScroll = max > 0 ? Math.min(1, Math.max(0, w.scrollY / max)) : 0; heroMark(w.scrollY < 8); };
  w.addEventListener("scroll", () => { queued ||= w.requestAnimationFrame(read); }, { passive: true }); w.addEventListener("resize", () => { queued ||= w.requestAnimationFrame(read); }); read();
  const grown = new ResizeObserver(() => room(false)); grown.observe(w.document.body); w.addEventListener("pagehide", () => grown.disconnect(), { once: true });
  // its open menu covers the screen: the side menus over it step aside
  const burger = w.document.querySelector(".burger");
  if (burger) new MutationObserver(() => { document.documentElement.toggleAttribute("data-vx-menu", burger.getAttribute("aria-expanded") === "true"); }).observe(burger, { attributes: true, attributeFilter: ["aria-expanded"] });
  // so does the menu on the right while VITopia Radio, which opens over it, is open
  const radio = w.document.getElementById("radio");
  if (radio) { const mark = () => { document.documentElement.toggleAttribute("data-vx-radio", !radio.hidden); }; new MutationObserver(mark).observe(radio, { attributes: true, attributeFilter: ["hidden"] }); mark(); }
  w.addEventListener("pointermove", (e) => dispatchEvent(new PointerEvent("pointermove", { clientX: e.clientX, clientY: e.clientY })), { passive: true });
}
const hooked = new WeakSet<Document>();
/** Joins the home page's frame to the site, once: its scroll moves the sky and its first tap may start the song. */
function hook(w: Window | null | undefined) {
  try { if (!w || w.location.pathname !== "/vx-home" || w.document.readyState !== "complete" || hooked.has(w.document)) return; hooked.add(w.document); autoStart(w); follow(w); pullable(w); } catch { /* not this site's page */ }
}
function autoStart(target: Window) {
  const go = () => { if (waiting) return; if (stopped) return off(); if (!state.playing) song.play(); else off(); };
  const off = () => GESTURES.forEach((g) => target.removeEventListener(g, go, true));
  GESTURES.forEach((g) => target.addEventListener(g, go, { capture: true, passive: true }));
}
/** What the home page's own script uses in place of its song player (see song.js in vendor/vitopia-home). */
export const song = {
  /** Gets the song ready with its first few KB, so that it starts at once (all of it would be 5 MB that a phone may never play); not for a visitor who paused it, until they press Play. */
  prepare() { if (!stopped) player(); return Promise.resolve(); },
  /** The film has ended, or Skip was pressed. */
  enter() { waiting = false; song.play(); },
  /** There is no opening this time. */
  open() { if (waiting) { waiting = false; song.play(); } },
  play() { if (stopped || waiting) return; want = true; if (!held && !dumb()) begin(); },
  hold(v: boolean) { held = v; emit({ held: v }); if (v) audio?.pause(); else if (want) begin(); },
  get ready() { return true; },
  toggle() { waiting = false; if (!state.playing) { stopped = quiet(false); emit({ muted: false }); song.play(); } else { song.pause(); } },
  pause() { want = false; stopped = quiet(true); audio?.pause(); },
  /** A film with its own sound is on (AboutFilm.tsx): the song rests, and carries on after it if it was playing before. */
  film(v: boolean) { if (v) { rested = state.playing; if (rested) { want = false; audio?.pause(); } } else if (rested) { rested = false; song.play(); } },
  volume(v: number) { loud(v); if (audio) audio.volume = v; emit({ volume: v }); },
  isOn: () => state.playing && !state.muted,
};
const useSong = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state, () => state);

const position = () => audio?.currentTime ?? at, progress = () => { const d = audio?.duration ?? 0; return d > 0 ? Math.min(1, position() / d) : 0; };
/** A tap on the unseen patch beside the tab goes to what lies under it. */
const through = (e: MouseEvent<HTMLElement>) => { const patch = e.currentTarget; patch.style.display = "none"; const under = document.elementFromPoint(e.clientX, e.clientY); patch.style.display = ""; if (under instanceof HTMLElement) under.click(); else under?.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true })); };

/** A phone, held upright or on its side. */
const PHONE = "(max-width: 760px), (max-width: 1179px) and (max-height: 500px) and (pointer: coarse)";
const usePhone = () => useSyncExternalStore((f) => { const m = matchMedia(PHONE); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(PHONE).matches, () => false);
/** The song card, bottom left on every page: the bars move while it plays, the button pauses and plays it, and the card itself opens the disc. On phones a tap first opens the folded pill; in the open pill the record opens the disc, and the name beside it puts the pill away again. */
export function SongDock() {
  const s = useSong(), phone = usePhone(), [disc, setDisc] = useState<{ from: DOMRect | null } | null>(null);
  const press = (e: MouseEvent<HTMLButtonElement>) => {
    const from = e.currentTarget.getBoundingClientRect(), root = document.documentElement;
    if (phone && e.detail) { // a finger; the keyboard and screen readers (detail 0) go straight to the disc
      const upright = matchMedia("(max-width: 760px)").matches, open = upright ? root.hasAttribute("data-vx-wide") : !root.hasAttribute("data-vx-small");
      if (!open || e.clientX > from.left + 48) return upright ? byHand(!open) : void root.toggleAttribute("data-vx-small", open);
    }
    setDisc({ from }); if (!state.playing && !state.held) song.toggle();
  };
  return <><section className="vx-song" data-on={s.playing || undefined} aria-label="VITopia song">
    <div className="vx-grab" aria-hidden onClick={through} />
    <button type="button" className="vx-open" aria-label="VITopia song: open the player" aria-haspopup="dialog" onClick={press}>
      <span className="vx-eq" aria-hidden><i /><i /><i /><i /></span><b>VITopia song</b></button>
    <button type="button" aria-label={s.held ? "VITopia song: the radio is on" : s.playing ? "Pause the VITopia song" : "Play the VITopia song"} aria-pressed={s.playing} disabled={s.held} onClick={() => song.toggle()}>{s.held ? "Radio on" : s.playing ? "Pause" : "Play"}</button>
  </section>
    {disc && <SongDisc from={disc.from} playing={s.playing} held={s.held} onToggle={song.toggle} volume={canSet() ? s.volume : null} onVolume={song.volume} onClose={() => setDisc(null)} progress={progress} position={position} />}</>;
}

// ---------- the home page's frame
declare global { interface Window { __vx?: { go(href: string, zone?: string): void; radio(): void; song: typeof song } } }
const FADE = 700;
export function VxStage({ start: first }: { start: boolean }) {
  const path = useSitePath(), router = useRouter(), home = path === "/";
  const [shown, setShown] = useState(first), [fading, setOut] = useState(false), [gone, setAway] = useState(!first), [zoom, setZoom] = useState(false), [radio, setRadio] = useState(false), [wait, setWait] = useState(true), [turn, setTurn] = useState(0), frame = useRef<HTMLIFrameElement>(null);
  // on the home page the frame is always there: the timer below can end just as the visitor comes back, and its "put away" would then arrive last and leave an empty page
  const out = fading && !home, away = gone && !home;
  useEffect(() => {
    stopped = quiet();
    let seen = matchMedia("(prefers-reduced-motion: reduce)").matches; try { seen ||= !!sessionStorage.getItem("vx:intro"); } catch { /* storage blocked: the opening shows */ }
    waiting = first && (!seen || document.documentElement.dataset.vxOpening !== undefined);
    autoStart(window); if (!waiting) song.play();   // behind the opening the song waits for its end (main.js in the frame asks for it)
    window.__vx = { song, go(href, zone) {
      if (zone) { setZoom(true); document.documentElement.dataset.vxZoom = zone; setTimeout(() => delete document.documentElement.dataset.vxZoom, 1600); }
      if (new URL(href, location.href).pathname !== location.pathname) going(true);
      router.push(href);
    }, radio() { setRadio(true); if (location.pathname !== "/") router.push("/"); } };
  }, [router, first]);
  useEffect(() => {
    const read = () => { if (!document.querySelector(".vx-mark")) fold(window.scrollY); };
    fold(0); window.addEventListener("scroll", read, { passive: true });
    // the page grew or shrank under the song: filters opened, a list arrived, the phone was turned
    const grown = new ResizeObserver(() => room(false)); grown.observe(document.body); return () => { window.removeEventListener("scroll", read); grown.disconnect(); clearTimeout(still); calmNudge(); };
  }, [path]);
  useEffect(() => pullable(window), []);
  // arriving shows the frame; leaving fades it out over the next page, then keeps it loaded and resting, so coming back is instant
  const [was, setWas] = useState(home);
  if (home !== was) { setWas(home); if (home) { setShown(true); setOut(false); setAway(false); setZoom(false); } else { setAway(false); setOut(true); } }
  useEffect(() => {
    if (!out) return;
    const t = setTimeout(() => { setAway(true); setOut(false); setZoom(false); }, FADE + (zoom ? 500 : 0)); return () => clearTimeout(t);
  }, [out, zoom]);
  // opened on another page first: the home page (1.7 MB of pictures and its 3D) loads only when the visitor heads for it, with a
  // head start when they point at a link to it, or put a finger on it. Coming from another page, it opens without its opening.
  useEffect(() => {
    if (shown) return;
    try { sessionStorage.setItem("vx:intro", "1"); } catch { /* storage blocked */ }
    const near = (e: Event) => { const a = (e.target as Element | null)?.closest?.("a"); if (a?.origin === location.origin && a.pathname === "/") setShown(true); };
    // with data saving on, not before the link is pressed
    const on = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ? ["pointerdown"] : ["pointerover", "focusin"];
    on.forEach((k) => addEventListener(k, near, { passive: true }));
    return () => on.forEach((k) => removeEventListener(k, near));
  }, [shown]);
  useEffect(() => {
    const w = frame.current?.contentWindow as (Window & { __vxAway?: (on: boolean) => void }) | null | undefined;
    hook(w); // a frame that finished loading before this ran has already sent its load event
    try { w?.__vxAway?.(away); } catch { /* not loaded yet: it starts as the page it is on says */ }
    // other pages use their own scroll for the sky; home comes back at its top
    const top = window as Window & { __vxScroll?: number }; if (away || !shown) delete top.__vxScroll; else { top.__vxScroll = 0; heroMark(true); }
  }, [away, shown]);
  useEffect(() => { if (!home) heroMark(false); return () => heroMark(false); }, [home]);
  // the frame was taken to another page or shows the browser's own error: arriving home, or pressing Home or the logo there, puts a new frame in its place (browsers refuse to load a page into a frame that shows an error)
  useEffect(() => {
    if (!home || !shown) return;
    const mend = () => {
      const f = frame.current; if (!f) return;
      try { const d = f.contentDocument; if (d && (d.URL === "about:blank" || new URL(d.URL).pathname === "/vx-home")) return; } catch { /* not this site's page */ }
      setWait(true); setTurn((n) => n + 1);
    };
    const press = (e: Event) => { const a = (e.target as Element | null)?.closest?.("a"); if (a?.origin === location.origin && a.pathname === "/") mend(); };
    const first = requestAnimationFrame(mend); document.addEventListener("click", press); return () => { cancelAnimationFrame(first); document.removeEventListener("click", press); };
  }, [home, shown]);
  // the home page's keyboard focus starts inside the frame
  useEffect(() => { if (home && shown) frame.current?.focus({ preventScroll: true }); }, [home, shown]);
  // a home page that arrived before this script did has already said so: without this its still painting would stay behind it for good
  useEffect(() => {
    if (!wait || !shown) return;
    const look = () => { try { const d = frame.current?.contentDocument; if (d && d.readyState === "complete" && d.URL !== "about:blank") setWait(false); } catch { /* not ours to read yet */ } };
    const first = requestAnimationFrame(look), again = setInterval(look, 500); return () => { cancelAnimationFrame(first); clearInterval(again); };
  }, [wait, shown]);
  // the home page scrolls in its frame: scrolling keys pressed while the keyboard is on the menus around it are handed on
  useEffect(() => {
    if (!home) return;
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !["End", "Home", "PageDown", "PageUp", "ArrowDown", "ArrowUp", " "].includes(e.key)) return;
      const on = e.target as Element | null; if (document.querySelector("dialog[open]") || on?.closest?.("input, select, textarea, [contenteditable], [role=slider]") || (e.key === " " && on?.closest?.("a, button, summary"))) return;
      try { const go = (frame.current?.contentWindow as (Window & { __vxKey?: (k: string) => void }) | null)?.__vxKey; if (go) { e.preventDefault(); go(e.key); } } catch { /* not loaded yet */ }
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [home]);
  // VITopia Radio was asked for, perhaps on another page: it opens once the home page is there
  useEffect(() => {
    if (!radio || !home) return;
    const end = Date.now() + 15_000, t = setInterval(() => {
      let open: (() => void) | undefined; try { open = (frame.current?.contentWindow as (Window & { __vxRadio?: () => void }) | null)?.__vxRadio; } catch { /* not loaded yet */ }
      if (open && !document.documentElement.hasAttribute("data-vx-opening")) { frame.current?.focus({ preventScroll: true }); open(); } else if (Date.now() < end) return;
      clearInterval(t); setRadio(false);
    }, 120); return () => clearInterval(t);
  }, [radio, home]);
  if (!shown) return null;
  return <iframe key={turn} ref={frame} className="vx-frame" data-out={out || undefined} data-away={away || undefined} data-zoom={zoom || undefined} data-wait={wait || undefined} style={{ "--wide": `url(${file(stills("/art/night-wide.avif"))})`, "--tall": `url(${file(stills("/art/night-tall.avif"))})` } as CSSProperties} src="/vx-home" title="VITopia 2027 home page"
    aria-hidden={away || undefined} tabIndex={away ? -1 : undefined} onLoad={() => { setWait(false); try { const w = frame.current?.contentWindow as (Window & { __vxAway?: (on: boolean) => void }) | null; hook(w); w?.__vxAway?.(away); } catch { /* ignore */ } }} />;
}
