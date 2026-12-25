import type { FestEvent } from "@/types/content";

/** "Badminton Doubles (Women)" is Badminton, Doubles, Women. Events with the same name share a card, and the rest says which one it is. */
export function splitTitle(title: string): { name: string; which: string } {
  const [, base = title, tag = ""] = /^(.*?)(?:\s*\(([^()]*)\))?\s*$/.exec(title) ?? [];
  const [, name = base, kind = ""] = /^(.+?)\s+(singles|doubles|mixed doubles|(?:over |under )?\d[\d-]*\s?kg)$/i.exec(base) ?? [];
  return { name, which: [kind, tag].filter(Boolean).join(", ").replace(/^\w/, (x) => x.toUpperCase()) };
}
export interface EventCard { name: string; category: string; events: { event: FestEvent; which: string }[] }
/** One card for each name within a category, in the order the events come. */
export function toCards(events: FestEvent[]): EventCard[] {
  const cards = new Map<string, EventCard>();
  for (const event of events) {
    const { name, which } = splitTitle(event.title), key = `${event.category_id} ${name.toLowerCase()}`, card = cards.get(key) ?? { name, category: event.category_id, events: [] };
    card.events.push({ event, which }); cards.set(key, card);
  }
  return [...cards.values()];
}
/** What every event on a card has in common, or nothing when they differ. */
export const shared = <T,>(list: T[]): T | undefined => (list.every((x) => x === list[0]) ? list[0] : undefined);
