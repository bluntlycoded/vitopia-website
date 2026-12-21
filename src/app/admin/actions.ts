"use server";
import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorise, ForbiddenError, getUser } from "@/lib/auth/session";
import { ROLES } from "@/lib/auth/permissions";
import { clientIp, rateLimit } from "@/lib/auth/rate-limit";
import { asPublic, asUser } from "@/lib/database/client";
import { backend } from "@/lib/env";
import { SETTINGS } from "@/lib/content/settings";
import { contrast, resolveColors, themeConfigSchema } from "@/lib/theme/config";
import { isThemeSlug } from "@/lib/theme/definitions";
import { RESOURCES, resource, resourceByTable } from "@/lib/admin/resources";
import { registrationSchema, schemaFor, type FormValues } from "@/lib/admin/schema";
import { storeImage, removeImage } from "@/lib/admin/storage";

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
  const p = z.object({ email: z.string().trim().min(3).max(200), password: z.string().min(1).max(200) }).safeParse(Object.fromEntries(form));
  if (!p.success) return bad("Enter your email or username, and your password.");
  const ip = clientIp(await headers());
  if (!rateLimit(`login:${ip}`, 30, 10 * 60_000) || !rateLimit(`login:${p.data.email.toLowerCase()}`, 8, 10 * 60_000)) return bad("Too many attempts. Wait ten minutes, then try again.");
  const typed = p.data.email, { password } = p.data;
  // An unknown username still goes through a normal failed sign-in, so the answer looks the same either way.
  const email = typed.includes("@") ? typed : (await asPublic((sql) => sql<{ email: string | null }>("select app.sign_in_email($1) as email", [typed])))[0]?.email ?? "nobody@invalid.example";
  let ok: boolean;
  if (backend() === "local") ok = await (await import("@/lib/auth/local")).localSignIn(email, password);
  else { const { supabaseServer } = await import("@/lib/auth/supabase"); ok = !(await (await supabaseServer()).auth.signInWithPassword({ email, password })).error; }
  if (!ok) return bad("Those details do not match.");
  redirect("/admin");
}
export async function signOut() {
  if (backend() === "local") await (await import("@/lib/auth/local")).localSignOut();
  else { const { supabaseServer } = await import("@/lib/auth/supabase"); await (await supabaseServer()).auth.signOut(); }
  redirect("/admin/login");
}
export async function setPassword(_: Result | null, form: FormData): Promise<Result> {
  const user = await getUser();
  if (!user) return bad("Your link has expired. Ask a Super Admin for a new invitation.");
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
    return gone.length ? good(`Deleted the ${r.one}. You can bring it back from Publishing.`) : bad("This record no longer exists.");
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
    if (!user?.role) throw new ForbiddenError();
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
    if (!user?.role) throw new ForbiddenError();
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
    let secret: string | undefined;
    if (backend() === "local") secret = await (await import("@/lib/auth/local")).localInvite(email, name);
    else await (await import("@/lib/auth/supabase")).supabaseInvite(email, name);
    await asUser(user.id, async (sql) => { const [row] = await sql<{ id: string }>("select id from public.profiles where email = $1", [email.toLowerCase()]); await sql("select app.set_user_access($1, $2, true)", [row!.id, role]); });
    return good(secret ? "Account created. Pass on this one-time password, then ask them to change it." : "Invitation sent.", { secret });
  });
}
