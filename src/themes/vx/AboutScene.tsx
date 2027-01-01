"use client";
import { useEffect } from "react";

/** The first line says which days, not how many: "19–21 Feb" over "February 2027, Friday to Sunday". It is read from the line's own date, so it follows the dashboard; a date written in another way leaves the line as it is. */
function dated(line: Element | null) {
  const [, from, to, month, year] = line?.querySelector("i")?.textContent?.trim().match(/^(\d{1,2})\s*[–-]\s*(\d{1,2}) ([A-Z][a-z]+) (\d{4})$/) ?? [];
  if (!line || !from || !to || !month || !year) return null;
  const day = (d: string) => new Date(`${d} ${month} ${year} 12:00`).toLocaleDateString("en-GB", { weekday: "long" }), own = line.cloneNode(true) as HTMLElement, b = own.querySelector("b")!;
  b.removeAttribute("data-to"); b.textContent = `${from}–${to}`; own.querySelector("span")!.textContent = month.slice(0, 3); own.querySelector("i")!.textContent = `${month} ${year}, ${day(from)} to ${day(to)}`;
  return own;
}

/**
 * "About VITopia" on phones, as a poster: every number as wide as the screen. It scrolls with the page like every other section.
 */
export function AboutScene() {
  useEffect(() => {
    const sec = document.getElementById("about"), rule = sec?.querySelector<HTMLElement>(".rule"), grid = sec?.querySelector<HTMLElement>(".agrid"), say = grid?.querySelector<HTMLElement>("p"), list = grid?.querySelector<HTMLElement>(".tally");
    if (!sec || !rule || !grid || !say || !list) return;
    const column = say.parentElement!, phone = matchMedia("(max-width: 760px) and (orientation: portrait)");
    const rows = [...list.children] as HTMLElement[], count = rows[0]?.firstElementChild ?? null, dates = dated(count), scene = document.createElement("div"), stage = document.createElement("div");
    scene.className = "ascene"; stage.className = "astage"; scene.append(stage);
    let measured = "";

    /** Each line as wide as the screen, measured with its last number, since the numbers count up. All are put in, measured together and taken out: one at a time, the browser works the whole page out anew for each, over a second on a slow phone. */
    const widths = () => { const probes = rows.map((row) => {
      const probe = row.firstElementChild!.cloneNode(true) as HTMLElement, n = probe.querySelector("b")!;
      if (n.dataset.to) n.textContent = Number(n.dataset.to).toLocaleString("en-IN") + (n.dataset.plus ?? "");
      probe.style.cssText = "position:absolute;visibility:hidden;width:max-content;--fit:100px"; probe.querySelector("i")?.remove(); row.append(probe); return probe;
    }), wide = list.clientWidth, full = probes.map((p) => { const w = p.getBoundingClientRect().width; return w ? (wide / w) * 99 : 32; }); probes.forEach((p) => p.remove()); return full; };
    /** All that its measures depend on; empty while the frame has no size yet. */
    const size0 = () => list.clientWidth && innerHeight ? [innerWidth, innerHeight, list.clientWidth, say.offsetHeight, rule.offsetHeight].join() : "";
    const fit = () => {
      if (!scene.isConnected || !size0()) { measured = ""; return; }
      const full = widths(); rows.forEach((r, i) => r.style.setProperty("--fit", `${full[i]!.toFixed(1)}px`));
      measured = size0();
    };

    const open = () => {
      if (scene.isConnected) return;
      stage.append(rule, say, list); sec.prepend(scene); if (dates) count!.replaceWith(dates);
    };
    const close = () => {
      if (!scene.isConnected) return;
      rows.forEach((r) => r.style.removeProperty("--fit"));
      if (dates) dates.replaceWith(count!); column.prepend(say); grid.append(list); scene.replaceWith(rule);
    };
    const set = () => { if (phone.matches) { open(); fit(); } else close(); };

    const off = new AbortController(), on = { signal: off.signal, passive: true };
    addEventListener("resize", set, on); phone.addEventListener("change", set, on);
    // the frame may get its size, and the fonts their letters, after this has started
    const seen = new ResizeObserver(() => { if (scene.isConnected && size0() !== measured) fit(); }); seen.observe(sec); document.fonts.addEventListener("loadingdone", fit, on);
    // while the section lies behind the floating buttons, at the bottom of the screen, they step aside (Home.tsx, Stage.tsx)
    const under = new IntersectionObserver(([e]) => sec.toggleAttribute("data-under", !!e?.isIntersecting), { root: document, rootMargin: "-75% 0px -64px 0px" /* only the menu bar over it: not behind the song yet */ }); under.observe(sec);
    set(); void document.fonts.ready.then(() => { if (!off.signal.aborted) fit(); });
    return () => { off.abort(); seen.disconnect(); under.disconnect(); sec.removeAttribute("data-under"); close(); };
  }, []);
  return null;
}
