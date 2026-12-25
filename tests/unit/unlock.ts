import type { PGlite } from "@electric-sql/pglite";
/** Takes away the lock that lets only a Super Admin's change stay, for tests about what each role may ask for. The lock has its own tests: approvals.test.ts. */
export async function unlock(pg: PGlite) {
  const { rows } = await pg.query<{ t: string }>("select tgrelid::regclass::text as t from pg_trigger where tgname = 'needs_super'");
  if (rows.length < 20) throw new Error("the lock is missing");
  for (const { t } of rows) await pg.exec(`drop trigger needs_super on ${t}`);
}
