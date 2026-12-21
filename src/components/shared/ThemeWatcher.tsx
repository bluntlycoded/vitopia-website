"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useSite, useSitePath } from "./SiteContext";

const EVERY = 15_000;
/**
 * Keeps open tabs in step with the live theme. Supabase Realtime gives the instant signal when configured;
 * polling, tab focus and reconnection cover everything else. The database stays the only source of truth.
 */
export function ThemeWatcher() {
  const router = useRouter();
  const { version, content, live, preview, realtime } = useSite();
  const seen = useRef({ version, content });
  useEffect(() => { seen.current = { version, content }; }, [version, content]);

  useEffect(() => {
    if (preview) return;
    let stop = false, busy = false, timer = 0;
    const check = async () => {
      if (stop || busy || document.hidden) return;
      busy = true;
      try {
        const r = await fetch("/api/theme-state", { cache: "no-store" });
        if (!r.ok) return;
        const s = (await r.json()) as { version: number; content: number };
        // Programme edits only need to reach open tabs while the festival is live.
        if (s.version !== seen.current.version || (live && s.content !== seen.current.content)) router.refresh();
      } catch { /* offline: the "online" listener retries */ } finally { busy = false; }
    };
    const loop = () => { timer = window.setTimeout(async () => { await check(); if (!stop) loop(); }, EVERY + Math.random() * 3000); };
    loop();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    let close: (() => void) | undefined;
    if (realtime) void import("@supabase/supabase-js").then(({ createClient }) => {
      if (stop) return;
      const client = createClient(realtime.url, realtime.key, { auth: { persistSession: false } });
      const channel = client.channel("site_state").on("postgres_changes", { event: "UPDATE", schema: "public", table: "site_state" }, () => void check()).subscribe();
      close = () => void client.removeChannel(channel);
    });
    return () => { stop = true; clearTimeout(timer); document.removeEventListener("visibilitychange", check); window.removeEventListener("online", check); close?.(); };
  }, [router, live, preview, realtime]);
  return null;
}
export function ViewBeacon() {
  const path = useSitePath();
  const { theme, preview } = useSite();
  useEffect(() => {
    if (preview) return;
    void fetch("/api/view", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path, theme }) }).catch(() => {});
  }, [path, theme, preview]);
  return null;
}
