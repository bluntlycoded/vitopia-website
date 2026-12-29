import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import type { Result } from "@/app/admin/actions";
import type { AppUser } from "@/lib/auth/session";
import { asUser, type Sql } from "@/lib/database/client";
import type { Field } from "./resources";
import type { FormValues } from "./schema";
import type { Option, Options } from "./data";
import { formatIst, istToUtc } from "@/lib/time";
import { SQL } from "@/lib/database/query";

export interface Change { label: string; from?: string; to: string; image?: string }
/** How to ask for a change: the action to run once it is approved, and what the Super Admin reads before deciding. */
export interface Ask { action: string; target?: string; about: (sql: Sql) => Promise<About> }
interface About { title: string; args: unknown[]; changes?: Change[]; same?: boolean }
export interface Request { id: string; title: string; changes: Change[]; status: "waiting" | "approved" | "declined" | "withdrawn"; note: string; asker: string; asker_role: string; asked_at: string; settled_at: string | null; settler: string | null }

const approving = new AsyncLocalStorage<{ id: string; kept: boolean }>();
class Undo extends Error { constructor(readonly result: Result, readonly about?: About) { super("undone on purpose"); } }

/**
 * Every change to the website goes through here. A Super Admin's is kept. Anyone else's is tried under their own permissions,
 * undone, and stored as a request. The database refuses to keep it in any case (app.needs_super).
 */
export async function save(user: AppUser, ask: Ask | null, change: (sql: Sql) => Promise<Result>): Promise<Result> {
  if (user.role === "super_admin") {
    const a = approving.getStore();
    if (!a) return asUser(user.id, change);
    try { return await asUser(user.id, async (sql) => { await sql(SQL`select app.settle_approval($1, true, '')`, [a.id]); const r = await change(sql); if (!r.ok) throw new Undo(r); return r; }).then((r) => { a.kept = true; return r; }); }
    catch (e) { if (e instanceof Undo) return e.result; throw e; }
  }
  if (!ask) return { ok: false, message: "Your role does not allow this change." };
  let done: Undo;
  try { done = await asUser<Undo>(user.id, async (sql) => { const about = await ask.about(sql), r = about.same ? { ok: false, message: "Nothing has changed, so there is nothing to approve." } : await change(sql); throw new Undo(r, about); }); }
  catch (e) { if (!(e instanceof Undo)) throw e; done = e; }
  if (!done.result.ok || !done.about) return done.result;
  const { title, args, changes = [] } = done.about;
  await asUser(user.id, (sql) => sql(SQL`select app.ask_approval($1, $2::text::jsonb, $3, $4, $5::text::jsonb)`, [ask.action, JSON.stringify(args), ask.target ?? "", title, JSON.stringify(changes)]));
  return { ok: true, waiting: true, message: "Sent to a Super Admin. It takes effect once they approve it." };
}
/** Runs the stored change as the Super Admin who approves it. Settling the request and making the change are one transaction. */
export async function carryOut(id: string, run: () => Promise<Result>): Promise<Result> {
  const a = { id, kept: false }, r = await approving.run(a, run);
  return r.ok && !a.kept ? { ok: false, message: "That did not save. Try again." } : r;
}

const text = (v: unknown) => String(v ?? "").replace(/\r\n/g, "\n").trim();
export const changed = (fields: Field[], now: FormValues, next: FormValues): FormValues => Object.fromEntries(fields.filter((f) => (f.type === "bool" ? !!now[f.name] !== !!next[f.name] : text(now[f.name]) !== text(next[f.name]))).map((f) => [f.name, next[f.name]!]));
/** The changed fields in words. Without the present values it is a new record, and only what is filled in is listed. */
export function inWords(fields: Field[], next: FormValues, now: FormValues | null, options: Options | null, media: { id: string; url: string; alt: string }[]): Change[] {
  const say = (f: Field, v: unknown) => {
    if (f.type === "bool") return v ? "Yes" : "No";
    if (!text(v)) return "Empty";
    if (f.type === "datetime") { const t = istToUtc(String(v)); return t ? `${formatIst(t, "dateTime")} (IST)` : text(v); }
    if (f.type === "media") return media.find((m) => m.id === v)?.alt ?? "A picture";
    return ((f.ref ? options?.[f.ref] : f.options) as Option[] | undefined)?.find((o) => o.value === v)?.label ?? text(v);
  };
  return fields.filter((f) => f.name in next && (now || (f.type === "bool" ? next[f.name] : text(next[f.name])))).map((f) => ({ label: f.label, ...(now && { from: say(f, now[f.name]) }), to: say(f, next[f.name]), ...(f.type === "media" && { image: media.find((m) => m.id === next[f.name])?.url }) }));
}
const COLUMNS = SQL`a.id, a.title, a.changes, a.status, a.note, a.asker, a.asker_role, a.asked_at, a.settled_at, p.display_name as settler from public.approvals a left join public.profiles p on p.id = a.settled_by`;
/** Someone's own requests, or everyone's for a Super Admin: the database decides which. */
export const requests = (userId: string) => asUser(userId, async (sql) => ({ waiting: await sql<Request>(SQL`select ${COLUMNS} where a.status = 'waiting' order by a.asked_at limit 200`), settled: await sql<Request>(SQL`select ${COLUMNS} where a.status <> 'waiting' order by a.settled_at desc limit 30`) }));
export const waitingCount = async (userId: string) => (await asUser(userId, (sql) => sql<{ n: number }>(SQL`select count(*)::int as n from public.approvals where status = 'waiting'`)))[0]!.n;
/** Open requests about these records, and refusals of the last week. */
export const about = (userId: string, targets: string[]) => asUser(userId, (sql) => sql<Request>(SQL`select ${COLUMNS} where a.target = any($1) and (a.status = 'waiting' or a.status = 'declined' and a.settled_at > now() - interval '7 days') order by a.asked_at desc limit 10`, [targets]));
