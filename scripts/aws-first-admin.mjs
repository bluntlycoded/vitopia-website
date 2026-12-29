// Makes the first Super Admin on the AWS backend, with a first password and a setup code. Works only while there is none. Needs Node 24 (it reads the website's own password code).
// node --env-file=.env.aws-admin scripts/aws-first-admin.mjs person@example.com "Their Name" [username]
import { randomBytes } from "node:crypto";
import { hashPassword } from "../src/lib/auth/password.ts";
import { connect } from "./connect.mjs";
const [email, name, username] = process.argv.slice(2);
if (!email?.includes("@") || !name || !process.env.DATABASE_ADMIN_URL) throw new Error('Usage: aws-first-admin.mjs <email> "<name>" [username] with DATABASE_ADMIN_URL set');
const password = randomBytes(12).toString("base64url"), hash = await hashPassword(password), sql = connect(process.env.DATABASE_ADMIN_URL);
try {
  const code = await sql.begin(async (t) => {
    await t`lock table public.profiles in share row exclusive mode`;
    const [{ n }] = await t`select count(*)::int as n from public.profiles p join public.roles r on r.id = p.role_id where r.slug = 'super_admin' and p.is_active`;
    if (n) throw new Error("A Super Admin already exists. Use /vitapadmins/users instead.");
    const [u] = await t`insert into auth.users(email, encrypted_password, raw_user_meta_data) values (${email.toLowerCase()}, ${hash}, ${t.json({ display_name: name })}) on conflict (email) do update set encrypted_password = excluded.encrypted_password returning id`;
    await t`delete from auth.sessions where user_id = ${u.id}`;
    await t`update public.profiles set role_id = (select id from public.roles where slug = 'super_admin'), username = coalesce(${username?.toLowerCase() ?? null}, username), first_password_until = now() + interval '3 days' where id = ${u.id}`;
    return (await t`select app.make_setup_code(${u.id}) as c`)[0].c;
  });
  console.log(`${email} is now Super Admin. Shown only now, and good for three days:\nFirst password: ${password}\nSetup code for the authenticator app: ${code}`);
} finally { await sql.end(); }
