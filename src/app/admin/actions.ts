"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorise, ForbiddenError, getUser } from "@/lib/auth/session";
import { endSession, organiserSignIn } from "@/lib/auth/sign-in";
import { isOrganiser, ROLES } from "@/lib/auth/permissions";
import { rateLimit } from "@/lib/auth/rate-limit";
import { asUser } from "@/lib/database/client";
import { backend } from "@/lib/env";
import { SETTINGS } from "@/lib/content/settings";
import { contrast, resolveColors, themeConfigSchema } from "@/lib/theme/config";
import { isThemeSlug } from "@/lib/theme/definitions";
import { RESOURCES, resource, resourceByTable } from "@/lib/admin/resources";
import { registrationSchema, schemaFor, type FormValues } from "@/lib/admin/schema";
import { istToUtc } from "@/lib/time";
import { storeImage, removeImage } from "@/lib/admin/storage";
import { googleUserId } from "@/lib/auth/google-session";
import { isKind, type Kind } from "@/lib/vote/kinds";

export interface Result { ok: boolean; message: string; fields?: Record<string, string>; id?: string; secret?: string }
const good = (message: string, more: Partial<Result> = {}): Result => ({ ok: true, message, ...more });
const bad = (message: string, fields?: Record<string, string>): Result => ({ ok: false, message, fields });
const invalid = (e: z.ZodError) => bad("Some fields need attention.", Object.fromEntries(e.issues.map((i) => [String(i.path[0] ?? ""), i.message]).reverse()));

/** Turns database errors into sentences. Anything unexpected is logged and stays generic. */
async function run(fn: () => Promise<Result>): Promise<Result> {
  try { const r = await fn(); if (r.ok) revalidatePath("/", "layout"); return r; }
  catch (e) {
    if (e instanceof ForbiddenError) return bad(e.message);
    const { code, message = "" } = e as { code?: string; message?: string };
    if (code === "42501") return bad("Your role does not allow this change.");
    if (code === "23505") return bad(message.includes("year") ? "There is already an edition for that year." : "Something else already uses that web address.", message.includes("slug") ? { slug: "Already in use" } : undefined);
    if (code === "23503" || code === "23001") return bad("Other records still use this one. Archive it instead, or remove those first.");
    if (code === "22023") return bad(message);
    if (code === "23514") return bad("The database rejected one of those values. Check the dates and links.");
    console.error(e);
    return bad("That did not save. Try again.");
  }
}
const id = z.uuid();

/* ---------- sign in ---------- */
export async function signIn(_: Result | null, form: FormData): Promise<Result> {
  const wrong = await organiserSignIn(form);
  if (wrong) return bad(wrong);
  redirect("/vitapadmins");
}
export async function signOut() { await endSession(); redirect("/vitapadmins/login"); }
export async function setPassword(_: Result | null, form: FormData): Promise<Result> {
  const user = await getUser();
  if (!user) return bad("Your link has expired. Ask a Super Admin for a new invitation.");
  if (await googleUserId()) return bad("You signed in with Google, so there is no password to choose. To change a password, sign in with it first.");
  const password = String(form.get("password") ?? "");
  if (password.length < 12 || password.length > 200) return bad("Use at least 12 characters.");
  if (password !== form.get("again")) return bad("The two passwords are different.");
  if (backend() === "local") await (await import("@/lib/auth/local")).localSetPassword(user.id, password);
  else { const { supabaseServer } = await import("@/lib/auth/supabase"); const { error } = await (await supabaseServer()).auth.updateUser({ password }); if (error) return bad(error.message); }
  return good("Password changed.");
}

