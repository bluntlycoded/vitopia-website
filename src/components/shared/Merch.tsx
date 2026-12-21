import type { CSSProperties } from "react";
import { mediaOf, type Site } from "@/lib/content/site";
import type { MerchItem } from "@/types/content";
import { Photo } from "./bits";
import { SiteLink } from "./SiteContext";

const STATE = { coming: "Coming soon", available: "Available now", sold_out: "Sold out" } as const;
/** One drawing per kind of thing, used until there is a photograph. */
const ART: Record<MerchItem["kind"], React.ReactNode> = {
  tshirt: <><path className="mk-1" d="M66 34 28 56 14 98 44 108 50 96V188H150V96l6 12 30-10L172 56 134 34Q100 62 66 34Z" /><path className="mk-2" d="M66 34Q100 62 134 34L126 30Q100 50 74 30Z" /></>,
  hoodie: <><path className="mk-1" d="M64 44 30 66 12 168 38 174 50 118V190H150V118l12 56 26-6L170 66 136 44Z" /><path className="mk-2" d="M64 46Q62 10 100 10T136 46Q118 72 100 72T64 46ZM66 134H134L144 168H56Z" /><path className="mk-3" d="M90 72V104M110 72V104" /></>,
  cap: <><path className="mk-1" d="M38 118Q36 50 100 48T162 118Z" /><path className="mk-2" d="M38 116Q100 94 162 116 196 124 192 138 130 122 34 128Z" /><circle className="mk-2" cx="100" cy="47" r="6" /></>,
  bag: <><path className="mk-1" d="M40 74H160L170 190H30Z" /><path className="mk-3" d="M70 92V58Q72 26 100 26T130 58V92" /></>,
  badge: <><circle className="mk-2" cx="100" cy="104" r="80" /><circle className="mk-1" cx="100" cy="104" r="68" /></>,
  poster: <><path className="mk-1" d="M40 18H160V186H40Z" /><path className="mk-2" d="M32 12H168V24H32ZM32 182H168V194H32Z" /></>,
  other: <><path className="mk-1" d="M28 76H172V182H28Z" /><path className="mk-2" d="M20 56H180V84H20ZM90 56H110V182H90Z" /><path className="mk-3" d="M100 54Q60 14 58 40T100 54Q140 14 142 40T100 54" /></>,
};
const Mark = ({ kind }: { kind: MerchItem["kind"] }) => <svg viewBox="0 0 200 206" className="merch-art" aria-hidden focusable="false">{ART[kind]}{kind !== "cap" && <g className="mk-4" transform="translate(100 124)">{Array.from({ length: 10 }, (_, i) => <path key={i} d="M0 -7Q7 -17 0 -27Q-7 -17 0 -7Z" transform={`rotate(${i * 36})`} />)}<circle r="4" /></g>}</svg>;

/** Everything released so far, each piece turning on its own lit stand. */
export function MerchShelf({ site, items }: { site: Site; items: MerchItem[] }) {
  return <ul className="merch">{items.map((m, i) => { const img = mediaOf(site, m.image_id); return <li key={m.id} data-state={m.availability} style={{ "--n": i % 4 } as CSSProperties}>
    <div className="merch-stand"><i aria-hidden /><div className="merch-piece">{img ? <Photo media={img} sizes="(max-width: 640px) 80vw, 320px" /> : <Mark kind={m.kind} />}</div></div>
    <h3>{m.name}</h3><p className="merch-price">{m.price_label && <b>{m.price_label}</b>}<span>{STATE[m.availability]}</span></p>{m.description && <p>{m.description}</p>}{m.sizes && <p>Sizes: {m.sizes}</p>}
    {m.availability === "available" && m.buy_url && <a className="btn" href={m.buy_url} target="_blank" rel="noopener">Order<span className="sr-only"> {m.name}, opens in a new tab</span></a>}</li>; })}</ul>;
}
/** Shown until something is released: a box that rattles and leaks light, and says nothing it does not know. */
export function MerchTeaser({ edition, link = false }: { edition?: string; link?: boolean }) {
  return <div className="merch-teaser"><div className="mbox" aria-hidden><div className="mbox-turn"><i className="mbox-glow" />{["f", "r", "b", "l"].map((s) => <i key={s} className={`mbox-s mbox-${s}`}><b>?</b></i>)}<div className="mbox-lid">{["t", "f", "r", "b", "l"].map((s) => <i key={s} className={`mbox-l mbox-l${s}`} />)}</div></div><i className="mbox-floor" /></div>
    <div><p className="lead">The {edition ? `${edition} ` : ""}merchandise is still sealed.</p><p>When the first piece is released, the lid comes off here.</p>{link && <SiteLink className="btn" href="/merchandise">Merchandise</SiteLink>}</div></div>;
}
