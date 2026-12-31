"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { pageAt } from "@/lib/public-pages";
import { useSite, useSitePath } from "./SiteContext";

/** An open page asks once a minute, and at once when someone comes back to it after half that long. */
const EVERY = 60_000;
/**
 * Keeps open tabs in step with the live theme. Supabase Realtime gives the instant signal when configured, on a private
 * channel that visitors can listen to and nobody can send on (supabase/migrations/20261229120000_realtime_private.sql);
 * polling, tab focus and reconnection cover everything else. The database stays the only source of truth.
 */
export function ThemeWatcher() {
  const router = useRouter();
  const { version, content, live, preview, realtime, closed = false } = useSite();
  const seen = useRef({ version, content, closed });
  useEffect(() => { seen.current = { version, content, closed }; }, [version, content, closed]);

  useEffect(() => {
    if (preview) return;
    let stop = false, busy = false, timer = 0, refusals = 0, last = Date.now();
    const check = async () => {
      if (stop || busy || document.hidden) return;
      busy = true; last = Date.now();
      try {
        const r = await fetch("/api/theme-state", { cache: "no-store" });
        if (!r.ok) return;
        const s = (await r.json()) as { version: number; content: number; closed: boolean };
        // Programme edits only need to reach open tabs while the festival is live.
        if (s.version !== seen.current.version || s.closed !== seen.current.closed || (live && s.content !== seen.current.content)) router.refresh();
      } catch { /* offline: the "online" listener retries */ } finally { busy = false; }
    };
    const loop = () => { timer = window.setTimeout(async () => { await check(); if (!stop) loop(); }, EVERY + Math.random() * 10_000); };
    const back = () => { if (Date.now() - last > EVERY / 2) void check(); };
    loop();
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", check);
    let close: (() => void) | undefined;
    if (realtime) void import("@supabase/supabase-js").then(({ createClient }) => {
      if (stop) return;
      const client = createClient(realtime.url, realtime.key, { auth: { persistSession: false } });
      const channel = client.channel("site_state", { config: { private: true } }).on("postgres_changes", { event: "UPDATE", schema: "public", table: "site_state" }, () => void check()).subscribe((state) => {
        if (state === "SUBSCRIBED") refusals = 0;
        else if (state === "CHANNEL_ERROR" && ++refusals >= 3) { close?.(); close = undefined; } // not let in: asking every minute does the work, without knocking for ever
      });
      close = () => { void client.removeChannel(channel); client.realtime.disconnect(); };
    });
    return () => { stop = true; clearTimeout(timer); document.removeEventListener("visibilitychange", back); window.removeEventListener("online", check); close?.(); };
  }, [router, live, preview, realtime]);
  return null;
}
export function ViewBeacon() {
  const path = useSitePath();
  const { theme, preview, pass } = useSite(), latest = useRef(pass);
  useEffect(() => { latest.current = pass; }, [pass]); // a new pass alone is not a new view
  useEffect(() => {
    if (preview || !latest.current || !pageAt(path)) return;
    // a beacon outlives the page that sent it, so moving on quickly does not cancel it
    const body = JSON.stringify({ path, theme, pass: latest.current });
    let sent = false; try { sent = navigator.sendBeacon?.("/api/view", new Blob([body], { type: "application/json" })) ?? false; } catch { /* not allowed here: the plain request below */ }
    if (!sent) void fetch("/api/view", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body }).catch(() => {});
  }, [path, theme, preview]);
  return null;
}