/* ---------- content records ---------- */
export async function saveRecord(key: string, recordId: string | null, values: FormValues, seen: string | null): Promise<Result> {
  return run(async () => {
    const r = resource(key);
    if (!r) return bad("Unknown content type.");
    const user = await authorise(r.area);
    const p = schemaFor(r.fields).safeParse(values);
    if (!p.success) return invalid(p.error);
    const names = r.fields.map((f) => f.name), params = names.map((n) => (p.data as Record<string, unknown>)[n]); // column names come from our own definitions, never from the request
    return asUser(user.id, async (sql) => {
      if (!recordId) {
        const [row] = await sql<{ id: string }>(`insert into public.${r.table} (${names.join(", ")}) values (${names.map((_n, i) => `$${i + 1}`).join(", ")}) returning id`, params);
        return good(`Added the ${r.one}.`, { id: row!.id });
      }
      const [row] = await sql<{ updated_at: string }>(`select updated_at from public.${r.table} where id = $1 for update`, [id.parse(recordId)]);
      if (!row) return bad("This record no longer exists.");
      if (seen && new Date(row.updated_at).toISOString() !== seen) return bad("Someone else changed this while you were editing. Reload the page to see their version.");
      await sql(`update public.${r.table} set ${names.map((n, i) => `${n} = $${i + 2}`).join(", ")} where id = $1`, [recordId, ...params]);
      return good("Saved.", { id: recordId });
    });
  });
}
export async function deleteRecord(key: string, recordId: string): Promise<Result> {
  return run(async () => {
    const r = resource(key);
    if (!r) return bad("Unknown content type.");
    const user = await authorise(r.area);
    const gone = await asUser(user.id, (sql) => sql(`delete from public.${r.table} where id = $1 returning id`, [id.parse(recordId)]));
    return gone.length ? good(`Deleted the ${r.one}. ${r.undo ?? "You can bring it back from Publishing."}`) : bad("This record no longer exists.");
  });
}
export async function setStatus(table: string, recordId: string, status: "draft" | "published" | "archived"): Promise<Result> {
  return run(async () => {
    const r = resourceByTable(table);
    if (!r) return bad("Unknown content type.");
    const user = await authorise(r.area);
    const s = z.enum(["draft", "published", "archived"]).parse(status);
    const rows = await asUser(user.id, (sql) => sql(`update public.${r.table} set status = $2 where id = $1 returning id`, [id.parse(recordId), s]));
    return rows.length ? good({ draft: "Moved back to drafts.", published: "Published.", archived: "Archived." }[s]) : bad("This record no longer exists.");
  });
}
export async function restoreRevision(revisionId: string): Promise<Result> {
  return run(async () => {
    const user = await getUser();
    if (!user || !isOrganiser(user.role)) throw new ForbiddenError();
    const [rev] = await asUser(user.id, (sql) => sql<{ entity: string; snapshot: unknown }>("select entity, snapshot from public.content_revisions where id = $1", [id.parse(revisionId)]));
    const r = rev && RESOURCES.find((x) => x.table === rev.entity);
    if (!r) return bad("That version cannot be restored here.");
    await authorise(r.area);
    const cols = ["id", ...r.fields.map((f) => f.name)];
    await asUser(user.id, (sql) => sql(`insert into public.${r.table} (${cols.join(", ")}) select ${cols.map((c) => `s.${c}`).join(", ")} from jsonb_populate_record(null::public.${r.table}, $1::text::jsonb) s
      on conflict (id) do update set ${cols.slice(1).map((c) => `${c} = excluded.${c}`).join(", ")}`, [JSON.stringify(rev.snapshot)]));
    return good("Restored that version.");
  });
}
export async function makeCurrent(editionId: string): Promise<Result> {
  return run(async () => { const user = await authorise("editions"); await asUser(user.id, (sql) => sql("select app.set_current_edition($1)", [id.parse(editionId)])); return good("The site now promotes this edition."); });
}

