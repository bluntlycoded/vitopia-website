import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { asUser } from "@/lib/database/client";
import { backend } from "@/lib/env";
import { googleUserId } from "./google-session";
import { can, type Area, type Role } from "./permissions";

export interface AppUser { id: string; email: string; name: string; role: Role | null }

async function currentUserId(): Promise<string | null> {
  const google = await googleUserId(); if (google) return google;
  if (backend() === "local") return (await import("./local")).localUserId();
  return (await import("./supabase")).supabaseUserId();
}

/** Role comes from the database on every request, never from a token or cookie, so demotions apply immediately. */
export const getUser = cache(async (): Promise<AppUser | null> => {
  const id = await currentUserId();
  if (!id) return null;
  const [p] = await asUser(id, (sql) =>
    sql<{ email: string; display_name: string; role: Role | null; is_active: boolean }>(
      "select p.email, p.display_name, p.is_active, r.slug as role from public.profiles p left join public.roles r on r.id = p.role_id where p.id = $1", [id]));
  if (!p || !p.is_active) return null;
  return { id, email: p.email, name: p.display_name || p.email, role: p.role };
});

export async function requireStaff(): Promise<AppUser & { role: Role }> {
  const user = await getUser();
  if (!user) redirect("/vitapadmins/login");
  if (!user.role) redirect("/vitapadmins/no-access");
  return user as AppUser & { role: Role };
}

export class ForbiddenError extends Error {
  constructor() { super("Your role does not allow this change."); this.name = "ForbiddenError"; }
}
/** For server actions: throws instead of redirecting. */
export async function authorise(area: Area): Promise<AppUser & { role: Role }> {
  const user = await getUser();
  if (!user || !can(user.role, area)) throw new ForbiddenError();
  return user as AppUser & { role: Role };
}
