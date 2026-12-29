import "server-only";
import { cache } from "react";
import { asPublic, asUser } from "@/lib/database/client";
import { SQL } from "@/lib/database/query";

export type IdStatus = "not_checked" | "checked" | "rejected";
export type EntryStatus = "forming" | "submitted" | "confirmed" | "rejected" | "cancelled" | "withdrawn";
export interface OpenSport { id: string; slug: string; title: string; division: "men" | "women"; min: number; max: number; fee: string; dates: string }
export interface Campus { id: string; name: string }
export interface Member { full_name: string; phone: string; date_of_birth: string; gender: "male" | "female" | "other"; side: "men" | "women"; campus_id: string; campus: string; college_number: string; guardian_name: string; guardian_phone: string; id_status: IdStatus; id_note: string; digilocker_at: string | null }
export interface MyEntry { id: string; event_id: string; sport: string; name: string; campus: string; status: EntryStatus; note: string; state: "invited" | "joined"; captain: boolean; code: string | null; payment_ref: string; min: number | null; max: number | null; players: { id: string; name: string; captain: boolean; state: "invited" | "joined"; id_status: IdStatus }[]; ticket: { code: string; status: "valid" | "used"; used_at: string | null } | null }

/** The sports taking entries now. Closed also covers a database that does not have the sports tables yet. */
export const sportsRegistration = cache(async (): Promise<{ open: boolean; sports: OpenSport[]; campuses: Campus[] }> => {
  try {
    return await asPublic(async (sql) => {
      const [s] = await sql<{ is_open: boolean }>(SQL`select is_open from public.sports_registration`);
      if (!s?.is_open) return { open: false, sports: [], campuses: [] };
      return { open: true,
        sports: await sql<OpenSport>(SQL`select e.id, e.slug, e.title, e.division, s.min_players as min, s.max_players as max, e.fee_label as fee, e.date_label as dates
          from public.sport_settings s join public.events e on e.id = s.event_id where s.is_open and e.edition_id = (select current_edition_id from public.site_state) order by e.sort, e.title`),
        campuses: await sql<Campus>(SQL`select id, name from public.campuses order by name`) };
    });
  } catch (e) {
    if ((e as { code?: string }).code === "42P01") return { open: false, sports: [], campuses: [] };
    throw e;
  }
});
export const mySports = async (userId: string) => (await asUser(userId, (sql) => sql<{ s: { member: Member | null; entries: MyEntry[] } }>(SQL`select app.my_sports() as s`)))[0]!.s;
export const squad = (min: number, max: number) => (max === 1 ? "Solo" : min === max ? `${min} players` : `${min} to ${max} players`);
export const currentName = cache(async () => (await asPublic((sql) => sql<{ name: string }>(SQL`select e.name from public.festival_editions e where e.id = (select current_edition_id from public.site_state)`)))[0]?.name ?? "VITopia");
