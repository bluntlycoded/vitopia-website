"use server";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { authorise, ForbiddenError, getUser } from "@/lib/auth/session";
import { endSession, organiserSignIn } from "@/lib/auth/sign-in";
import { ROLES, SECOND_STEP } from "@/lib/auth/permissions";
import { DOWN, guard, limit } from "@/lib/auth/rate-limit";
import { openSetup, passStep, type Setup } from "@/lib/auth/second-step";
import { securityEvent } from "@/lib/security-log";
import { asUser, type Row, type Sql } from "@/lib/database/client";
import { backend } from "@/lib/env";
import { SETTINGS } from "@/lib/content/settings";
import { carryOut, changed, inWords, save, type Ask, type Change } from "@/lib/admin/approvals";
import { optionsWith, toForm } from "@/lib/admin/data";
import { contrast, resolveColors, themeConfigSchema } from "@/lib/theme/config";
import { isThemeSlug } from "@/lib/theme/definitions";
import { HOMEPAGE_FIELDS, REGISTRATION_FIELDS, RESOURCES, resource, resourceByTable, type Field, type Resource } from "@/lib/admin/resources";
import { emptyValues, registrationSchema, schemaFor, slugify, type FormValues } from "@/lib/admin/schema";
import { istToUtc } from "@/lib/time";
import { storeImage } from "@/lib/admin/storage";
import { checkFolders, dropUpload, finishRemovals, moveOldPictures } from "@/lib/admin/pictures";
import { googleSetupCode, googleUserId } from "@/lib/auth/google-session";
import sports2027 from "@/content/sports2027.json";
import { isKind, type Kind } from "@/lib/vote/kinds";
import { turnsSchema } from "@/lib/vote/turns";
import { resultsCsv, type Tally } from "@/lib/vote/csv";
import { column, columns, join, place, places, SQL, table, type Query } from "@/lib/database/query";

export interface Result { ok: boolean; message: string; fields?: Record<string, string>; id?: string; secret?: string; /** Nothing has changed yet: a Super Admin has to approve it. */ waiting?: boolean; /** Ask for a code from the authenticator app, then send the same thing again. */ again?: boolean; /** Recovery codes, shown once. */ codes?: string[]; /** What to scan, for the browser that typed the setup code. */ setup?: Setup & { qr: string }; /** A setup code to pass on, shown once. */ setupCode?: string; /** Something did change although this did not go through: draw the page again. */ stale?: boolean }
const good = (message: string, more: Partial<Result> = {}): Result => ({ ok: true, message, ...more });
const bad = (message: string, fields?: Record<string, string>): Result => ({ ok: false, message, fields });
const invalid = (e: z.ZodError) => bad("Some fields need attention.", Object.fromEntries(e.issues.map((i) => [String(i.path[0] ?? ""), i.message]).reverse()));

