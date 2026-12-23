/** The home page's markup cut into its top-level elements, each with React props, so each can sit straight inside <main>. */
export type Part = { tag: string; props: Record<string, unknown>; html: string };

const VOID = new Set(["area", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const TAG = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>/g;
const REACT: Record<string, string> = { class: "className", tabindex: "tabIndex", for: "htmlFor" };

const props = (s: string) => Object.fromEntries([...s.matchAll(/([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)].map(([, k, a, b, c]) => {
  const text = (a ?? b ?? c ?? "").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
  if (k === "style") return ["style", Object.fromEntries(text.split(";").filter((d) => d.trim()).map((d) => {
    const i = d.indexOf(":"), n = d.slice(0, i).trim();
    return [n.startsWith("--") ? n : n.replace(/-([a-z])/g, (_, x: string) => x.toUpperCase()), d.slice(i + 1).trim()];
  }))];
  return [REACT[k!] ?? k!, text];
}));

export function split(html: string): Part[] {
  const parts: (Part & { start: number; end: number })[] = [];
  let depth = 0, open: { tag: string; attrs: string; start: number; inner: number } | null = null;
  for (const m of html.matchAll(TAG)) {
    if (m[0].startsWith("<!--")) continue;
    const [all, close, tag, attrs = ""] = m, name = tag!.toLowerCase();
    if (VOID.has(name) || m[4]) { if (!depth) throw new Error(`home page: a lone <${name}> at the top`); continue; }
    if (!close) { if (!depth) open = { tag: name, attrs, start: m.index, inner: m.index + all.length }; depth++; }
    else if (--depth === 0 && open) parts.push({ tag: open.tag, props: props(open.attrs), html: html.slice(open.inner, m.index), start: open.start, end: m.index + all.length });
  }
  if (depth) throw new Error("home page: unbalanced markup");
  return parts.map(({ tag, props: p, html: h }) => ({ tag, props: p, html: h }));
}
/** Words that may not be cut at the end of a line: "VIT-AP" and "59-64 kg" stay whole, and an e-mail address breaks only after its @. */
const whole = (s: string) => `<span class="vx-nb">${s}</span>`;
export const keepWhole = (html: string) => html
  .replace(/<(p|address|dd|i)\b[^>]*>[\s\S]*?<\/\1>/g, (block) => block.replace(/>[^<]*VIT-AP[^<]*/g, (t) => t.replace(/VIT-AP/g, whole)))
  .replace(/<li>[^<]*\d kg\b[^<]*/g, (t) => t.replace(/\S*\d kg\b/g, whole))
  .replace(/>([^<>@\s]+)@([^<>@\s]+)</g, ">$1@<wbr>$2<");
export const hasClass = (p: Part, c: string) => ` ${String(p.props.className ?? "")} `.includes(` ${c} `);
