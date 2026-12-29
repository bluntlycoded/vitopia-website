import "server-only";
import { asUser, type Row, type Sql } from "@/lib/database/client";
import { utcToIst } from "@/lib/time";
import type { Field, RefKind } from "./resources";
import type { FormValues } from "./schema";
import { SQL } from "@/lib/database/query";

export interface Option { value: string; label: string }
export type Options = Record<RefKind, Option[]>;
export interface MediaRow { id: string; url: string; alt: string; credit: string; width: number; height: number; bytes: number; rights_confirmed: boolean; created_at: string; uses: number }

export const loadOptions = (userId: string): Promise<Options> => asUser(userId, optionsWith);
export const optionsWith = async (sql: Sql): Promise<Options> => ({
  edition: await sql<Option>(SQL`select id as value, name as label from public.festival_editions order by year desc`),
  category: await sql<Option>(SQL`select id as value, name as label from public.event_categories order by sort`),
  event: await sql<Option>(SQL`select e.id as value, e.title || ' (' || f.year || ')' as label from public.events e join public.festival_editions f on f.id = e.edition_id order by f.year desc, e.title`),
  artist: await sql<Option>(SQL`select a.id as value, a.name || ' (' || f.year || ')' as label from public.artists a join public.festival_editions f on f.id = a.edition_id order by f.year desc, a.name`),
  contact: await sql<Option>(SQL`select c.id as value, c.name || ' (' || f.year || ')' as label from public.contacts c join public.festival_editions f on f.id = c.edition_id order by f.year desc, c.name`),
});
export const loadMedia = (userId: string) => asUser(userId, (sql) => sql<MediaRow>(SQL`select m.id, m.url, m.alt, m.credit, m.width, m.height, m.bytes, m.rights_confirmed, m.created_at,
  ((select count(*) from public.gallery where media_id = m.id) + (select count(*) from public.events where image_id = m.id) + (select count(*) from public.artists where image_id = m.id) + (select count(*) from public.teams where image_id = m.id)
  + (select count(*) from public.sponsors where logo_id = m.id) + (select count(*) from public.merchandise where image_id = m.id) + (select count(*) from public.festival_editions where cover_id = m.id) + (select count(*) from public.accommodation where image_id = m.id) + (select count(*) from public.shirt_designs where front_id = m.id or back_id = m.id or original_id = m.id))::int as uses from public.media m order by created_at desc`));
export const currentEdition = async (userId: string) => (await asUser(userId, (sql) => sql<{ id: string; name: string; year: number; starts_at: string | null; ends_at: string | null; dates_confirmed: boolean; dates_tentative: boolean }>(SQL`select e.id, e.name, e.year, e.starts_at, e.ends_at, e.dates_confirmed, e.dates_tentative from public.site_state s join public.festival_editions e on e.id = s.current_edition_id`)))[0] ?? null;

export function toForm(fields: Field[], row: Row): FormValues {
  return Object.fromEntries(fields.map((f) => { const v = row[f.name]; return [f.name, f.type === "bool" ? !!v : v == null ? "" : f.type === "datetime" ? utcToIst(new Date(v as string).toISOString()) : String(v)]; }));
}
