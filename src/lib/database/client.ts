import "server-only";
import { backend, env } from "@/lib/env";
import { stepHash } from "@/lib/auth/step-cookie";
import { databaseAddress, tlsFor } from "../../../scripts/db-tls.mjs";
import { patiently } from "./busy";
import { claims } from "./claims";
import { SQL, textOf, type Query } from "./query";

export type Row = Record<string, unknown>;
/** Runs one statement of our own (see query.ts). Values are always bound, never written into it. */
export type Sql = <T = Row>(text: Query, params?: unknown[]) => Promise<T[]>;

interface Driver {
  /** Runs fn in one transaction. With a role, RLS applies: the database decides, whichever company runs it. */
  tx<T>(session: { role: "anon" | "authenticated" | "vote_desk" | "google_desk" | "account_desk"; userId: string | null; step?: string | null } | "system", fn: (sql: Sql) => Promise<T>): Promise<T>;
}

// the time limits come first: afterwards the role is a small one. A stuck query must not hold one of the few connections
const SESSION_SQL = SQL`select set_config('statement_timeout', '10000', true), set_config('lock_timeout', '5000', true), set_config('request.jwt.claims', $1, true), set_config('role', $2, true)`;

/** Supabase or AWS: a Postgres server either way. */
async function postgresDriver(): Promise<Driver> {
  const { default: postgres } = await import("postgres");
  const url = databaseAddress(env.databaseUrl()), aws = backend() === "aws", copies = aws && !env.ownServer(), pg = postgres(url, {
    ssl: tlsFor(url), // encrypted, and only with a server that proves it is the right one
    prepare: false, // required by the transaction pooler
    max: copies ? 1 : aws ? 10 : 5, // on AWS there is no pooler in between, and every copy of the server counts towards the database's own limit. A server of our own is the only copy, and serves everybody
    idle_timeout: aws ? 10 : 20,
    connect_timeout: aws ? 5 : 10,
    // Amazon freezes a copy of the server between two visitors, and a frozen copy cannot hang up by itself. The database does it, or lines nobody uses fill it up
    ...(aws && { connection: { idle_session_timeout: 30_000, idle_in_transaction_session_timeout: 15_000 } }),
    max_lifetime: 1800,
    types: { date: { to: 1184, from: [1114, 1184], serialize: (x: unknown) => String(x), parse: (x: string) => new Date(x).toISOString() } },
  });
  return {
    tx: (session, fn) =>
      patiently((started) => pg.begin(async (t) => {
        // the library calls it "unsafe" because it takes text. textOf() lets through only statements from our own source; this is the one place that may use it (eslint.config.mjs)
        const sql: Sql = async <T,>(text: Query, params: unknown[] = []) => (await t.unsafe(textOf(text), params as never[])) as unknown as T[];
        if (session !== "system") await sql(SESSION_SQL, [claims(session), session.role]);
        started();
        return fn(sql);
      }) as unknown as Promise<never>),
  };
}

async function localDriver(): Promise<Driver> {
  const { openLocalDatabase } = await import("./local");
  const pg = await openLocalDatabase();
  return {
    tx: (session, fn) =>
      pg.transaction(async (t) => {
        const sql: Sql = async <T,>(text: Query, params: unknown[] = []) => (await t.query<T>(textOf(text), params)).rows;
        if (session !== "system") await sql(SESSION_SQL, [claims(session), session.role]);
        return fn(sql);
      }) as unknown as Promise<never>,
  };
}

const store = globalThis as unknown as { __vitopiaDriver?: Promise<Driver> };
function driver(): Promise<Driver> {
  store.__vitopiaDriver ??= (backend() === "local" ? localDriver() : postgresDriver()).catch((e) => {
    store.__vitopiaDriver = undefined; // allow a retry after a transient failure
    throw e;
  });
  return store.__vitopiaDriver;
}

/** Anonymous visitor: sees only what RLS exposes to the public. */
export const asPublic = async <T,>(fn: (sql: Sql) => Promise<T>) => (await driver()).tx({ role: "anon", userId: null }, fn);
/** Signed-in person: RLS decides what they may read and write. */
export const asUser = async <T,>(userId: string, fn: (sql: Sql) => Promise<T>) => (await driver()).tx({ role: "authenticated", userId, step: await stepHash() }, fn);
/** The T-shirt vote: this role can cast one vote or ask whether someone has voted, and nothing else. */
export const asVoteDesk = async <T,>(fn: (sql: Sql) => Promise<T>) => (await driver()).tx({ role: "vote_desk", userId: null }, fn);
/** The server's own sign-in work: Google sessions, the second step, rate limits and the sign-in log, and nothing else. userId: on whose behalf. */
export const asGoogleDesk = async <T,>(fn: (sql: Sql) => Promise<T>, userId: string | null = null) => (await driver()).tx({ role: "google_desk", userId }, fn);
/** Signing people in when their accounts are in our own database (AWS): only the functions in supabase/aws/90_accounts.sql. userId: on whose behalf. */
export const asAccountDesk = async <T,>(fn: (sql: Sql) => Promise<T>, userId: string | null = null) => {
  if (backend() !== "aws") throw new Error("Only the AWS backend keeps accounts itself");
  return (await driver()).tx({ role: "account_desk", userId }, fn);
};
/** Bypasses RLS. Only the local auth adapter may use this. */
export const asLocalSystem = async <T,>(fn: (sql: Sql) => Promise<T>) => {
  if (backend() !== "local") throw new Error("System access exists only in the local backend");
  return (await driver()).tx("system", fn);
};
