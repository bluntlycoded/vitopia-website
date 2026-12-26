import { createHmac } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { expect, it } from "vitest";
import { scram, statements } from "../../scripts/backup-secrets.mjs";
it("a password is stored the way Postgres stores it (the example of RFC 7677)", () => {
  const server = scram("pencil", Buffer.from("W22ZaJ0SNY7soEsUEjb6gQ==", "base64")).split(":").pop()!, r = "rOprNGfwEbeRWgbNEkqO", all = `${r}%hvYDpWUa2RaTCAfuxFIlj)hNlF$k0`;
  expect(createHmac("sha256", Buffer.from(server, "base64")).update(`n=user,r=${r},r=${all},s=W22ZaJ0SNY7soEsUEjb6gQ==,i=4096,c=biws,r=${all}`).digest("base64")).toBe("6rriTRBi23WpRR/wtup+mMhUZUn/dB5nLTJRsjl95G4=");
});
it("the backup's sign-in can be made, and given a new password later", async () => {
  const pg = new PGlite(); await pg.exec("create schema app; create table app.audit_trail (a int); create function app.audit_hash(app.audit_trail) returns text language sql as 'select null::text'");
  const kept = async () => (await pg.query<{ p: string }>("select rolpassword p from pg_authid where rolname = 'backup_reader'")).rows[0]!.p, one = scram("a"), two = scram("b");
  await pg.exec(statements(one, false)); expect(await kept()).toBe(one); await pg.exec(statements(two, true)); expect(await kept()).toBe(two);
}, 60_000);