/* ---------- settings and registration ---------- */
export async function saveSetting(key: "homepage" | "general", values: FormValues): Promise<Result> {
  return run(async () => {
    if (!Object.hasOwn(SETTINGS, key)) return bad("Unknown setting.");
    const user = await authorise(key === "homepage" ? "homepage" : "settings");
    const p = SETTINGS[key].safeParse(values);
    if (!p.success) return invalid(p.error);
    await asUser(user.id, (sql) => sql("insert into public.site_settings(key, value) values ($1, $2::text::jsonb) on conflict (key) do update set value = excluded.value", [key, JSON.stringify(p.data)]));
    return good("Saved. The website is up to date.");
  });
}
export async function saveRegistration(eventId: string | null, values: FormValues): Promise<Result> {
  return run(async () => {
    const user = await authorise("registration");
    const p = registrationSchema.safeParse(values);
    if (!p.success) return invalid(p.error);
    const v = p.data as Record<string, unknown>, params = [eventId && id.parse(eventId), v.status, v.url, v.opens_at, v.closes_at, v.note];
    await asUser(user.id, async (sql) => {
      const done = await sql("update public.registration_settings set status = $2, url = $3, opens_at = $4, closes_at = $5, note = $6 where event_id is not distinct from $1::uuid returning id", params);
      if (!done.length) await sql("insert into public.registration_settings(event_id, status, url, opens_at, closes_at, note) values ($1::uuid,$2,$3,$4,$5,$6)", params);
    });
    return good("Registration updated.");
  });
}

/* ---------- media ---------- */
export async function uploadMedia(form: FormData): Promise<Result> {
  return run(async () => {
    const user = await getUser();
    if (!user || !isOrganiser(user.role)) throw new ForbiddenError();
    if (!rateLimit(`upload:${user.id}`, 60, 10 * 60_000)) return bad("That is a lot of uploads. Wait a few minutes.");
    const meta = z.object({ alt: z.string().trim().min(3, "Describe the picture for people who cannot see it").max(300), credit: z.string().trim().max(120), rights: z.literal("on", "Confirm that we may use this picture") }).safeParse({ alt: form.get("alt") ?? "", credit: form.get("credit") ?? "", rights: form.get("rights") });
    if (!meta.success) return invalid(meta.error);
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) return bad("Choose a picture.", { file: "Choose a picture" });
    const saved = await storeImage(file, randomUUID());
    if ("error" in saved) return bad(saved.error, { file: saved.error });
    try {
      const [row] = await asUser(user.id, (sql) => sql<{ id: string }>("insert into public.media(path, url, alt, credit, mime, width, height, bytes, rights_confirmed, uploaded_by) values ($1,$2,$3,$4,'image/webp',$5,$6,$7,true,$8) returning id", [saved.path, saved.url, meta.data.alt, meta.data.credit, saved.width, saved.height, saved.bytes, user.id]));
      return good("Uploaded.", { id: row!.id });
    } catch (e) { await removeImage(saved.path).catch(() => {}); throw e; }
  });
}
export async function editMedia(mediaId: string, alt: string, credit: string): Promise<Result> {
  return run(async () => {
    const user = await authorise("media");
    const p = z.object({ alt: z.string().trim().min(3, "Describe the picture").max(300), credit: z.string().trim().max(120) }).safeParse({ alt, credit });
    if (!p.success) return invalid(p.error);
    await asUser(user.id, (sql) => sql("update public.media set alt = $2, credit = $3 where id = $1", [id.parse(mediaId), p.data.alt, p.data.credit]));
    return good("Saved.");
  });
}
export async function deleteMedia(mediaId: string): Promise<Result> {
  return run(async () => {
    const user = await authorise("media");
    const [row] = await asUser(user.id, (sql) => sql<{ path: string }>("delete from public.media where id = $1 returning path", [id.parse(mediaId)]));
    if (!row) return bad("This picture no longer exists.");
    await removeImage(row.path);
    return good("Deleted the picture.");
  });
}

