import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { claims as real } from "@/lib/database/claims";
/** The cookie hash each test person would have after the second step of signing in. */
export const stepOf = (userId: string) => createHash("sha256").update(userId).digest("hex");
/** What the server tells the database, for someone who has passed the second step (see passAll). */
export const claims = (s: { role: string; userId: string | null }) => real({ ...s, step: s.userId && stepOf(s.userId) });
/** Everybody has just passed the second step. */
export async function passAll(pg: Pick<PGlite, "query">) {
  for (const { id } of (await pg.query<{ id: string }>("select id from public.profiles")).rows) await pg.query("insert into app.mfa_passes(token_hash, user_id) values ($1, $2) on conflict (token_hash) do update set verified_at = now()", [stepOf(id), id]);
}