/** Turns database errors into sentences. Anything unexpected is logged and stays generic. */
async function run(fn: () => Promise<Result>, draw = true): Promise<Result> {
  try { const r = await fn(); if (draw && (r.ok || r.stale)) revalidatePath("/", "layout"); return r; }
  catch (e) {
    if (e instanceof ForbiddenError) return bad(e.message);
    const { code, message = "" } = e as { code?: string; message?: string };
    if (code === "28000") return { ...bad("Enter a code from your authenticator app first."), again: true };
    if (code === "57014" || code === "55P03") return bad("The database is busy. Try again in a moment.");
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

/* ---------- what a Super Admin reads before approving ---------- */
const quote = (v: unknown) => `“${String(v ?? "").trim().slice(0, 120) || "Untitled"}”`;
const nameOf = async (sql: Sql, r: Resource, recordId: string) => quote((await sql<{ n: string }>(SQL`select ${column(r.labelField)}::text as n from ${table(r.table)} where id = $1`, [recordId]))[0]?.n);
async function words(sql: Sql, fields: Field[], next: FormValues, now: FormValues | null): Promise<Change[]> {
  const pics = fields.filter((f) => f.type === "media").flatMap((f) => [next[f.name], now?.[f.name]]).filter((v) => v && id.safeParse(v).success);
  return inWords(fields, next, now, fields.some((f) => f.ref) ? await optionsWith(sql) : null, pics.length ? await sql<{ id: string; url: string; alt: string }>(SQL`select id, url, alt from public.media where id = any($1)`, [pics]) : []);
}
const plain = (action: string, args: unknown[], title: string | ((sql: Sql) => Promise<string>), target?: string, changes?: Change[]): Ask => ({ action, target, about: async (sql) => ({ args, changes, title: typeof title === "string" ? title : await title(sql) }) });

/* ---------- sign in ---------- */
export async function signIn(_: Result | null, form: FormData): Promise<Result> {
  const wrong = await organiserSignIn(form, "dashboard");
  if (wrong) return bad(wrong);
  redirect("/vitapadmins");
}
export async function signOut() { await endSession(); redirect("/vitapadmins/login"); }
/** A code from the authenticator app: the second step of signing in, or "is it still you" before something that cannot be undone. */
export async function enterCode(_: Result | null, form: FormData): Promise<Result> {
  return run(async () => {
    const user = await getUser();
    if (!user) return bad("You have been signed out. Sign in again.");
    if (user.todo === "password") return bad("Choose your own password first.");
    const r = await passStep(user, String(form.get("code") ?? "").slice(0, 40), String(form.get("setup") ?? ""));
    return r.ok ? good(r.left !== undefined ? `That recovery code is used up. You have ${r.left} left.` : "Thank you. That code is right.", { codes: r.codes }) : bad(r.message);
  });
}
/** The setup code a Super Admin gave this person. The right one opens the page with the picture to scan. Someone who came with Google needs none. */
export async function beginSetup(_: Result | null, form: FormData): Promise<Result> {
  return run(async () => {
    const user = await getUser();
    if (user?.todo !== "enrol") return bad("Reload the page and sign in again.");
    const typed = String(form.get("setup") ?? "").trim(), code = typed || await googleSetupCode();
    if (!code) return bad("Type the setup code a Super Admin gave you.");
    const r = await openSetup(user, code);
    if (!r.ok) return bad(r.message);
    const { renderSVG } = await import("uqr");
    return { ...good("Now scan the picture."), setupCode: code, setup: { ...r.setup, qr: renderSVG(r.setup.uri, { ecc: "M", border: 2 }) } };
  }, false);
}
export async function setPassword(_: Result | null, form: FormData): Promise<Result> {
  const user = await getUser();
  if (!user) return bad("This link does not work any more. Ask the person who sent it for a new one.");
  if (await googleUserId()) return bad("You signed in with Google, so there is no password to choose. To change a password, sign in with it first.");
  if (user.todo && user.todo !== "password") return bad("Finish signing in first.");
  const password = String(form.get("password") ?? ""), now = String(form.get("now") ?? ""), local = backend() === "local" ? await import("@/lib/auth/local") : null, aws = backend() === "aws" ? await import("@/lib/auth/aws") : null, live = local || aws ? null : await import("@/lib/auth/supabase");
  if (password.length < 12 || password.length > 72) return bad("Use 12 to 72 characters.");
  if (password !== form.get("again")) return bad("The two passwords are different.");
  if (new Set(password.toLowerCase()).size < 6 || password.toLowerCase().includes(user.email.split("@")[0]!.toLowerCase())) return bad("That password is too easy to guess. Leave out your name and repeated letters.");
  if (user.todo !== "password") { // someone who finds this browser open must not be able to take the account over
    const may = await guard([`password:${user.id}`, 8, 600]); if (may !== "ok") return bad(may === "down" ? DOWN : "Too many tries. Wait ten minutes, then try again.");
    if (!now || now.length > 200 || !(await (local ? local.localPasswordIs(user.id, now) : aws ? aws.awsPasswordIs(user.email, now) : live!.supabasePasswordIs(user.email, now)))) return bad("Your present password is not right.");
  }
  if (password === now) return bad("Choose a password that is different from the present one.");
  if (local) await local.localSetPassword(user.id, password);
  else if (aws) await aws.awsSetPassword(user.id, password);
  else {
    const { auth } = await live!.supabaseServer(), { error } = await auth.updateUser({ password });
    if (error) return bad(error.message);
    await auth.signOut({ scope: "others" });
  }
  await asUser(user.id, (sql) => sql(SQL`select app.password_changed()`));
  securityEvent("password_changed", { who: user.email });
  return good("Password changed. Every other browser has been signed out.");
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
    const ask: Ask = recordId ? { action: "editRecord", target: `${r.table}:${recordId}`, about: async (sql) => {
      const [row] = await sql<Row>(SQL`select * from ${table(r.table)} where id = $1`, [id.parse(recordId)]), now = row ? toForm(r.fields, row) : {}, next = changed(r.fields, now, values);
      return { title: `Change ${quote(row?.[r.labelField])} in ${r.title}`, args: [key, recordId, next], changes: await words(sql, r.fields, next, now), same: !!row && !Object.keys(next).length };
    } } : { action: "addRecord", target: `${r.table}:new`, about: async (sql) => ({ title: `Add ${quote(values[r.labelField])} to ${r.title}`, args: [key, Object.fromEntries(names.map((n) => [n, values[n]]))], changes: await words(sql, r.fields, values, null) }) };
    return save(user, ask, async (sql) => {
      if (!recordId) {
        const [row] = await sql<{ id: string }>(SQL`insert into ${table(r.table)} (${columns(names)}) values (${places(names.length)}) returning id`, params);
        return good(`Added the ${r.one}.`, { id: row!.id });
      }
      const [row] = await sql<{ updated_at: string }>(SQL`select updated_at from ${table(r.table)} where id = $1 for update`, [id.parse(recordId)]);
      if (!row) return bad("This record no longer exists.");
      if (seen && new Date(row.updated_at).toISOString() !== seen) return bad("Someone else changed this while you were editing. Reload the page to see their version.");
      await sql(SQL`update ${table(r.table)} set ${join(names.map((n, i) => SQL`${column(n)} = ${place(i + 2)}`))} where id = $1`, [recordId, ...params]);
      return good("Saved.", { id: recordId });
    });
  });
}
export async function deleteRecord(key: string, recordId: string): Promise<Result> {
  return run(async () => {
    const r = resource(key);
    if (!r) return bad("Unknown content type.");
    const user = await authorise(r.area);
    return save(user, plain("deleteRecord", [key, recordId], async (sql) => `Delete ${await nameOf(sql, r, id.parse(recordId))} from ${r.title}`, `${r.table}:${recordId}`), async (sql) => (await sql(SQL`delete from ${table(r.table)} where id = $1 returning id`, [id.parse(recordId)])).length ? good(`Deleted the ${r.one}. ${r.undo ?? "You can bring it back from Publishing."}`) : bad("This record no longer exists."));
  });
}
export async function setStatus(content: string, recordId: string, status: "draft" | "published" | "archived"): Promise<Result> {
  return run(async () => {
    const r = resourceByTable(content);
    if (!r) return bad("Unknown content type.");
    const user = await authorise(r.area);
    const s = z.enum(["draft", "published", "archived"]).parse(status);
    return save(user, plain("setStatus", [content, recordId, s], async (sql) => `${{ draft: "Unpublish", published: "Publish", archived: "Archive" }[s]} ${await nameOf(sql, r, id.parse(recordId))} in ${r.title}`, `${r.table}:${recordId}`), async (sql) =>
      (await sql(SQL`update ${table(r.table)} set status = $2 where id = $1 returning id`, [id.parse(recordId), s])).length ? good({ draft: "Moved back to drafts.", published: "Published.", archived: "Archived." }[s]) : bad("This record no longer exists."));
  });
}
export async function restoreRevision(revisionId: string): Promise<Result> {
  return run(async () => {
    const user = await authorise("overview");
    const [rev] = await asUser(user.id, (sql) => sql<{ entity: string; snapshot: Row }>(SQL`select entity, snapshot from public.content_revisions where id = $1`, [id.parse(revisionId)]));
    const r = rev && RESOURCES.find((x) => x.table === rev.entity);
    if (!r) return bad("That version cannot be restored here.");
    await authorise(r.area);
    const cols = ["id", ...r.fields.map((f) => f.name)];
    const target = `${r.table}:${rev.snapshot.id}`;
    return save(user, { action: "restoreRevision", target, about: async (sql) => {
      const [row] = await sql<Row>(SQL`select * from ${table(r.table)} where id = $1`, [rev.snapshot.id]), now = row ? toForm(r.fields, row) : null, then = toForm(r.fields, rev.snapshot), next = now ? changed(r.fields, now, then) : then;
      return { title: `${row ? "Go back to an earlier version of" : "Bring back"} ${quote(rev.snapshot[r.labelField])} in ${r.title}`, args: [revisionId], changes: await words(sql, r.fields, next, now), same: !!row && !Object.keys(next).length };
    } }, async (sql) => { await sql(SQL`insert into ${table(r.table)} (${columns(cols)}) select ${join(cols.map((c) => SQL`s.${column(c)}`))} from jsonb_populate_record(null::${table(r.table)}, $1::text::jsonb) s
      on conflict (id) do update set ${join(cols.slice(1).map((c) => SQL`${column(c)} = excluded.${column(c)}`))}`, [JSON.stringify(rev.snapshot)]);
      return good("Restored that version."); });
  });
}
export async function makeCurrent(editionId: string): Promise<Result> {
  return run(async () => { const user = await authorise("editions"), r = resource("editions")!; return save(user, plain("makeCurrent", [editionId], async (sql) => `Promote ${await nameOf(sql, r, id.parse(editionId))} on the whole site`, `${r.table}:${editionId}`), async (sql) => { await sql(SQL`select app.set_current_edition($1)`, [id.parse(editionId)]); return good("The site now promotes this edition."); }); });
}

