"use client";
import { useEffect } from "react";

const LIT = .3, FIRST = .34, STEP = .36, HOLD = .45; // in screens of scrolling: the sentence is lit, the first number, each next one, and a rest at the end

/** The first line says which days, not how many: "19–21 Feb" over "February 2027, Friday to Sunday". It is read from the line's own date, so it follows the dashboard; a date written in another way leaves the line as it is. */
function dated(line: Element | null) {
  const [, from, to, month, year] = line?.querySelector("i")?.textContent?.trim().match(/^(\d{1,2})\s*[–-]\s*(\d{1,2}) ([A-Z][a-z]+) (\d{4})$/) ?? [];
  if (!line || !from || !to || !month || !year) return null;
  const day = (d: string) => new Date(`${d} ${month} ${year} 12:00`).toLocaleDateString("en-GB", { weekday: "long" }), own = line.cloneNode(true) as HTMLElement, b = own.querySelector("b")!;
  b.removeAttribute("data-to"); b.textContent = `${from}–${to}`; own.querySelector("span")!.textContent = month.slice(0, 3); own.querySelector("i")!.textContent = `${month} ${year}, ${day(from)} to ${day(to)}`;
  return own;
}

/**
 * "About VITopia" on phones, as a poster: every number as wide as the screen. The section holds still while the page is scrolled:
 * its title and sentence stay, the words lighting up, and the numbers come up one by one and stack under them. It is the page's own scrolling, never taken over.
 * With reduced motion, or on a screen too short for all of it, the same poster stands still.
 */
