"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { going } from "@/components/shared/Offline";
import { useSitePath } from "@/components/shared/SiteContext";
import { SongDisc } from "./SongDisc";

/*
 * The home page runs in a frame laid over the site, and the VITopia song plays in the site around it. Moving between
 * pages swaps only the page, never this layer, so the song carries on until the visitor pauses it, and the side menu
 * and the phone bar stay where they are.
 */

// ---------- the song: VIT-AP's VITopia film on YouTube, heard and not seen, looping
const SONG = "HYbVF3T6aBM";
type YTPlayer = { playVideo(): void; pauseVideo(): void; seekTo?(s: number, ahead: boolean): void; getCurrentTime?(): number; getDuration?(): number; loadVideoById?(o: { videoId: string; startSeconds: number }): void; mute(): void; unMute(): void; setVolume(v: number): void };
type YTWindow = Window & { YT?: { Player: new (el: HTMLElement, o: object) => YTPlayer }; onYouTubeIframeAPIReady?: () => void };
type State = { playing: boolean; muted: boolean; failed: boolean; held: boolean; yt: number };

let state: State = { playing: false, muted: false, failed: false, held: false, yt: -2 }, player: YTPlayer | null = null, made: Promise<YTPlayer> | null = null, want = false, held = false;
const subs = new Set<() => void>(), emit = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
let api: Promise<void> | null = null;
const loadApi = () => api ??= new Promise<void>((res, rej) => {
  const w = window as YTWindow; if (w.YT?.Player) return res();
  const prev = w.onYouTubeIframeAPIReady; w.onYouTubeIframeAPIReady = () => { prev?.(); res(); };
  const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.async = true; s.onerror = () => { api = null; rej(new Error("YouTube did not load")); }; document.head.appendChild(s);
});
function prepare(): Promise<YTPlayer> {
  return made ??= loadApi().then(() => new Promise<YTPlayer>((res) => {
    const box = document.getElementById("vx-yt"); if (!box) throw new Error("no song player");
    const el = document.createElement("div"); box.replaceChildren(el);   // YouTube swaps this for its player; React never touches it
    const P = (window as YTWindow).YT!.Player;
    const pl = new P(el, { videoId: SONG, width: 200, height: 200, host: "https://www.youtube-nocookie.com",
      playerVars: { controls: 0, rel: 0, playsinline: 1, disablekb: 1, iv_load_policy: 3 },
      events: {
        onReady: () => {
          player = pl; res(pl);
          // while the welcome screen is up the song plays unheard for a moment and is paused below: it is then loaded, and starts at once on "Click here to enter"
          if (waiting && !want) { primed = true; pl.mute(); pl.playVideo(); }
          // a watchdog: whatever stopped it, if the song should be playing and has not been for 4 seconds, it starts again where it was
          let idle = 0;
          setInterval(() => { if (!want || held || stopped || state.yt === 1 || state.yt === 3) { idle = 0; return; } if (++idle >= 2) { idle = 0; pl.loadVideoById?.({ videoId: SONG, startSeconds: at }); } }, 2000);
        },
        onStateChange: (e: { data: number; target: YTPlayer }) => {
          const playing = e.data === 1 || (state.playing && e.data === 3);
          // the song is about 36 seconds long: at its end (0) it is wound back and played again (YouTube's own repeat reloads
          // the film and leaves it stopped); a pause nobody asked for (YouTube's own) carries on
          if (e.data === 0 && want && !held) { e.target.seekTo?.(0, true); e.target.playVideo(); }
          // YouTube sometimes unloads a playing film (-1): it is loaded again where it was
          else if (e.data === -1 && want && !held && state.playing && resumes++ < 40) e.target.loadVideoById?.({ videoId: SONG, startSeconds: at });
          else if (want && !held && [2, 5].includes(e.data) && resumes++ < 40) setTimeout(() => { if (want && !held) e.target.playVideo(); }, 250);
          if (e.data === 1) { clearInterval(tick); tick = setInterval(() => { at = e.target.getCurrentTime?.() ?? at; }, 1000); }
          if (e.data === 1) resumes = 0;
          emit({ playing: playing && want, yt: e.data }); if (playing && (!want || held)) e.target.pauseVideo();
        },
      } });
  })).catch((e) => { made = null; emit({ failed: true }); throw e; });
}
/** The welcome screen is up: the song waits for its "Click here to enter" (or Skip). */
let waiting = false, primed = false;
let resumes = 0, stopped = false, at = 0, tick: ReturnType<typeof setInterval> | undefined;
/**
 * The song plays by default. With the welcome screen, "Click here to enter" starts it, already loaded. Without it (another
 * page opened first, or a return visit) it is asked to start as the site opens, and since browsers only let sound start
 * after the visitor's first tap, click or key, that first touch anywhere on the site starts it too.
 * Pressing Pause stops it for the rest of the visit.
 */