/**
 * Puts the organisers' final sports list for 2027 (src/content/sports2027.json) in place of what the events and the schedule say, in one go or not at all.
 * An event keeps its web address, picture, registration and status; nothing is deleted. Doing it again does no harm.
 */
export async function loadSports2027(): Promise<Result> {
  return run(async () => {
    const user = await authorise("events");
    return save(user, null, async (sql) => { // null: for a Super Admin only
      const list = [JSON.stringify(sports2027)], rows = SQL`jsonb_to_recordset($1::text::jsonb) as n(slug text, title text, category text, division text, participation text, team_size text, venue text, date_label text, fee_label text, prize_label text, summary text, description text, sort int, starts_at timestamptz, ends_at timestamptz)`;
      const events = await sql(SQL`insert into public.events (edition_id, category_id, slug, title, summary, description, participation, division, team_size, venue, date_label, fee_label, prize_label, sort, status)
        select d.id, c.id, n.slug, n.title, n.summary, n.description, n.participation, n.division, n.team_size, n.venue, n.date_label, n.fee_label, n.prize_label, n.sort, 'published'
        from ${rows} join public.festival_editions d on d.year = 2027 join public.event_categories c on c.slug = n.category
        on conflict (slug) do update set summary = excluded.summary, description = excluded.description, participation = excluded.participation, team_size = excluded.team_size, venue = excluded.venue,
          date_label = excluded.date_label, fee_label = excluded.fee_label, prize_label = excluded.prize_label, sort = excluded.sort returning id`, list);
      if (events.length !== sports2027.length) throw new Error(`Sports list: ${events.length} of ${sports2027.length} events`); // a category or the edition is missing: nothing is kept
      await sql(SQL`update public.schedules s set starts_at = n.starts_at, ends_at = n.ends_at, time_tba = true, venue = n.venue from ${rows} join public.events e on e.slug = n.slug where s.event_id = e.id and s.kind = 'sports'`, list);
      const added = await sql(SQL`insert into public.schedules (edition_id, title, kind, venue, starts_at, ends_at, time_tba, event_id, sort, status)
        select e.edition_id, n.title, 'sports', n.venue, n.starts_at, n.ends_at, true, e.id, n.sort, 'published' from ${rows} join public.events e on e.slug = n.slug
        where not exists (select 1 from public.schedules s where s.event_id = e.id) returning id`, list);
      return good(`The final sports list is on the website: ${events.length} events, ${added.length} of them new on the schedule.`);
    });
  });
}

/* ---------- settings and registration ---------- */
export async function saveSetting(key: keyof typeof SETTINGS, values: FormValues): Promise<Result> {
  return run(async () => {
    if (!Object.hasOwn(SETTINGS, key)) return bad("Unknown setting.");
    const user = await authorise(key === "homepage" ? "homepage" : "settings");
    const p = SETTINGS[key].safeParse(values);
    if (!p.success) return invalid(p.error);
    const ask: Ask | null = key !== "homepage" ? null : { action: "editHomepage", target: "site_settings:homepage", about: async (sql) => { const now = await homepageNow(sql), next = changed(HOMEPAGE_FIELDS, now, values); return { title: "Change the homepage", args: [next], changes: await words(sql, HOMEPAGE_FIELDS, next, now), same: !Object.keys(next).length }; } };
    return save(user, ask, async (sql) => { await sql(SQL`insert into public.site_settings(key, value) values ($1, $2::text::jsonb) on conflict (key) do update set value = excluded.value`, [key, JSON.stringify(p.data)]); return good("Saved. The website is up to date."); });
  });
}
async function homepageNow(sql: Sql) { const [row] = await sql<{ value: unknown }>(SQL`select value from public.site_settings where key = 'homepage'`); return (SETTINGS.homepage.safeParse(row?.value ?? {}).data ?? SETTINGS.homepage.parse({})) as FormValues; }
/** The switch on the Sponsors page. It is one of the homepage's settings, so it takes the same role and, for everyone but Super Admins, the same approval. */
export async function showSponsors(show: boolean): Promise<Result> {
  let now: FormValues; try { now = await asUser((await authorise("homepage")).id, homepageNow); } catch (e) { return run(async () => { throw e; }); }
  const r = await saveSetting("homepage", { ...now, sponsorsShown: show === true });
  return r.ok && !r.waiting ? { ...r, message: show === true ? "Sponsors are on the website." : "Sponsors are hidden from the website." } : r;
}
/** The maintenance switch on the overview: for a Super Admin only. A setting of its own, so that saving the other settings never flips it. */
export async function closeWebsite(close: boolean): Promise<Result> {
  return run(async () => {
    const user = await authorise("settings");
    return save(user, null, async (sql) => {
      await sql(SQL`insert into public.site_settings(key, value) values ('maintenance', jsonb_build_object('on', $1::boolean)) on conflict (key) do update set value = excluded.value`, [close === true]);
      return good(close === true ? "The website is under maintenance. Visitors see the coming soon screen." : "The website is open to visitors again.");
    });
  });
}
async function registrationNow(sql: Sql, eventId: string | null) { const [row] = await sql<Row>(SQL`select * from public.registration_settings where event_id is not distinct from $1::uuid`, [eventId]); return row ? toForm(REGISTRATION_FIELDS, row) : emptyValues(REGISTRATION_FIELDS); }
export async function saveRegistration(eventId: string | null, values: FormValues): Promise<Result> {
  return run(async () => {
    const user = await authorise("registration");
    const p = registrationSchema.safeParse(values);
    if (!p.success) return invalid(p.error);
    const v = p.data as Record<string, unknown>, params = [eventId && id.parse(eventId), v.status, v.url, v.opens_at, v.closes_at, v.note];
    const ask: Ask = { action: "editRegistration", target: `registration_settings:${eventId ?? "all"}`, about: async (sql) => {
      const now = await registrationNow(sql, eventId), next = changed(REGISTRATION_FIELDS, now, values);
      return { title: eventId ? `Change registration for ${await nameOf(sql, resource("events")!, eventId)}` : "Change registration for the whole festival", args: [eventId, next], changes: await words(sql, REGISTRATION_FIELDS, next, now), same: !Object.keys(next).length };
    } };
    return save(user, ask, async (sql) => {
      const done = await sql(SQL`update public.registration_settings set status = $2, url = $3, opens_at = $4, closes_at = $5, note = $6 where event_id is not distinct from $1::uuid returning id`, params);
      if (!done.length) await sql(SQL`insert into public.registration_settings(event_id, status, url, opens_at, closes_at, note) values ($1::uuid,$2,$3,$4,$5,$6)`, params);
      return good("Registration updated.");
    });
  });
}

