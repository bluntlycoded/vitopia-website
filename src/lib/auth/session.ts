import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { asUser } from "@/lib/database/client";
import { backend } from "@/lib/env";
import { securityEvent } from "@/lib/security-log";
import { googleUserId } from "./google-session";
import { can, type Area, type Role } from "./permissions";
import { SQL } from "@/lib/database/query";

/** What still stands between someone and their role: a password of their own, setting up the second step, or passing it. */
export type Todo = "password" | "enrol" | "verify";
export interface AppUser { id: string; email: string; name: string; /** Null for no role, and also while something is still to do: a role counts only after that. */ role: Role | null; todo: Todo | null; /** With a password still to choose: an authenticator app comes right after it. */ appNext: boolean }

/** Staff sign in again after this long, however busy the browser has been. */
const STAFF_HOURS = 12;
async function current(): Promise<{ id: string; since: number | null; google: boolean } | null> {
  const google = await googleUserId(); if (google) return { id: google, since: null, google: true }; // ends by itself after 8 hours
  if (backend() === "local") { const id = await (await import("./local")).localUserId(); return id ? { id, since: null, google: false } : null; } // so does this
  const s = backend() === "aws" ? await (await import("./aws")).awsSession() : await (await import("./supabase")).supabaseSession(); return s && { ...s, google: false };
}

/** Role comes from the database on every request, never from a token or cookie, so demotions apply immediately. */
export const getUser = cache(async (): Promise<AppUser | null> => {
  const me = await current();
  if (!me) return null;
  const [p] = await asUser(me.id, (sql) => sql<{ email: string; name: string; role: Role | null; active: boolean; step: "verify" | "enrol" | null; first_password_until: string | null }>(SQL`select email, name, role, active, step, first_password_until from app.my_access()`));
  if (!p || !p.active) return null;
  if (p.role && me.since !== null && Date.now() - me.since > STAFF_HOURS * 3_600_000) return null;
  const first = me.google ? null : p.first_password_until; // Google vouched for them: the first password was never used
  if (first && new Date(first) < new Date()) return null;
  const todo: Todo | null = p.step === "verify" ? "verify" : first ? "password" : p.step;
  return { id: me.id, email: p.email, name: p.name || p.email, role: todo ? null : p.role, todo, appNext: todo === "password" && p.step === "enrol" };
});
export const todoPath = (t: Todo) => (t === "password" ? "/password" : "/verify");

export async function requireStaff(): Promise<AppUser & { role: Role }> {
  const user = await getUser();
  if (!user) redirect("/vitapadmins/login");
  if (user.todo) redirect(`/vitapadmins${todoPath(user.todo)}`);
  if (!user.role) redirect("/vitapadmins/no-access");
  return user as AppUser & { role: Role };
}

export class ForbiddenError extends Error {
  constructor() { super("Your role does not allow this change."); this.name = "ForbiddenError"; }
}
/** For server actions: throws instead of redirecting. */
export async function authorise(area: Area): Promise<AppUser & { role: Role }> {
  const user = await getUser();
  if (!user || !can(user.role, area)) { if (user) securityEvent("refused", { actor: user.email, detail: area }); throw new ForbiddenError(); }
  return user as AppUser & { role: Role };
}