const QUIET = "vx:song-off";
const quiet = (v?: boolean) => { try { if (v === undefined) return !!sessionStorage.getItem(QUIET); if (v) sessionStorage.setItem(QUIET, "1"); else sessionStorage.removeItem(QUIET); } catch { /* storage blocked: this page only */ } return !!v; };
const GESTURES = ["pointerdown", "keydown", "touchstart"] as const;
/** Whether nothing would be covered in this part of the screen: no words, nothing to press, no picture and no card. The home page is looked at inside its frame. */
function empty(x: number, y: number, w: number, h: number) {
  const frame = document.querySelector(".vx-mark") && document.querySelector<HTMLIFrameElement>(".vx-frame:not([data-away])"), doc = frame ? frame.contentDocument : document, win = doc?.defaultView; if (!doc || !win) return false;
  const seen = new Set<Element>(), over = (r: DOMRect) => r.width > 0 && r.left < x + w && r.right > x && r.top < y + h && r.bottom > y;
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 4; j++) for (const e of doc.elementsFromPoint(x + (w * i) / 6, y + (h * j) / 4)) {
    if (seen.has(e)) continue; seen.add(e);
    if (e === doc.documentElement || e === doc.body || e.closest(".vx-song, .my-dock, .my-sky, [aria-hidden='true']")) continue;
    if (e.matches("a, button, input, select, textarea, label, summary, img, video, iframe, canvas")) return false;
    const back = win.getComputedStyle(e).backgroundColor; if (back !== "rgba(0, 0, 0, 0)" && e.getBoundingClientRect().width < win.innerWidth * .97) return false; // a card; a band across the whole page is only a background
    for (const n of e.childNodes) if (n.nodeType === 3 && n.nodeValue?.trim()) { const words = doc.createRange(); words.selectNodeContents(n); if ([...words.getClientRects()].some(over)) return false; }
  }
  return true;
}
/** Phones: the song is a circle while the page moves, and opens into its pill once the page stands still and the pill would cover nothing (stage.css). */
let still = 0;
function room(moving: boolean) {
  const mark = (on: boolean) => document.documentElement.toggleAttribute("data-vx-wide", on);
  if (!matchMedia("(max-width: 760px)").matches) { clearTimeout(still); return mark(false); }
  if (moving) mark(false); clearTimeout(still);
  still = window.setTimeout(() => {
    const song = document.querySelector<HTMLElement>(".vx-song"); if (!song || !matchMedia("(max-width: 760px)").matches) return mark(false);
    const r = song.getBoundingClientRect(); try { mark(empty(r.left, r.top, parseFloat(getComputedStyle(song).getPropertyValue("--song-w")), r.height)); } catch { mark(false); }
  }, 400);
}
/** Going down a page the song card folds to its moving bars; going up, or at the top, its button is there again (wider screens; phones: room). */
let lastY = 0;
const fold = (y: number) => { room(true); if (Math.abs(y - lastY) < 14 && y > 160) return; document.documentElement.toggleAttribute("data-vx-small", y > 160 && y > lastY); lastY = y; };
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
  try { if (!w || w.location.pathname !== "/vx-home" || w.document.readyState !== "complete" || hooked.has(w.document)) return; hooked.add(w.document); autoStart(w); follow(w); } catch { /* not this site's page */ }
}
function autoStart(target: Window) {
  const go = () => { if (waiting) return; if (stopped) return off(); if (!state.playing) song.play(); else off(); };
  const off = () => GESTURES.forEach((g) => target.removeEventListener(g, go, true));
  GESTURES.forEach((g) => target.addEventListener(g, go, { capture: true, passive: true }));
}
const start = (p: YTPlayer) => { want = true; if (held) return; if (primed) { primed = false; p.seekTo?.(0, true); } p.setVolume(80); if (state.muted) p.mute(); else p.unMute(); p.playVideo(); };
/** What the home page's own script uses in place of its song player (see song.js in vendor/vitopia-home). */
export const song = {
  /** Loads YouTube's player early; not for a visitor who paused the song, until they press Play. */
  prepare: () => (stopped ? Promise.resolve(undefined) : prepare().catch(() => undefined)),
  /** "Click here to enter" (or Skip) was pressed. */
  enter() { waiting = false; song.play(); },
  /** There is no welcome screen this time. */
  open() { if (waiting) { waiting = false; song.play(); } },
  play() { if (stopped || waiting) return; if (player) start(player); else prepare().then(start).catch(() => undefined); },
  hold(v: boolean) { held = v; emit({ held: v }); if (!player) return; if (v) player.pauseVideo(); else if (want) start(player); },
  get ready() { return true; },
  toggle() { waiting = false; if (!state.playing) { stopped = quiet(false); emit({ muted: false }); song.play(); } else { song.pause(); } },
  pause() { want = false; stopped = quiet(true); player?.pauseVideo(); },
  isOn: () => state.playing && !state.muted,
};
const useSong = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state, () => state);