/* ---------- media ---------- */
export async function uploadMedia(form: FormData): Promise<Result> {
  return run(async () => {
    const user = await authorise("overview"); // anyone who edits something may add a picture for it. This does not wait: a picture shows nowhere until a change that uses it is approved
    if (!(await limit(`upload:${user.id}`, 60, 600))) return bad("That is a lot of uploads. Wait a few minutes.");
    const meta = z.object({ alt: z.string().trim().min(3, "Describe the picture for people who cannot see it").max(300), credit: z.string().trim().max(120), rights: z.literal("on", "Confirm that we may use this picture") }).safeParse({ alt: form.get("alt") ?? "", credit: form.get("credit") ?? "", rights: form.get("rights") });
    if (!meta.success) return invalid(meta.error);
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) return bad("Choose a picture.", { file: "Choose a picture" });
    const saved = await storeImage(file, randomUUID());
    if ("error" in saved) return bad(saved.error, { file: saved.error });
    try {
      const [row] = await asUser(user.id, (sql) => sql<{ id: string }>(SQL`insert into public.media(path, url, alt, credit, mime, width, height, bytes, rights_confirmed, uploaded_by, bucket) values ($1,$2,$3,$4,'image/webp',$5,$6,$7,true,$8,$9) returning id`, [saved.path, saved.url, meta.data.alt, meta.data.credit, saved.width, saved.height, saved.bytes, user.id, saved.bucket]));
      return good("Uploaded.", { id: row!.id });
    } catch (e) { await dropUpload(saved.bucket, saved.path); throw e; }
  });
}
export async function editMedia(mediaId: string, alt: string, credit: string): Promise<Result> {
  return run(async () => {
    const user = await authorise("media");
    const p = z.object({ alt: z.string().trim().min(3, "Describe the picture").max(300), credit: z.string().trim().max(120) }).safeParse({ alt, credit });
    if (!p.success) return invalid(p.error);
    return save(user, { action: "editMedia", target: `media:${mediaId}`, about: async (sql) => { const [m] = await sql<{ alt: string; credit: string; url: string }>(SQL`select alt, credit, url from public.media where id = $1`, [id.parse(mediaId)]); return { title: `Change the picture ${quote(m?.alt)}`, args: [mediaId, p.data.alt, p.data.credit], changes: [{ label: "Description", from: m?.alt || "Empty", to: p.data.alt, image: m?.url }, { label: "Photographer", from: m?.credit || "Empty", to: p.data.credit || "Empty" }].filter((c) => c.from !== c.to) }; } },
      async (sql) => { await sql(SQL`update public.media set alt = $2, credit = $3 where id = $1`, [id.parse(mediaId), p.data.alt, p.data.credit]); return good("Saved."); });
  });
}
export async function deleteMedia(mediaId: string): Promise<Result> {
  return run(async () => {
    const user = await authorise("media");
    let file: { path: string; bucket: "media" | "vault" } | undefined;
    const r = await save(user, { action: "deleteMedia", target: `media:${mediaId}`, about: async (sql) => { const [m] = await sql<{ alt: string; url: string }>(SQL`select alt, url from public.media where id = $1`, [id.parse(mediaId)]); return { title: `Delete the picture ${quote(m?.alt)} for good`, args: [mediaId], changes: m ? [{ label: "Picture", to: m.alt, image: m.url }] : [] }; } }, async (sql) => {
      const [row] = await sql<{ path: string; bucket: "media" | "vault" }>(SQL`delete from public.media where id = $1 returning path, bucket`, [id.parse(mediaId)]);
      file = row;
      return row ? good("Deleted the picture.") : bad("This picture no longer exists.");
    });
    if (!r.ok || r.waiting || !file) return r;
    // the picture is out of the library, and its file is on the list of files to remove: that much is certain. The rest is said only once it is true
    const { path, bucket } = file, gone = await finishRemovals().then((x) => x.done.some((d) => d.path === path && d.bucket === bucket), () => false);
    return gone ? r : good(`Out of the library. Its file could not be removed yet${bucket === "media" ? ", and still opens for anyone who has the exact address" : ""}. The website tries again by itself.`);
  });
}

const some = (n: number, one = "picture") => `${n} ${one}${n === 1 ? "" : "s"}`;
/** What did not leave the public folder, in plain words, or nothing. */
const stillOpen = (failed: { bucket: string; why: string }[]) => { const f = failed.filter((x) => x.bucket === "media"); return f.length ? `${some(f.length)} could not be removed from the public folder and still ${f.length === 1 ? "opens" : "open"} for anyone who has the exact address (${f[0]!.why}). Press the button again in a minute.` : ""; };
/** Pictures from before uploads were private, a few at a time. Says "private" only of those whose public copy was checked to be gone. */
export async function hidePictures(): Promise<Result> {
  return run(async () => {
    const user = await authorise("users"); await asUser(user.id, (sql) => sql(SQL`select app.require_fresh()`));
    const m = await moveOldPictures(user.id), open = stillOpen(m.removed.failed), n = m.removed.done.filter((d) => d.bucket === "media").length;
    if (!m.moved && !m.missing && !m.failed && !m.left && !n && !open) return good("Nothing to do: every uploaded picture is private already.");
    const says = [n && `${some(n)} ${n === 1 ? "is" : "are"} private now, and the public ${n === 1 ? "copy is" : "copies are"} gone.`, open, m.failed && `${some(m.failed)} could not be copied and stayed as ${m.failed === 1 ? "it was" : "they were"} (${m.why}).`, m.left && `${m.left} to go: press it again.`, m.missing && `${some(m.missing)} had no file.`].filter(Boolean).join(" ");
    return open || m.failed ? { ...bad(says), stale: true } : good(says);
  });
}
/** Compares the picture folders with the library, for files that were left behind. */
export async function checkPictures(): Promise<Result> {
  return run(async () => {
    const user = await authorise("users"); await asUser(user.id, (sql) => sql(SQL`select app.require_fresh()`));
    const c = await checkFolders(user.id), open = stillOpen(c.removed.failed), says = [open, c.strays && `Found ${some(c.strays, "file")} in the public folder that nothing uses, and moved ${c.strays === 1 ? "it" : "them"} to the private one.`, c.missing.length && `${some(c.missing.length)} in the library ${c.missing.length === 1 ? "has" : "have"} no file: ${c.missing.slice(0, 3).join(", ")}.`, c.odd && `${some(c.odd, "public file")} with a name that is not ours. Look at the folder in Supabase.`, c.loose && `${some(c.loose, "private file")} that nothing uses. Nobody can open ${c.loose === 1 ? "it" : "them"}.`].filter(Boolean).join(" ");
    return open || c.missing.length || c.odd ? { ...bad(says), stale: true } : good(says || "Everything fits: each picture has its file, and the public folder is empty.");
  });
}

