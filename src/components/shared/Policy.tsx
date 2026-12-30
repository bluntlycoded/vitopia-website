import type { ReactNode } from "react";
import "./policy.css";
/** The pieces of a privacy page that is read at a glance: the short answer first, then each thing that is kept with its why, who and how long. For the website's policy and the vote's. */
const ICONS = {
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z", noAds: "M4 10v4h4l8 5V5l-8 5H4Z M3 3l18 18", card: "M3 6h18v12H3Z M3 10h18 M4 3l16 18", mail: "M3 6h18v12H3Z M3 7l9 7 9-7",
  count: "M5 20v-6 M12 20V9 M19 20V4 M3 20h18", phone: "M7 2h10v20H7Z M11 18h2", person: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M4 21c0-5 4-7 8-7s8 2 8 7", list: "M9 6h12 M9 12h12 M9 18h12 M4 6h.01 M4 12h.01 M4 18h.01",
  key: "M8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M11 12l9-9 M16 7l3 3", clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M12 7v5l4 2", cookie: "M12 3a9 9 0 1 0 9 9 4 4 0 0 1-5-4 4 4 0 0 1-4-5Z M9 10h.01 M9 15h.01 M14 15h.01", trophy: "M7 4h10v5a5 5 0 0 1-10 0Z M7 6H3c0 4 2 5 4 5 M17 6h4c0 4-2 5-4 5 M12 14v4 M8 21h8",
  shirt: "M8 3 3 6l2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0Z", tick: "M4 12l5 6L20 5", shut: "M6 11h12v10H6Z M8 11V7a4 4 0 0 1 8 0v4",
};
type Icon = keyof typeof ICONS;
const Mark = ({ icon }: { icon: Icon }) => <svg className="po-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONS[icon]} /></svg>;

/** The whole policy in a few short answers. */
export const InShort = ({ points }: { points: { icon: Icon; title: string; text: string }[] }) => <ul className="po-short" role="list">{points.map((p) => <li key={p.title}><Mark icon={p.icon} /><b>{p.title}</b><span>{p.text}</span></li>)}</ul>;
/** One thing that is kept, and the three questions people ask about it. */
export const Kept = ({ items }: { items: { icon: Icon; what: string; more?: ReactNode; why: ReactNode; who: ReactNode; long: ReactNode }[] }) => <ul className="po-kept" role="list">{items.map((i) => <li key={i.what}>
  <Mark icon={i.icon} /><div><h3>{i.what}</h3>{i.more && <p>{i.more}</p>}</div><dl><div><dt>Why</dt><dd>{i.why}</dd></div><div><dt>Who can see it</dt><dd>{i.who}</dd></div><div><dt>For how long</dt><dd>{i.long}</dd></div></dl></li>)}</ul>;
/** Short lines with a name in front: the companies that help, or what never happens. */
export const Names = ({ rows }: { rows: [ReactNode, ReactNode][] }) => <dl className="po-names">{rows.map(([name, text], i) => <div key={i}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>;