export function AboutScene() {
  useEffect(() => {
    const sec = document.getElementById("about"), rule = sec?.querySelector<HTMLElement>(".rule"), grid = sec?.querySelector<HTMLElement>(".agrid"), say = grid?.querySelector<HTMLElement>("p"), list = grid?.querySelector<HTMLElement>(".tally");
    if (!sec || !rule || !grid || !say || !list) return;
    const column = say.parentElement!, words0 = say.innerHTML, phone = matchMedia("(max-width: 760px) and (orientation: portrait)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
    const rows = [...list.children] as HTMLElement[], count = rows[0]?.firstElementChild ?? null, dates = dated(count), scene = document.createElement("div"), stage = document.createElement("div");
    scene.className = "ascene"; stage.className = "astage"; scene.append(stage);
    let words: HTMLElement[] = [], pinned = false, top = 0, frame = 0, measured = "";

    const draw = () => {
      frame = 0; if (!pinned) { sec.removeAttribute("data-hold"); return; }
      const y = (top - scene.getBoundingClientRect().top) / innerHeight, lit = ((y + .3) / (LIT + .3)) * words.length, step = y < FIRST ? 0 : Math.floor((y - FIRST) / STEP) + 1;
      words.forEach((w, i) => w.style.setProperty("--on", String(Math.min(1, Math.max(0, lit - i)))));
      rows.forEach((r, i) => r.toggleAttribute("data-up", i < step));
      sec.toggleAttribute("data-hold", y > 0 && y < FIRST + STEP * (rows.length - 1) + HOLD);
    };
    const soon = () => { frame ||= requestAnimationFrame(draw); };

    /** Each line as wide as the screen, measured with its last number, since the numbers count up. */
    const widths = () => rows.map((row) => {
      const probe = row.firstElementChild!.cloneNode(true) as HTMLElement, n = probe.querySelector("b")!;
      if (n.dataset.to) n.textContent = Number(n.dataset.to).toLocaleString("en-IN") + (n.dataset.plus ?? "");
      probe.style.cssText = "position:absolute;visibility:hidden;width:max-content;--fit:100px"; probe.querySelector("i")?.remove(); row.append(probe);
      const w = probe.getBoundingClientRect().width; probe.remove(); return w ? (list.clientWidth / w) * 99 : 32;
    });
    /** All that its measures depend on; empty while the frame has no size yet. */
    const size0 = () => list.clientWidth && innerHeight ? [innerWidth, innerHeight, list.clientWidth, say.offsetHeight, rule.offsetHeight].join() : "";
    const fit = () => {
      if (!scene.isConnected || !size0()) { measured = ""; return; }
      const full = widths(), size = (cap: number) => rows.forEach((r, i) => r.style.setProperty("--fit", `${Math.min(full[i]!, cap).toFixed(1)}px`));
      size(Infinity); pinned = !calm.matches; sec.toggleAttribute("data-pin", pinned); scene.style.height = stage.style.height = "";
      if (pinned) {
        const room = stage.getBoundingClientRect().bottom - say.getBoundingClientRect().bottom - parseFloat(getComputedStyle(say).marginBottom);
        for (let cap = Math.max(...full); list.offsetHeight > room && cap > 30; cap *= .92) size(cap);
        if (list.offsetHeight > room) { pinned = false; sec.removeAttribute("data-pin"); size(Infinity); }
        else {
          // on a tall phone it ends below its last line, not at the foot of the screen, so the buttons follow at once
          stage.style.height = `${Math.min(stage.offsetHeight, Math.ceil(list.getBoundingClientRect().bottom - stage.getBoundingClientRect().top) + 4)}px`;
          top = parseFloat(getComputedStyle(stage).top) || 0; scene.style.height = `${Math.round(stage.offsetHeight + innerHeight * (FIRST + STEP * (rows.length - 1) + HOLD))}px`;
        }
      }
      measured = size0(); draw();
    };

    const open = () => {
      if (scene.isConnected) return;
      stage.append(rule, say, list); sec.prepend(scene); if (dates) count!.replaceWith(dates);
      const texts: Text[] = [], walk = document.createTreeWalker(say, NodeFilter.SHOW_TEXT); while (walk.nextNode()) texts.push(walk.currentNode as Text);
      words = texts.flatMap((t) => { const made: HTMLElement[] = []; t.replaceWith(...t.data.split(/(\s+)/).filter(Boolean).map((s) => { if (!s.trim()) return s; const w = document.createElement("span"); w.className = "aw"; w.textContent = s; made.push(w); return w; })); return made; });
      fit();
    };
    const close = () => {
      if (!scene.isConnected) return;
      pinned = false; sec.removeAttribute("data-pin"); sec.removeAttribute("data-hold"); rows.forEach((r) => { r.removeAttribute("data-up"); r.style.removeProperty("--fit"); });
      if (dates) dates.replaceWith(count!); say.innerHTML = words0; column.prepend(say); grid.append(list); scene.replaceWith(rule); scene.style.height = stage.style.height = "";
    };
    const set = () => { if (phone.matches) { open(); fit(); } else close(); };
    // a number reached with the keyboard is brought up first
    const reach = (e: FocusEvent) => { const i = rows.findIndex((r) => r.contains(e.target as Node)); if (pinned && i >= 0 && !rows[i]!.hasAttribute("data-up")) window.scrollTo({ top: scrollY + scene.getBoundingClientRect().top - top + innerHeight * (FIRST + STEP * (i + .5)), behavior: "instant" }); };

    const off = new AbortController(), on = { signal: off.signal, passive: true };
    addEventListener("scroll", soon, on); addEventListener("resize", set, on); phone.addEventListener("change", set, on); calm.addEventListener("change", set, on); list.addEventListener("focusin", reach, on);
    // the frame may get its size, and the fonts their letters, after this has started
    const seen = new ResizeObserver(() => { if (scene.isConnected && size0() !== measured) fit(); }); seen.observe(sec); document.fonts.addEventListener("loadingdone", fit, on);
    set(); void document.fonts.ready.then(() => { if (!off.signal.aborted) fit(); });
    return () => { off.abort(); seen.disconnect(); cancelAnimationFrame(frame); close(); };
  }, []);
  return null;
}