/* ---------- themes: the database functions check for Super Admin again ---------- */
async function theme(fn: Query, args: unknown[], message: string): Promise<Result> {
  return run(async () => { const user = await authorise("themes"); await asUser(user.id, (sql) => sql(SQL`select app.${fn}(${places(args.length)})`, args)); return good(message); });
}
const THEME_ERROR = bad("Unknown theme.");
export async function activateTheme(slug: string) { return isThemeSlug(slug) ? theme(SQL`activate_theme`, [slug], "Every visitor now gets this theme.") : THEME_ERROR; }
export async function restorePreviousTheme() { return theme(SQL`restore_previous_theme`, [], "The previous theme is back."); }
export async function resetTheme(slug: string) { return isThemeSlug(slug) ? theme(SQL`reset_theme_config`, [slug], "Back to the original settings.") : THEME_ERROR; }
export async function restoreThemeConfig(historyId: string) { return z.uuid().safeParse(historyId).success ? theme(SQL`restore_theme_config`, [historyId], "Restored those settings.") : bad("Unknown history entry."); }
export async function saveThemeConfig(slug: string, config: unknown, publish: boolean): Promise<Result> {
  return run(async () => {
    if (!isThemeSlug(slug)) return THEME_ERROR;
    const user = await authorise("themes");
    const p = themeConfigSchema.safeParse(config);
    if (!p.success) return bad(p.error.issues[0]?.message ?? "Check the settings.");
    const c = resolveColors(slug, p.data);
    if (publish && contrast(c.ink, c.bg) < 4.5) return bad("The text is too hard to read on that background. Pick colours with more contrast, then publish.");
    await asUser(user.id, async (sql) => {
      await sql(SQL`select app.save_theme_draft($1, $2::text::jsonb)`, [slug, JSON.stringify(p.data)]);
      if (publish) await sql(SQL`select app.publish_theme_draft($1)`, [slug]);
    });
    return good(publish ? "Published these settings." : "Saved the draft. Visitors do not see it yet.");
  });
}

