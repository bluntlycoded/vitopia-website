import { Fragment, type ReactNode } from "react";

/** An event title whose number stays with its unit: "85 kg" and "100 m" are never split between two lines. (The heading font has no non-breaking space, so a span does it.) */
export const eventTitle = (title: string): ReactNode => title.split(/(\S*\d (?:kg|km|m)\b)/).map((s, i) => <Fragment key={i}>{i % 2 ? <span className="nobr">{s}</span> : whole(s)}</Fragment>);
const JOINED = /([^\s\u2013-]+(?:[\u2013-][^\s\u2013-]+)+)/;
/** Keeps words such as VIT-AP, MH-7, line-up and Salim–Sulaiman whole at the end of a line. Web addresses and very long words may still break. A single word by itself is left alone: it breaks only where it does not fit at all. It is one span, so a row of icon and words stays a row. */
export const whole = (text: ReactNode): ReactNode => (typeof text === "string" && /\s/.test(text.trim()) && JOINED.test(text) ? <span className="kept">{text.split(JOINED).map((s, i) => (i % 2 && s.length < 24 && !/@|\/\//.test(s) ? <span key={i} className="nobr">{s}</span> : s))}</span> : text);