/* ---------- themes: the database functions check for Super Admin again ---------- */
async function theme(fn: string, args: unknown[], message: string): Promise<Result> {
  return run(async () => { const user = await authorise("themes"); await asUser(user.id, (sql) => sql(`select app.${fn}(${args.map((_a, i) => `$${i + 1}`).join(", ")})`, args)); return good(message); });
}
const THEME_ERROR = bad("Unknown theme.");
export async function activateTheme(slug: string) { return isThemeSlug(slug) ? theme("activate_theme", [slug], "Every visitor now gets this theme.") : THEME_ERROR; }
export async function restorePreviousTheme() { return theme("restore_previous_theme", [], "The previous theme is back."); }
export async function resetTheme(slug: string) { return isThemeSlug(slug) ? theme("reset_theme_config", [slug], "Back to the original settings.") : THEME_ERROR; }
export async function restoreThemeConfig(historyId: string) { return z.uuid().safeParse(historyId).success ? theme("restore_theme_config", [historyId], "Restored those settings.") : bad("Unknown history entry."); }
export async function saveThemeConfig(slug: string, config: unknown, publish: boolean): Promise<Result> {
  return run(async () => {
    if (!isThemeSlug(slug)) return THEME_ERROR;
    const user = await authorise("themes");
    const p = themeConfigSchema.safeParse(config);
    if (!p.success) return bad(p.error.issues[0]?.message ?? "Check the settings.");
    const c = resolveColors(slug, p.data);
    if (publish && contrast(c.ink, c.bg) < 4.5) return bad("The text is too hard to read on that background. Pick colours with more contrast, then publish.");
    await asUser(user.id, async (sql) => {
      await sql("select app.save_theme_draft($1, $2::text::jsonb)", [slug, JSON.stringify(p.data)]);
      if (publish) await sql("select app.publish_theme_draft($1)", [slug]);
    });
    return good(publish ? "Published these settings." : "Saved the draft. Visitors do not see it yet.");
  });
}