const progress = () => { const d = player?.getDuration?.() ?? 0; return d > 0 ? Math.min(1, at / d) : 0; };

const position = () => player?.getCurrentTime?.() ?? at;

/** The song card, bottom left on every page: the bars move while it plays, the button pauses and plays it, and the card itself opens the disc. */
export function SongDock() {
  const s = useSong(), [disc, setDisc] = useState<{ from: DOMRect | null } | null>(null);
  if (s.failed) return null;
  return <><section className="vx-song" data-on={s.playing || undefined} data-yt={s.yt} aria-label="VITopia song">
    <div id="vx-yt" className="vx-yt" aria-hidden />
    <button type="button" className="vx-open" aria-label="VITopia song: open the player" aria-haspopup="dialog" onClick={(e) => { setDisc({ from: e.currentTarget.getBoundingClientRect() }); if (!state.playing && !state.held) song.toggle(); }}>
      <span className="vx-eq" aria-hidden><i /><i /><i /><i /></span><b>VITopia song</b></button>
    <button type="button" aria-pressed={s.playing} disabled={s.held} onClick={() => song.toggle()}>{s.held ? "Radio on" : s.playing ? "Pause" : "Play"}</button>
  </section>
    {disc && <SongDisc from={disc.from} playing={s.playing} held={s.held} onToggle={song.toggle} onClose={() => setDisc(null)} progress={progress} position={position} />}</>;
}

// ---------- the home page's frame
declare global { interface Window { __vx?: { go(href: string, zone?: string): void; radio(): void; song: typeof song } } }
const FADE = 700;
export function VxStage({ start: first }: { start: boolean }) {
  const path = useSitePath(), router = useRouter(), home = path === "/";
  const [shown, setShown] = useState(first), [fading, setOut] = useState(false), [gone, setAway] = useState(!first), [zoom, setZoom] = useState(false), [radio, setRadio] = useState(false), frame = useRef<HTMLIFrameElement>(null);
  // on the home page the frame is always there: the timer below can end just as the visitor comes back, and its "put away" would then arrive last and leave an empty page
  const out = fading && !home, away = gone && !home;
  useEffect(() => {
    stopped = quiet();
    let seen = matchMedia("(prefers-reduced-motion: reduce)").matches; try { seen ||= !!sessionStorage.getItem("vx:intro"); } catch { /* storage blocked: the welcome screen shows */ }
    waiting = first && (!seen || document.documentElement.dataset.vxOpening !== undefined);
    autoStart(window); if (!waiting) song.play();   // behind the opening the player waits for its welcome (main.js in the frame asks for it): loading YouTube froze the drone in mid-flight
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
    const grown = new ResizeObserver(() => room(false)); grown.observe(document.body); return () => { window.removeEventListener("scroll", read); grown.disconnect(); clearTimeout(still); };
  }, [path]);
  // arriving shows the frame; leaving fades it out over the next page, then keeps it loaded and resting, so coming back is instant
  const [was, setWas] = useState(home);
  if (home !== was) { setWas(home); if (home) { setShown(true); setOut(false); setAway(false); setZoom(false); } else { setAway(false); setOut(true); } }
  useEffect(() => {
    if (!out) return;
    const t = setTimeout(() => { setAway(true); setOut(false); setZoom(false); }, FADE + (zoom ? 500 : 0)); return () => clearTimeout(t);
  }, [out, zoom]);
  // opened on another page first: the home page (1.7 MB of pictures and its 3D) loads only when the visitor heads for it, with a
  // head start when they point at a link to it, or put a finger on it. Coming from another page, it opens without its welcome screen.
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
  // the home page's keyboard focus starts inside the frame
  useEffect(() => { if (home && shown) frame.current?.focus({ preventScroll: true }); }, [home, shown]);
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
  return <iframe ref={frame} className="vx-frame" data-out={out || undefined} data-away={away || undefined} data-zoom={zoom || undefined} src="/vx-home" title="VITopia 2027 home page"
    aria-hidden={away || undefined} tabIndex={away ? -1 : undefined} onLoad={() => { try { const w = frame.current?.contentWindow as (Window & { __vxAway?: (on: boolean) => void }) | null; hook(w); w?.__vxAway?.(away); } catch { /* ignore */ } }} />;
}
