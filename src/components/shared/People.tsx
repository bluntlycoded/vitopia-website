import { Mail, Phone } from "lucide-react";
import type { Contact } from "@/types/content";
import { SiteLink } from "./SiteContext";
export function ContactCard({ c }: { c: Contact }) {
  return <div className="contact"><b>{c.name}</b><span>{c.role}</span>{c.email && <a href={`mailto:${c.email}`}><Mail size={16} aria-hidden />{c.email}</a>}{c.phone && <a href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}><Phone size={16} aria-hidden />{c.phone}</a>}</div>;
}
export const CONVENOR_MAIL = "convenor.vitopia@vitap.ac.in";
/** Until a coordinator is listed: the convenor, so a page that says "write to the coordinator" never leaves the reader without an address. */
export const AskConvenor = () => <p>The coordinator will be listed here once confirmed. Until then, write to the convenor: <a href={`mailto:${CONVENOR_MAIL}`}>{CONVENOR_MAIL}</a>, or see <SiteLink href="/contact">Contact</SiteLink>.</p>;
/** Newest edition that has rows, so last year's names are never passed off as this year's. */
export function latestWith<T extends { edition_id: string }>(rows: T[], editions: { id: string; name: string }[]) {
  const e = editions.find((x) => rows.some((r) => r.edition_id === x.id));
  return { edition: e, rows: rows.filter((r) => r.edition_id === e?.id) };
}
export const groupBy = <T,>(rows: T[], key: (r: T) => string) => [...rows.reduce((m, r) => m.set(key(r), [...(m.get(key(r)) ?? []), r]), new Map<string, T[]>())];
