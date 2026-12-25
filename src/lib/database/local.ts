import "server-only";
import { mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite, types } from "@electric-sql/pglite";
import { env } from "@/lib/env";
import { hashPassword } from "@/lib/auth/password";

const root = process.cwd();
const sqlDir = path.join(root, "supabase");

export const LOCAL_ACCOUNTS = [
  ["super@vitopia.test", "Local Super Admin", "super_admin"],
  ["admin@vitopia.test", "Local Admin", "admin"],
  ["events@vitopia.test", "Local Event Admin", "event_admin"],
  ["media@vitopia.test", "Local Media Admin", "media_admin"],
  ["content@vitopia.test", "Local Content Admin", "content_admin"],
  ["viewer@vitopia.test", "Local Viewer", "viewer"],
  ["coordinator@vitopia.test", "Local Coordinator", "coordinator"],
  ["norole@vitopia.test", "Local User Without Role", null],
] as const;

/** Opens the on-disk PGlite database, applying any missing migrations and seeding it the first time. */
export async function openLocalDatabase(): Promise<PGlite> {
  const dir = path.resolve(/* turbopackIgnore: true */ root, env.localDir(), "pg");
  await mkdir(dir, { recursive: true });
  const pg = await PGlite.create(dir, {
    parsers: { [types.TIMESTAMPTZ]: (v: string) => new Date(v).toISOString(), [types.DATE]: (v: string) => v },
  });
  await pg.exec("create schema if not exists app; create table if not exists app.migrations (name text primary key, applied_at timestamptz default now())");
  const done = new Set((await pg.query<{ name: string }>("select name from app.migrations")).rows.map((r) => r.name));
  if (!done.size) await pg.exec(await readFile(path.join(sqlDir, "local", "00_supabase_shim.sql"), "utf8"));
  const files = (await readdir(path.join(sqlDir, "migrations"))).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    if (done.has(f)) continue;
    await pg.transaction(async (t) => {
      await t.exec(await readFile(path.join(sqlDir, "migrations", f), "utf8"));
      await t.query("insert into app.migrations(name) values ($1)", [f]);
    });
  }
  await pg.exec("create table if not exists auth.local_codes (email text primary key, code_hash text not null, expires_at timestamptz not null, tries int not null default 0)"); // sports sign-in codes
  const seeded = (await pg.query<{ n: number }>("select count(*)::int as n from public.themes")).rows[0]?.n;
  if (!seeded) await pg.exec(await readFile(path.join(sqlDir, "seed.sql"), "utf8"));
  const users = (await pg.query<{ n: number }>("select count(*)::int as n from auth.users")).rows[0]?.n;
  if (!users) {
    const hash = await hashPassword(env.localAdminPassword());
    for (const [email, name, role] of LOCAL_ACCOUNTS) {
      await pg.query("insert into auth.users(email, encrypted_password, raw_user_meta_data) values ($1,$2,$3)", [email, hash, { display_name: name }]);
      if (role) await pg.query("update public.profiles set role_id = (select id from public.roles where slug = $1) where email = $2", [role, email]);
    }
  }
  return pg;
}