/* ---------- sports registration: the database functions check the sport and the role again ---------- */
async function sports(area: "entries" | "registration" | "users", fn: Query, args: unknown[], message: string, ask: Ask | null = null): Promise<Result> {
  return run(async () => { const user = await authorise(area); return save(user, ask, async (sql) => { await sql(SQL`select app.${fn}`, args); return good(message); }); });
}
const eventName = (eventId: string) => (sql: Sql) => nameOf(sql, resource("events")!, eventId);
const campusName = async (sql: Sql, campusId: string) => quote((await sql<{ name: string }>(SQL`select name from public.campuses where id = $1`, [campusId]))[0]?.name);
const playerName = async (sql: Sql, member: string) => (await sql<{ n: string }>(SQL`select full_name as n from public.sport_members where user_id = $1`, [member]))[0]?.n ?? "a player";
const entryName = async (sql: Sql, entry: string) => { const [e] = await sql<{ name: string; captain: string | null; sport: string }>(SQL`select x.name, m.full_name as captain, e.title as sport from public.sport_entries x join public.events e on e.id = x.event_id left join public.sport_members m on m.user_id = x.captain_id where x.id = $1`, [entry]); return e ? `${quote(e.name || e.captain)}, ${e.sport}` : "an entry"; };
/** A ticket's request belongs to its entry, so that it shows on the entry's page. */
const ticketAsk = (action: string, ticket: string, verb: string): Ask => ({ action, target: `sport_tickets:${ticket}`, about: async (sql) => { const [t] = await sql<{ m: string; e: string }>(SQL`select member_id as m, entry_id as e from public.sport_tickets where id = $1`, [ticket]); return { args: [ticket], title: t ? `${verb} ${await playerName(sql, t.m)}, ${await entryName(sql, t.e)}` : verb }; } });
/* ---------- T-shirt vote and hoodie vote: every action says which of the two it is for ---------- */
const NO_VOTE = bad("Choose the T-shirt vote or the hoodie vote.");
export async function openShirtVote(kind: Kind, open: boolean) { return isKind(kind) ? sports("users", SQL`open_shirt_poll($1, $2)`, [open === true, kind], open ? "Voting is open." : "Voting is closed.") : NO_VOTE; }
export async function publishShirtResults(kind: Kind, show: boolean) { return !isKind(kind) ? NO_VOTE : sports("users", SQL`show_shirt_results($1, $2)`, [show === true, kind], show ? "Everyone who signs in can see the results now." : "The results are hidden again."); }
export async function newShirtRound(kind: Kind, title: string) { const t = z.string().trim().min(1).max(80).safeParse(title); return !isKind(kind) ? NO_VOTE : t.success ? sports("users", SQL`new_shirt_round($1, $2)`, [t.data, kind], "New round ready. It starts closed, with no votes.") : bad("Give the round a name."); }
/** Empties one of the two logs for good. The database lets only Super Admins, and keeps a line that says who cleared it. */
export async function clearLog(which: "changes" | "sign-ins"): Promise<Result> {
  return run(async () => { const user = await authorise("activity"); return save(user, null, async (sql) => { const [{ n } = { n: 0 }] = await sql<{ n: number }>(SQL`select app.clear_log($1) as n`, [which]); securityEvent("log_cleared", { actor: user.email, detail: `${which}: ${n}` }); return good(n ? `Cleared ${n} ${n === 1 ? "entry" : "entries"}.` : "There was nothing to clear."); }); });
}
export async function deleteShirtVote(poll: string, email: string) { 
  if (!z.uuid().safeParse(poll).success || !email) return bad("Choose a vote from the list.");
  const r = await sports("users", SQL`delete_shirt_vote($1, $2)`, [poll, String(email)], `The vote of ${email} is deleted.`);
  if (r.ok) securityEvent("vote_deleted", { actor: (await getUser())?.email, detail: poll });
  return r;
}
/** Searches by email. An action, not a link, so nobody's address ends up in a web address or a server log. */
export async function findShirtVoters(poll: string, search: string, page: number) {
  const user = await authorise("users"), q = z.object({ poll: z.uuid(), search: z.string().max(120), page: z.number().int().min(0).max(100_000) }).parse({ poll, search, page });
  return asUser(user.id, async (sql) => (await sql<{ email: string; voted_at: string }>(SQL`select * from app.shirt_voter_list($1, $2, $3)`, [q.poll, q.search, q.page])).map((r) => ({ email: r.email, at: new Date(r.voted_at).toISOString() })));
}
export async function shareShirtCounts(kind: Kind, roles: string[]) { const r = z.array(z.enum(["admin", "event_admin", "media_admin", "content_admin"])).max(4).safeParse(roles); return !isKind(kind) ? NO_VOTE : r.success ? sports("users", SQL`share_shirt_counts($1::text::text[], $2)`, [`{${r.data.join(",")}}`, kind], "Saved who can see the results.") : bad("Choose from the listed roles."); }
export async function saveShirtVote(kind: Kind, v: { title: string; opens: string; closes: string; ranked: boolean }) {
  const t = z.string().trim().min(1).max(80).safeParse(v.title), opens = v.opens ? istToUtc(v.opens) : null, closes = v.closes ? istToUtc(v.closes) : null;
  if (!isKind(kind)) return NO_VOTE;
  if (!t.success) return bad("Give the round a name.");
  if ((v.opens && !opens) || (v.closes && !closes)) return bad("That date does not exist.");
  if (opens && closes && closes <= opens) return bad("Voting has to close after it opens.");
  return sports("users", SQL`save_shirt_poll($1,$2,$3,$4,$5)`, [t.data, opens, closes, v.ranked === true, kind], "Saved.");
}
/** When each batch votes, for both votes: for a Super Admin only. Times come as typed, in IST. */
export async function saveVoteTurns(v: { on: boolean; turns: { batch: number | null; opens: string; closes: string }[] }): Promise<Result> {
  return run(async () => {
    const user = await authorise("settings"), list = z.array(z.object({ batch: z.number().nullable(), opens: z.string(), closes: z.string() })).max(12).safeParse(v.turns);
    if (!list.success) return bad("Check the times.");
    const filled = list.data.filter((t) => t.opens || t.closes);
    if (filled.some((t) => !t.opens)) return bad("Every batch with an end needs a start too.");
    if (filled.some((t) => !istToUtc(t.opens) || (t.closes && !istToUtc(t.closes)))) return bad("That date does not exist.");
    const p = turnsSchema.safeParse({ on: v.on === true, turns: filled.map((t) => ({ batch: t.batch, opens: istToUtc(t.opens), closes: t.closes ? istToUtc(t.closes) : null })) });
    if (!p.success) return bad(p.error.issues[0]?.message ?? "Check the times.");
    return save(user, null, async (sql) => {
      await sql(SQL`insert into public.site_settings(key, value) values ('vote_turns', $1::text::jsonb) on conflict (key) do update set value = excluded.value`, [JSON.stringify(p.data)]);
      return good(p.data.on ? "Saved. Each batch votes at its own time." : "Saved. All batches vote together.");
    });
  });
}
/** The counts of one round as a spreadsheet. The database refuses anyone who may not see them. It never names a voter. */
export async function downloadShirtResults(poll: string): Promise<{ name: string; csv: string } | null> {
  try {
    const user = await authorise("overview");
    return await asUser(user.id, async (sql) => {
      const [p] = await sql<{ title: string; kind: Kind; duel: boolean }>(SQL`select title, kind, duel from public.shirt_polls where id = $1`, [id.parse(poll)]);
      if (!p) return null;
      const rows = await sql<Tally>(SQL`select t.*, d.title, d.reg_no from app.shirt_tally($1) with ordinality t join public.shirt_designs d on d.id = t.design_id order by t.ordinality`, [poll]), [t] = await sql<{ voters: number; staff: number }>(SQL`select voters, staff from app.shirt_turnout($1)`, [poll]);
      return { name: `vitopia-${p.kind}-vote-${slugify(p.title) || "round"}.csv`, csv: resultsCsv(p.title, rows, t!, new Date(), p.duel) };
    });
  } catch (e) { if (!(e instanceof ForbiddenError)) console.error(e); return null; }
}
const NO_SUCH = bad("That no longer exists. Reload the page.");
const isId = (v: unknown) => id.safeParse(v).success;
export async function openSports(open: boolean) { return sports("registration", SQL`open_sports_registration($1)`, [open === true], open ? "Sports registration is open." : "Sports registration is closed.", plain("openSports", [open === true], open ? "Open sports registration" : "Close sports registration", "sports_registration")); }
export async function saveSport(eventId: string, open: boolean, min: number, max: number) { return isId(eventId) && Number.isInteger(min) && Number.isInteger(max) ? sports("registration", SQL`save_sport_settings($1,$2,$3,$4)`, [eventId, open === true, min, max], "Saved.", plain("saveSport", [eventId, open === true, min, max], async (sql) => `Change sports registration for ${await eventName(eventId)(sql)}`, "sports_registration", [{ label: "Taking entries", to: open ? "Yes" : "No" }, { label: "Players", to: min === max ? String(min) : `${min} to ${max}` }])) : bad("Enter the number of players."); }
export async function saveCampus(campusId: string | null, name: string, active: boolean): Promise<Result> {
  return run(async () => {
    const user = await authorise("registration"), n = z.string().trim().min(2, "Enter the campus name").max(120).safeParse(name);
    if (!n.success) return invalid(n.error);
    try { return await save(user, plain("saveCampus", [campusId, n.data, active === true], async (sql) => campusId ? `Change the campus ${await campusName(sql, id.parse(campusId))}` : `Add the campus ${quote(n.data)}`, "sports_registration", campusId ? [{ label: "Name", to: n.data }, { label: "In the list", to: active ? "Yes" : "No" }] : []), async (sql) => { await (campusId ? sql(SQL`update public.campuses set name = $2, is_active = $3, listed = listed or $3 where id = $1`, [id.parse(campusId), n.data, active === true]) : sql(SQL`insert into public.campuses(name) values ($1)`, [n.data])); return good(campusId ? "Saved." : "Campus added."); }); }
    catch (e) { if ((e as { code?: string }).code === "23505") return bad("That campus is already in the list."); throw e; }
  });
}
export async function mergeCampus(from: string, into: string) { return isId(from) && isId(into) ? sports("registration", SQL`merge_campus($1,$2)`, [from, into], "Moved the players and teams across.", plain("mergeCampus", [from, into], async (sql) => `Move every player and team of ${await campusName(sql, from)} to ${await campusName(sql, into)}`, "sports_registration")) : bad("Choose the campus it belongs to."); }
export async function allowAnyEmail(any: boolean) { return sports("registration", SQL`allow_any_email($1)`, [any === true], any ? "Anyone can register." : "Only approved email addresses can register.", plain("allowAnyEmail", [any === true], any ? "Let any email address register for sports" : "Let only approved email addresses register for sports", "sports_registration")); }
const FREE_MAIL = /@(gmail|googlemail|outlook|hotmail|live|yahoo|ymail|icloud|me|proton|protonmail|rediffmail|zoho)\.[a-z.]+$/;
export async function approveEmail(entry: string): Promise<Result> {
  return run(async () => {
    const user = await authorise("registration"), v = String(entry).trim().toLowerCase().replace(/^\*@/, "@");
    const domain = v.startsWith("@");
    if (!z.email().max(200).safeParse(domain ? `someone${v}` : v).success) return bad("Enter a whole email address, or a college domain such as @college.edu.");
    if (domain && FREE_MAIL.test(v)) return bad("That would let in anyone with a free email account. Add those people one by one instead.");
    try { return await save(user, plain("approveEmail", [v], domain ? `Let everyone with an ${v} address register for sports` : `Let ${v} register for sports`, "sports_registration"), async (sql) => { await sql(SQL`insert into public.portal_emails(name) values ($1)`, [v]); return good(domain ? `Everyone with an ${v} address can register.` : "That person can register."); }); }
    catch (e) { if ((e as { code?: string }).code === "23505") return bad("That is already approved."); throw e; }
  });
}
export async function unapproveEmail(entryId: string): Promise<Result> {
  return run(async () => { const user = await authorise("registration"); return save(user, plain("unapproveEmail", [entryId], async (sql) => `Stop ${(await sql<{ name: string }>(SQL`select name from public.portal_emails where id = $1`, [id.parse(entryId)]))[0]?.name ?? "an address"} from registering for sports`, "sports_registration"), async (sql) => { await sql(SQL`delete from public.portal_emails where id = $1`, [id.parse(entryId)]); return good("Removed. People who already registered keep their access."); }); });
}
export async function checkId(member: string, ok: boolean, note = "") { return isId(member) ? sports("entries", SQL`check_member_id($1,$2,$3)`, [member, ok === true, String(note)], ok ? "Marked as checked." : "The player has been asked to correct it.", plain("checkId", [member, ok === true, String(note)], async (sql) => `${ok ? "ID checked and correct for" : "ID does not match for"} ${await playerName(sql, member)}`, `sport_members:${member}`, ok ? [] : [{ label: "Reason", to: String(note).slice(0, 300) }])) : NO_SUCH; }
export async function decideEntry(entry: string, decision: "confirmed" | "rejected" | "returned" | "cancelled", note = "") { return isId(entry) ? sports("entries", SQL`decide_entry($1,$2,$3)`, [entry, String(decision), String(note)], ({ confirmed: "Confirmed. Every player now has a QR ticket.", rejected: "Entry rejected.", returned: "Sent back to the captain.", cancelled: "Entry cancelled. Its tickets no longer work." })[decision] ?? "Saved.", plain("decideEntry", [entry, String(decision), String(note)], async (sql) => `${{ confirmed: "Confirm", rejected: "Reject", returned: "Send back to the captain:", cancelled: "Cancel" }[decision] ?? "Change"} ${await entryName(sql, entry)}`, `sport_entries:${entry}`, note ? [{ label: "Reason", to: String(note).slice(0, 300) }] : [])) : NO_SUCH; }
export async function reissueTicket(ticket: string) { return isId(ticket) ? sports("entries", SQL`reissue_ticket($1)`, [ticket], "New ticket made. The old one no longer works.", ticketAsk("reissueTicket", ticket, "Replace the ticket of")) : NO_SUCH; }
export async function undoScan(ticket: string) { return isId(ticket) ? sports("entries", SQL`undo_scan($1)`, [ticket], "Check-in undone. The ticket works again.", ticketAsk("undoScan", ticket, "Undo the check-in of")) : NO_SUCH; }
export interface Scan { result: "valid" | "used" | "invalid"; message: string; ticket?: string; name?: string; college_number?: string; campus?: string; team?: string; sport?: string; used_at?: string; used_by?: string }
/** Marking a ticket as used does not wait: people are standing at the gate, and the ticket itself was approved. */
export async function scanTicket(code: string): Promise<Scan | null> {
  try {
    const user = await authorise("entries");
    if (!(await limit(`scan:${user.id}`, 300, 600))) return { result: "invalid", message: "Too many scans. Wait a minute." };
    return (await asUser(user.id, (sql) => sql<{ r: Scan }>(SQL`select app.scan_ticket($1) as r`, [String(code).slice(0, 100)])))[0]!.r;
  } catch (e) { if (!(e instanceof ForbiddenError)) console.error(e); return null; }
}
export async function setCoordinatorSports(userId: string, events: string[]) { return isId(userId) && z.array(z.uuid()).max(200).safeParse(events).success ? sports("users", SQL`set_coordinator_sports($1,$2::text::uuid[])`, [userId, `{${events.join()}}`], "Sports updated. It applies immediately.") : NO_SUCH; }