/* ---------- sports registration: the database functions check the sport and the role again ---------- */
async function sports(area: "entries" | "registration" | "users", fn: string, args: unknown[], message: string): Promise<Result> {
  return run(async () => { const user = await authorise(area); await asUser(user.id, (sql) => sql(`select app.${fn}`, args)); return good(message); });
}
/* ---------- T-shirt vote and hoodie vote: every action says which of the two it is for ---------- */
const NO_VOTE = bad("Choose the T-shirt vote or the hoodie vote.");
export async function openShirtVote(kind: Kind, open: boolean) { return isKind(kind) ? sports("users", "open_shirt_poll($1, $2)", [open === true, kind], open ? "Voting is open." : "Voting is closed.") : NO_VOTE; }
export async function publishShirtResults(kind: Kind, show: boolean) { return !isKind(kind) ? NO_VOTE : sports("users", "show_shirt_results($1, $2)", [show === true, kind], show ? "Everyone who signs in can see the results now." : "The results are hidden again."); }
export async function newShirtRound(kind: Kind, title: string) { const t = z.string().trim().min(1).max(80).safeParse(title); return !isKind(kind) ? NO_VOTE : t.success ? sports("users", "new_shirt_round($1, $2)", [t.data, kind], "New round ready. It starts closed, with no votes.") : bad("Give the round a name."); }
export async function deleteShirtVote(poll: string, email: string) { return z.uuid().safeParse(poll).success && email ? sports("users", "delete_shirt_vote($1, $2)", [poll, String(email)], `The vote of ${email} is deleted.`) : bad("Choose a vote from the list."); }
/** Searches by email. An action, not a link, so nobody's address ends up in a web address or a server log. */
export async function findShirtVoters(poll: string, search: string, page: number) {
  const user = await authorise("users"), q = z.object({ poll: z.uuid(), search: z.string().max(120), page: z.number().int().min(0).max(100_000) }).parse({ poll, search, page });
  return asUser(user.id, async (sql) => (await sql<{ email: string; voted_at: string }>("select * from app.shirt_voter_list($1, $2, $3)", [q.poll, q.search, q.page])).map((r) => ({ email: r.email, at: new Date(r.voted_at).toISOString() })));
}
export async function shareShirtCounts(kind: Kind, roles: string[]) { const r = z.array(z.enum(["event_admin", "media_admin", "content_admin"])).max(3).safeParse(roles); return !isKind(kind) ? NO_VOTE : r.success ? sports("users", "share_shirt_counts($1::text::text[], $2)", [`{${r.data.join(",")}}`, kind], "Saved who can see the results.") : bad("Choose from the listed roles."); }
export async function saveShirtVote(kind: Kind, v: { title: string; opens: string; closes: string; ranked: boolean }) {
  const t = z.string().trim().min(1).max(80).safeParse(v.title), opens = v.opens ? istToUtc(v.opens) : null, closes = v.closes ? istToUtc(v.closes) : null;
  if (!isKind(kind)) return NO_VOTE;
  if (!t.success) return bad("Give the round a name.");
  if ((v.opens && !opens) || (v.closes && !closes)) return bad("That date does not exist.");
  if (opens && closes && closes <= opens) return bad("Voting has to close after it opens.");
  return sports("users", "save_shirt_poll($1,$2,$3,$4,$5)", [t.data, opens, closes, v.ranked === true, kind], "Saved.");
}
const NO_SUCH = bad("That no longer exists. Reload the page.");
const isId = (v: unknown) => id.safeParse(v).success;
export async function openSports(open: boolean) { return sports("registration", "open_sports_registration($1)", [open === true], open ? "Sports registration is open." : "Sports registration is closed."); }
export async function saveSport(eventId: string, open: boolean, min: number, max: number) { return isId(eventId) && Number.isInteger(min) && Number.isInteger(max) ? sports("registration", "save_sport_settings($1,$2,$3,$4)", [eventId, open === true, min, max], "Saved.") : bad("Enter the number of players."); }
export async function saveCampus(campusId: string | null, name: string, active: boolean): Promise<Result> {
  return run(async () => {
    const user = await authorise("registration"), n = z.string().trim().min(2, "Enter the campus name").max(120).safeParse(name);
    if (!n.success) return invalid(n.error);
    try { await asUser(user.id, (sql) => campusId ? sql("update public.campuses set name = $2, is_active = $3, listed = listed or $3 where id = $1", [id.parse(campusId), n.data, active === true]) : sql("insert into public.campuses(name) values ($1)", [n.data])); }
    catch (e) { if ((e as { code?: string }).code === "23505") return bad("That campus is already in the list."); throw e; }
    return good(campusId ? "Saved." : "Campus added.");
  });
}
export async function mergeCampus(from: string, into: string) { return isId(from) && isId(into) ? sports("registration", "merge_campus($1,$2)", [from, into], "Moved the players and teams across.") : bad("Choose the campus it belongs to."); }
export async function allowAnyEmail(any: boolean) { return sports("registration", "allow_any_email($1)", [any === true], any ? "Anyone can register." : "Only approved email addresses can register."); }
const FREE_MAIL = /@(gmail|googlemail|outlook|hotmail|live|yahoo|ymail|icloud|me|proton|protonmail|rediffmail|zoho)\.[a-z.]+$/;
export async function approveEmail(entry: string): Promise<Result> {
  return run(async () => {
    const user = await authorise("registration"), v = String(entry).trim().toLowerCase().replace(/^\*@/, "@");
    const domain = v.startsWith("@");
    if (!z.email().max(200).safeParse(domain ? `someone${v}` : v).success) return bad("Enter a whole email address, or a college domain such as @college.edu.");
    if (domain && FREE_MAIL.test(v)) return bad("That would let in anyone with a free email account. Add those people one by one instead.");
    try { await asUser(user.id, (sql) => sql("insert into public.portal_emails(name) values ($1)", [v])); }
    catch (e) { if ((e as { code?: string }).code === "23505") return bad("That is already approved."); throw e; }
    return good(domain ? `Everyone with an ${v} address can register.` : "That person can register.");
  });
}
export async function unapproveEmail(entryId: string): Promise<Result> {
  return run(async () => { const user = await authorise("registration"); await asUser(user.id, (sql) => sql("delete from public.portal_emails where id = $1", [id.parse(entryId)])); return good("Removed. People who already registered keep their access."); });
}
export async function checkId(member: string, ok: boolean, note = "") { return isId(member) ? sports("entries", "check_member_id($1,$2,$3)", [member, ok === true, String(note)], ok ? "Marked as checked." : "The player has been asked to correct it.") : NO_SUCH; }
export async function decideEntry(entry: string, decision: "confirmed" | "rejected" | "returned" | "cancelled", note = "") { return isId(entry) ? sports("entries", "decide_entry($1,$2,$3)", [entry, String(decision), String(note)], ({ confirmed: "Confirmed. Every player now has a QR ticket.", rejected: "Entry rejected.", returned: "Sent back to the captain.", cancelled: "Entry cancelled. Its tickets no longer work." })[decision] ?? "Saved.") : NO_SUCH; }
export async function reissueTicket(ticket: string) { return isId(ticket) ? sports("entries", "reissue_ticket($1)", [ticket], "New ticket made. The old one no longer works.") : NO_SUCH; }
export async function undoScan(ticket: string) { return isId(ticket) ? sports("entries", "undo_scan($1)", [ticket], "Check-in undone. The ticket works again.") : NO_SUCH; }
export interface Scan { result: "valid" | "used" | "invalid"; message: string; ticket?: string; name?: string; college_number?: string; campus?: string; team?: string; sport?: string; used_at?: string; used_by?: string }
export async function scanTicket(code: string): Promise<Scan | null> {
  try {
    const user = await authorise("entries");
    if (!rateLimit(`scan:${user.id}`, 300, 10 * 60_000)) return { result: "invalid", message: "Too many scans. Wait a minute." };
    return (await asUser(user.id, (sql) => sql<{ r: Scan }>("select app.scan_ticket($1) as r", [String(code).slice(0, 100)])))[0]!.r;
  } catch (e) { if (!(e instanceof ForbiddenError)) console.error(e); return null; }
}
export async function setCoordinatorSports(userId: string, events: string[]) { return isId(userId) && z.array(z.uuid()).max(200).safeParse(events).success ? sports("users", "set_coordinator_sports($1,$2::text::uuid[])", [userId, `{${events.join()}}`], "Sports updated. It applies immediately.") : NO_SUCH; }

