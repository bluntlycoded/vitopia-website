/**
 * SQL that this code wrote itself. The database client runs nothing else: a plain string is refused, by the compiler and again while running.
 * So a value from outside cannot become part of a statement. It can only be bound: sql(SQL`select 1 from public.media where id = $1`, [id]).
 * Where a statement has to name a table or a column, table(), column(), columns() and order() let through known names and nothing else.
 */
// kept for the whole server: the pages and the actions are built apart, each with a copy of this file, and share one connection
const shared = globalThis as unknown as { __vitopiaSql?: WeakMap<Query, string> }, ours = (shared.__vitopiaSql ??= new WeakMap<Query, string>());
export class Query { private readonly sql = true; toString(): string { return textOf(this); } }
const make = (text: string): Query => { const q = new Query(); ours.set(q, text); return q; };
/** The statement's text. Throws for anything that SQL`` did not make. */
export function textOf(q: Query): string {
  const text = ours.get(q);
  if (text === undefined) throw new Error("Refused: this is not a statement of our own. Write it as SQL`...` and bind the values.");
  return text;
}
/** Only for templates in the source code. Whatever stands in ${ } has to be a piece of SQL made here too. */
export function SQL(parts: TemplateStringsArray, ...more: Query[]): Query {
  if (!Array.isArray(parts) || !Array.isArray(parts.raw) || !Object.isFrozen(parts) || more.length !== parts.length - 1) throw new Error("SQL is for templates only");
  return make(parts.reduce((all, part, i) => all + part + (i < more.length ? textOf(more[i]!) : ""), ""));
}
export const EMPTY = make("");
/** Several pieces with ", " or another fixed separator between them. */
export const join = (all: Query[], by: Query = SQL`, `): Query => make(all.map(textOf).join(textOf(by)));
/** $1, $2 and so on, for as many values as there are. */
export const places = (n: number, from = 1): Query => make(Array.from({ length: n }, (_x, i) => `$${from + i}`).join(", "));
/** $n on its own. */
export const place = (n: number): Query => { if (!Number.isInteger(n) || n < 1) throw new Error("Unknown place"); return make(`$${n}`); };

const NAME = /^[a-z][a-z0-9_]{0,62}$/;
/** Every table and view that a statement may name by a variable. */
const TABLES: ReadonlySet<string> = new Set(["accommodation", "announcements", "artists", "contacts", "event_categories", "events", "faqs", "festival_editions", "gallery", "merchandise", "public_artists", "public_schedules", "radio_updates", "registration_settings", "schedules", "sponsors", "teams", "transportation", "campuses", "public_events", "theme_settings", "themes", "media", "shirt_designs"]);
export function table(name: string): Query { if (!TABLES.has(name)) throw new Error("Unknown table"); return make(`public.${name}`); }
/** A column. The name is checked and then quoted, so it stays a name whatever it says; the database refuses one it does not have. */
export function column(name: string): Query { if (!NAME.test(name)) throw new Error("Unknown column"); return make(`"${name}"`); }
export const columns = (names: readonly string[]): Query => join(names.map(column));
const YEAR = "(select f.year from public.festival_editions f where f.id = edition_id) desc"; // the one order that is not a column
/** "sort, name desc nulls last": columns with a direction, as written in our own definitions. */
export function order(text: string): Query {
  return make(text.split(",").map((one) => { if (one.trim() === YEAR) return one; const m = /^\s*([a-z][a-z0-9_]{0,62})(\s+(?:asc|desc))?(\s+nulls\s+(?:first|last))?\s*$/.exec(one); if (!m) throw new Error("Unknown order"); return `"${m[1]}"${m[2] ?? ""}${m[3] ?? ""}`; }).join(", "));
}