/* ---------- approvals ---------- */
/** Only the changed fields were stored, so whatever else changed in the meantime stays as it is. */
const editRecord = (key: string, recordId: string, next: FormValues) => run(async () => {
  const r = resource(key), user = await authorise("users");
  const [row] = r ? await asUser(user.id, (sql) => sql<Row>(SQL`select * from ${table(r.table)} where id = $1`, [id.parse(recordId)])) : [];
  return r && row ? saveRecord(key, recordId, { ...toForm(r.fields, row), ...next }, new Date(row.updated_at as string).toISOString()) : bad("This record no longer exists.");
});
const editHomepage = (next: FormValues) => run(async () => { const user = await authorise("users"); return saveSetting("homepage", { ...(await asUser(user.id, homepageNow)), ...next }); });
const editRegistration = (eventId: string | null, next: FormValues) => run(async () => { const user = await authorise("users"); return saveRegistration(eventId, { ...(await asUser(user.id, (sql) => registrationNow(sql, eventId))), ...next }); });
const addRecord = (key: string, values: FormValues) => saveRecord(key, null, values, null);
const APPROVED: Record<string, (...args: never[]) => Promise<Result>> = { addRecord, editRecord, editHomepage, editRegistration, deleteRecord, setStatus, restoreRevision, makeCurrent, editMedia, deleteMedia, openSports, saveSport, saveCampus, mergeCampus, allowAnyEmail, approveEmail, unapproveEmail, checkId, decideEntry, reissueTicket, undoScan };
export async function approveRequest(requestId: string): Promise<Result> {
  return run(async () => {
    const user = await authorise("users");
    const [a] = await asUser(user.id, (sql) => sql<{ action: string; args: unknown[] }>(SQL`select action, args from public.approvals where id = $1 and status = 'waiting'`, [id.parse(requestId)]));
    if (!a) return bad("This request is already settled. Reload the page.");
    if (!Object.hasOwn(APPROVED, a.action)) return bad("This kind of change cannot be approved here. Decline it and make the change yourself.");
    const r = await carryOut(requestId, () => APPROVED[a.action]!(...(a.args as never[])));
    return r.ok ? good("Approved. The change is made.") : bad(`This could not be approved: ${r.message}`);
  });
}
export async function declineRequest(requestId: string, note: string): Promise<Result> {
  return run(async () => { const user = await authorise("users"); await asUser(user.id, (sql) => sql(SQL`select app.settle_approval($1, false, $2)`, [id.parse(requestId), String(note)])); return good("Declined. The person who asked can see your reason."); });
}
export async function withdrawRequest(requestId: string): Promise<Result> {
  return run(async () => { const user = await getUser(); if (!user) throw new ForbiddenError(); await asUser(user.id, (sql) => sql(SQL`select app.withdraw_approval($1)`, [id.parse(requestId)])); return good("Taken back. Nothing was changed."); });
}