/* ---------- people ---------- */
export async function setUserAccess(userId: string, role: string, active: boolean): Promise<Result> {
  return run(async () => {
    const user = await authorise("users");
    const p = z.union([z.literal(""), z.enum(ROLES)]).safeParse(role);
    if (!p.success) return bad("Unknown role.");
    await asUser(user.id, (sql) => sql("select app.set_user_access($1, $2, $3)", [id.parse(userId), p.data || null, active === true]));
    return good("Access updated. It applies immediately.");
  });
}
export async function inviteUser(_: Result | null, form: FormData): Promise<Result> {
  return run(async () => {
    const user = await authorise("users");
    const p = z.object({ email: z.email("That email address looks incomplete").max(200), name: z.string().trim().min(1, "Add their name").max(80), role: z.enum(ROLES) }).safeParse(Object.fromEntries(form));
    if (!p.success) return invalid(p.error);
    const { email, name, role } = p.data;
    // someone who has only ever signed in as a sports player is not in the list on this page, so adding them here gives that account the role
    const [known] = await asUser(user.id, (sql) => sql<{ id: string; listed: boolean }>("select id, role_id is not null or not is_participant as listed from public.profiles where lower(email) = $1", [email.toLowerCase()]));
    if (known?.listed) return bad("That person already has an account. Change their role in the list below.", { email: "Already in the list" });
    const local = backend() === "local" ? await import("@/lib/auth/local") : null, live = local ? null : await import("@/lib/auth/supabase");
    const secret = known ? await (local ? local.localFirstPassword(known.id) : live!.supabaseFirstPassword(known.id, email)) : await (local ? local.localInvite(email, name) : live!.supabaseInvite(email, name));
    await asUser(user.id, async (sql) => { const [row] = await sql<{ id: string }>("select id from public.profiles where email = $1", [email.toLowerCase()]); await sql("select app.set_user_access($1, $2, true)", [row!.id, role]); });
    return good(`${known ? "This person had signed in as a sports player, and now has this role too." : "Account created."} Pass on this first password yourself: it is shown only now. They sign in at /vitapadmins/login and change it under Password. With a campus address they can also just use Google.`, { secret });
  });
}
