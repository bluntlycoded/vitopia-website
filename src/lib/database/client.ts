import "server-only";
import { backend, env } from "@/lib/env";

export type Row = Record<string, unknown>;
export type Sql = <T = Row>(text: string, params?: unknown[]) => Promise<T[]>;

interface Driver {
  /** Runs fn in one transaction. With a role, RLS applies exactly as it would through Supabase. */
  tx<T>(session: { role: "anon" | "authenticated" | "vote_desk" | "google_desk"; userId: string | null } | "system", fn: (sql: Sql) => Promise<T>): Promise<T>;
}

const SESSION_SQL = "select set_config('request.jwt.claims', $1, true), set_config('role', $2, true)";
/** No one signed in means no "sub" at all: Supabase's auth.uid() fails on an empty one. */
const claims = (s: { role: string; userId: string | null }) => JSON.stringify({ ...(s.userId && { sub: s.userId }), role: s.role });

async function supabaseDriver(): Promise<Driver> {
  const { default: postgres } = await import("postgres");
  const pg = postgres(env.databaseUrl(), {
    prepare: false, // required by the transaction pooler
    max: 5,
    idle_timeout: 20,
    types: { date: { to: 1184, from: [1114, 1184], serialize: (x: unknown) => String(x), parse: (x: string) => new Date(x).toISOString() } },
  });
  return {
    tx: (session, fn) =>
      pg.begin(async (t) => {
        const sql: Sql = async <T,>(text: string, params: unknown[] = []) => (await t.unsafe(text, params as never[])) as unknown as T[];
        if (session !== "system") await sql(SESSION_SQL, [claims(session), session.role]);
        return fn(sql);
      }) as unknown as Promise<never>,
  };
}

async function localDriver(): Promise<Driver> {
  const { openLocalDatabase } = await import("./local");
  const pg = await openLocalDatabase();
  return {
    tx: (session, fn) =>
      pg.transaction(async (t) => {
        const sql: Sql = async <T,>(text: string, params: unknown[] = []) => (await t.query<T>(text, params)).rows;
        if (session !== "system") await sql(SESSION_SQL, [claims(session), session.role]);
        return fn(sql);
      }) as unknown as Promise<never>,
  };
}

const store = globalThis as unknown as { __vitopiaDriver?: Promise<Driver> };
function driver(): Promise<Driver> {
  store.__vitopiaDriver ??= (backend() === "local" ? localDriver() : supabaseDriver()).catch((e) => {
    store.__vitopiaDriver = undefined; // allow a retry after a transient failure
    throw e;
  });
  return store.__vitopiaDriver;
}

/** Anonymous visitor: sees only what RLS exposes to the public. */
export const asPublic = async <T,>(fn: (sql: Sql) => Promise<T>) => (await driver()).tx({ role: "anon", userId: null }, fn);
/** Signed-in person: RLS decides what they may read and write. */
export const asUser = async <T,>(userId: string, fn: (sql: Sql) => Promise<T>) => (await driver()).tx({ role: "authenticated", userId }, fn);
/** The T-shirt vote: this role can cast one vote or ask whether someone has voted, and nothing else. */
export const asVoteDesk = async <T,>(fn: (sql: Sql) => Promise<T>) => (await driver()).tx({ role: "vote_desk", userId: null }, fn);
/** Google sign-in: this role can open, look up and end a session, and nothing else. */
export const asGoogleDesk = async <T,>(fn: (sql: Sql) => Promise<T>) => (await driver()).tx({ role: "google_desk", userId: null }, fn);
/** Bypasses RLS. Only the local auth adapter may use this. */
export const asLocalSystem = async <T,>(fn: (sql: Sql) => Promise<T>) => {
  if (backend() !== "local") throw new Error("System access exists only in the local backend");
  return (await driver()).tx("system", fn);
};