/* ---------- people ---------- */
export async function setUserAccess(userId: string, role: string, active: boolean): Promise<Result> {
  return run(async () => {
    const user = await authorise("users");
    const p = z.union([z.literal(""), z.enum(ROLES)]).safeParse(role);
    if (!p.success) return bad("Unknown role.");
    const [who] = await asUser(user.id, async (sql) => { await sql(SQL`select app.set_user_access($1, $2, $3)`, [id.parse(userId), p.data || null, active === true]); return sql<{ email: string }>(SQL`select email from public.profiles where id = $1`, [userId]); });
    securityEvent("access_changed", { actor: user.email, who: who?.email, detail: `${p.data || "no role"}${active ? "" : ", switched off"}` });
    return good("Access updated. It applies immediately.");
  });
}
/**
 * Deletes someone's account for good. First their access is taken away by the database's own rules (a Super Admin only, who proved it is them lately, and never
 * the last one), which also signs them out and writes it in the activity log; then the account goes. What they made stays. Someone who also registered for sports
 * is refused, because their entries, and their team's, would go with the account.
 */
export async function deleteUser(userId: string): Promise<Result> {
  return run(async () => {
    const user = await authorise("users"), who = id.parse(userId);
    if (who === user.id) return bad("You cannot delete your own account. Ask another Super Admin.");
    const live = backend() !== "supabase" ? null : await import("@/lib/auth/supabase"); live?.supabaseAdmin(); // without the key nothing is changed at all
    const gone = await asUser(user.id, async (sql) => {
      await sql(SQL`select app.require_fresh()`);
      const [p] = await sql<{ email: string; plays: boolean }>(SQL`select email, exists (select 1 from public.sport_members m where m.user_id = p.id) as plays from public.profiles p where id = $1`, [who]);
      if (p && !p.plays) await sql(SQL`select app.set_user_access($1, null, false)`, [who]);
      return p;
    });
    if (!gone) return { ...bad("That account is already gone."), stale: true };
    if (gone.plays) return bad("This person is also registered for sports, and deleting the account would delete their entries. Choose No role instead: they lose the dashboard and keep their entries.");
    try { await (live ? live.supabaseDelete(who, gone.email) : backend() === "aws" ? (await import("@/lib/auth/aws")).awsDelete(user.id, who, gone.email) : (await import("@/lib/auth/local")).localDelete(who)); }
    catch (e) { console.error("Account not deleted:", e); return { ...bad("Their access is off and they are signed out, but the account could not be deleted. Try again."), stale: true }; }
    securityEvent("account_deleted", { actor: user.email, who: gone.email });
    return good("Account deleted.");
  });
}
/** Whether someone needs a code from an authenticator app. The database refuses it for a Super Admin's own role, and to anyone who did not prove lately that it is them. */
export async function setStepNeeded(userId: string, needed: boolean): Promise<Result> {
  return run(async () => {
    const user = await authorise("users");
    const [who] = await asUser(user.id, async (sql) => { await sql(SQL`select app.set_step_needed($1, $2)`, [id.parse(userId), needed === true]); return sql<{ email: string }>(SQL`select email from public.profiles where id = $1`, [userId]); });
    securityEvent("second_step_choice", { actor: user.email, who: who?.email, detail: needed === true ? "needed" : "not needed" });
    return good(needed === true ? "Saved. They need the authenticator app from their next click." : "Saved. They can sign in without the authenticator app.");
  });
}
const PASS_ON = "Give them this setup code yourself, face to face or by phone, and not in the same message as a password. It is shown only now, works for three days, and lets them set up an authenticator app when they sign in.";
/** For someone who has no authenticator app yet: without this code, a stolen password could register a stranger's phone. */
export async function giveSetupCode(userId: string): Promise<Result> {
  return run(async () => {
    const user = await authorise("users");
    const [who] = await asUser(user.id, (sql) => sql<{ email: string; code: string | null }>(SQL`select email, app.give_setup_code(id) as code from public.profiles where id = $1`, [id.parse(userId)]));
    if (!who?.code) return bad("Their authenticator app is set up already. Use Reset app if they lost it.");
    securityEvent("setup_code_given", { actor: user.email, who: who.email });
    return good(PASS_ON, { setupCode: who.code });
  });
}
/** For someone who lost their phone and their recovery codes. They set up a new authenticator app at their next sign-in. */
export async function resetSecondStep(userId: string): Promise<Result> {
  return run(async () => {
    const user = await authorise("users");
    const [who] = await asUser(user.id, async (sql) => { await sql(SQL`select app.reset_second_step($1)`, [id.parse(userId)]); return sql<{ email: string; code: string }>(SQL`select email, app.give_setup_code(id) as code from public.profiles where id = $1`, [userId]); });
    securityEvent("second_step_reset", { actor: user.email, who: who?.email });
    return good("Done. They are signed out. " + PASS_ON, { setupCode: who?.code });
  });
}
export async function inviteUser(_: Result | null, form: FormData): Promise<Result> {
  return run(async () => {
    const user = await authorise("users");
    const p = z.object({ email: z.email("That email address looks incomplete").max(200), name: z.string().trim().min(1, "Add their name").max(80), role: z.enum(ROLES) }).safeParse(Object.fromEntries(form));
    if (!p.success) return invalid(p.error);
    const { email, name, role } = p.data;
    await asUser(user.id, (sql) => sql(SQL`select app.require_fresh()`)); // before the account exists, not after
    // someone who has only ever signed in as a sports player is not in the list on this page, so adding them here gives that account the role
    const [known] = await asUser(user.id, (sql) => sql<{ id: string; listed: boolean }>(SQL`select id, role_id is not null or not is_participant as listed from public.profiles where lower(email) = $1`, [email.toLowerCase()]));
    if (known?.listed) return bad("That person already has an account. Change their role in the list below.", { email: "Already in the list" });
    const local = backend() === "local" ? await import("@/lib/auth/local") : null, aws = backend() === "aws" ? await import("@/lib/auth/aws") : null, live = local || aws ? null : await import("@/lib/auth/supabase");
    const secret = known ? await (local ? local.localFirstPassword(known.id) : aws ? aws.awsFirstPassword(user.id, known.id, email) : live!.supabaseFirstPassword(known.id, email)) : await (local ? local.localInvite(email, name) : aws ? aws.awsInvite(user.id, email, name) : live!.supabaseInvite(email, name));
    const setupCode = await asUser(user.id, async (sql) => { const [row] = await sql<{ id: string }>(SQL`select id from public.profiles where email = $1`, [email.toLowerCase()]); await sql(SQL`select app.set_user_access($1, $2, true)`, [row!.id, role]); await sql(SQL`select app.gave_first_password($1)`, [row!.id]); return SECOND_STEP.includes(role) ? (await sql<{ c: string | null }>(SQL`select app.give_setup_code($1) as c`, [row!.id]))[0]?.c ?? undefined : undefined; });
    securityEvent("account_created", { actor: user.email, who: email, detail: role });
    return good(`${known ? "This person had signed in as a sports player, and now has this role too." : "Account created."} Pass on this first password yourself: it is shown only now and works for three days. They sign in at /vitapadmins/login and choose their own. With a campus address they can also just use Google.`, { secret, setupCode });
  });
}
