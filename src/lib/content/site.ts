import { file } from "@/lib/files";
import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { asPublic, asUser, type Sql } from "@/lib/database/client";
import { getUser } from "@/lib/auth/session";
import { backend } from "@/lib/env";
import { canView } from "@/lib/auth/permissions";
import { readThemeConfig, type ThemeConfig } from "@/lib/theme/config";
import { DEFAULT_THEME, isThemeSlug, type ThemeSlug } from "@/lib/theme/definitions";
import type { ContentBundle, Edition, FestEvent, Media } from "@/types/content";
import { resolveRegistration, type Registration } from "@/lib/registration";
import { MENU_PAGES } from "@/lib/navigation";
import { generalSchema, homepageSchema, menuSchema, type General, type Homepage } from "./settings";
import { eventsOnShow } from "./queries";
import { order, SQL, table } from "@/lib/database/query";

export interface SiteState { theme: ThemeSlug; config: unknown; themeVersion: number; contentVersion: number; currentEditionId: string | null; /** The public website is put away behind the coming soon screen. */ closed: boolean }

const STATE_SQL = SQL`select t.slug as theme, ts.config, s.theme_version::int as "themeVersion", s.content_version::int as "contentVersion", s.current_edition_id as "currentEditionId",
  coalesce((select m.value->>'on' = 'true' from public.site_settings m where m.key = 'maintenance'), false) as closed
  from public.site_state s join public.themes t on t.id = s.active_theme_id left join public.theme_settings ts on ts.theme_id = t.id`;

/** What the database says this moment. For the dashboard, which has to see its own change at once. */
export async function siteStateNow(): Promise<SiteState> {
  const [row] = await asPublic((sql) => sql<SiteState>(STATE_SQL));
  if (!row) throw new Error("site_state is empty. Load supabase/seed.sql.");
  return { ...row, theme: isThemeSlug(row.theme) ? row.theme : DEFAULT_THEME };
}
const known = globalThis as unknown as { __vitopiaState?: { at: number; state: SiteState } };
/** On AWS the database is small and a rush is large: one server asks at most every three seconds, and goes on with the last answer, for up to half an hour, while the database has no room. */
export const getSiteState = cache(async (): Promise<SiteState> => {
  if (backend() !== "aws") return siteStateNow();
  const had = known.__vitopiaState, age = had ? Date.now() - had.at : Infinity;
  if (had && age < 3000) return had.state;
  try { const state = await siteStateNow(); known.__vitopiaState = { at: Date.now(), state }; return state; }
  catch (e) { if (had && age < 1_800_000) return had.state; throw e; }
});

async function loadBundle(sql: Sql, preview: boolean): Promise<ContentBundle> {
  const visible = preview ? SQL`status in ('published','draft')` : SQL`status = 'published'`;
  const from = (name: string, by = "sort, id") => sql(SQL`select * from ${table(name)} where ${visible} order by ${order(by)}`);
  const staffArtists = SQL`select *, (is_revealed or coalesce(reveal_at <= now(), false)) as is_revealed_now from public.artists where ${visible} order by sort`;
  const [media, editions, categories, events, artists, schedule, sponsors, merch, gallery, team, contacts, announcements, faqs, stays, transport, registration, settings] = [
    await sql(SQL`select id, url, alt, credit, width, height from public.media`),
    await from("festival_editions", "year desc"),
    await from("event_categories"),
    await from("events"),
    preview ? (await sql<Record<string, unknown>>(staffArtists)).map((a) => ({ ...a, is_revealed: a.is_revealed_now })) : await sql(SQL`select * from public.public_artists order by sort`),
    preview ? await from("schedules", "starts_at, sort") : await sql(SQL`select * from public.public_schedules order by starts_at, sort`),
    await from("sponsors"), await from("merchandise"), await from("gallery"), await from("teams"), await from("contacts"), await from("announcements"), await from("faqs"),
    await from("accommodation"), await from("transportation"),
    await sql(SQL`select event_id, status, opens_at, closes_at, url, note from public.registration_settings`),
    await sql(SQL`select key, value from public.site_settings`),
  ];
  for (const m of media as unknown as { url: string }[]) m.url = file(m.url); // the pictures that came with the website
  return { media, editions, categories, events, artists, schedule, sponsors, merch, gallery, team, contacts, announcements, faqs, stays, transport, registration, settings } as unknown as ContentBundle;
}

// Content is cached per process and keyed by content_version, which database triggers bump on every edit.
// The short lifetime lets timed artist reveals through without an edit.
const memo = globalThis as unknown as { __vitopiaContent?: { version: number; at: number; data: Promise<ContentBundle> } };
const MAX_AGE = 30_000, AWS_AGE = 120_000;
function publicBundle(version: number): Promise<ContentBundle> {
  const hit = memo.__vitopiaContent;
  if (hit && hit.version === version && Date.now() - hit.at < (backend() === "aws" ? AWS_AGE : MAX_AGE)) return hit.data;
  // no room in the database: the content of a moment ago is better than an error page
  const data = asPublic((sql) => loadBundle(sql, false)).catch((e) => { if (hit && backend() === "aws") return hit.data; throw e; });
  data.catch(() => { memo.__vitopiaContent = undefined; });
  memo.__vitopiaContent = { version, at: Date.now(), data };
  return data;
}

export interface Site extends ContentBundle {
  theme: ThemeSlug; config: ThemeConfig; themeVersion: number; contentVersion: number;
  preview: boolean; base: string;
  general: General; homepage: Homepage;
  /** Addresses of the pages the menus leave out: see menus() in lib/navigation. */
  hiddenPages: string[];
  /** The edition being promoted. Its dates may not be known yet. */
  current: Edition | null;
  /** The edition whose programme is on show: the current one once it has events, else the most recent that does. */
  programme: Edition | null;
  live: boolean;
  liveMode: General["liveMode"];
  /** Under maintenance. Never in a preview, so that staff can look at the website while it is away. */
  closed: boolean;
}

export const getSite = cache(async (): Promise<Site> => {
  const requested = (await headers()).get("x-vitopia-preview");
  const state = await getSiteState();
  let bundle: ContentBundle, theme = state.theme, config = state.config, preview = false;
  if (isThemeSlug(requested)) {
    const user = await getUser();
    if (!canView(user?.role, "overview")) redirect("/"); // not to the sign-in page, whose address is private
    preview = true;
    theme = requested;
    [bundle, config] = await asUser(user!.id, async (sql) => {
      const [row] = await sql<{ config: unknown }>(SQL`select coalesce(ts.draft_config, ts.config) as config from public.theme_settings ts join public.themes t on t.id = ts.theme_id where t.slug = $1`, [requested]);
      return [await loadBundle(sql, true), row?.config] as const;
    });
  } else bundle = await publicBundle(state.contentVersion);

  const setting = (key: string) => bundle.settings.find((s) => s.key === key)?.value ?? {};
  const general = generalSchema.safeParse(setting("general")).data ?? generalSchema.parse({});
  const homepage = homepageSchema.safeParse(setting("homepage")).data ?? homepageSchema.parse({});
  const inMenus = menuSchema.safeParse(setting("menu")).data ?? menuSchema.parse({});
  const hiddenPages = MENU_PAGES.filter((p) => !inMenus[p.key]).map((p) => p.href);
  const current = bundle.editions.find((e) => e.id === state.currentEditionId) ?? bundle.editions[0] ?? null;
  const has = (e: Edition | null) => !!e && bundle.events.some((x) => x.edition_id === e.id);
  const programme = has(current) ? current : bundle.editions.find((e) => has(e)) ?? current;
  const now = Date.now();
  const during = !!current?.dates_confirmed && !!current.starts_at && now >= +new Date(current.starts_at) && now <= +new Date(current.ends_at ?? current.starts_at);
  const live = general.liveMode === "on" || (general.liveMode === "auto" && during);
  return { ...bundle, theme, config: readThemeConfig(config), themeVersion: state.themeVersion, contentVersion: state.contentVersion, preview, base: preview ? `/preview/${theme}` : "", general, homepage, hiddenPages, current, programme, live, liveMode: general.liveMode, closed: state.closed && !preview };
});

/* ---------- lookups shared by every theme ---------- */
export const mediaOf = (site: Site, id: string | null): Media | null => (id ? site.media.find((m) => m.id === id) ?? null : null);
export const categoryOf = (site: Site, e: FestEvent) => site.categories.find((c) => c.id === e.category_id)!;
export const editionOf = (site: Site, id: string) => site.editions.find((e) => e.id === id) ?? null;
export const contactOf = (site: Site, id: string | null) => (id ? site.contacts.find((c) => c.id === id) ?? null : null);

export function isPast(site: Site, editionId: string): boolean {
  const e = editionOf(site, editionId);
  if (!e) return true;
  if (e.ends_at && new Date(e.ends_at) < new Date()) return true;
  return !!site.current && e.year < site.current.year;
}
export function registrationFor(site: Site, event?: FestEvent): Registration {
  const global = site.registration.find((r) => r.event_id === null) ?? null;
  if (!event) return resolveRegistration({ global });
  return resolveRegistration({ global, event: site.registration.find((r) => r.event_id === event.id) ?? null, past: isPast(site, event.edition_id) });
}
export const programmeEvents = (site: Site) => eventsOnShow(site.events, site.categories, site.editions, site.current?.id);
