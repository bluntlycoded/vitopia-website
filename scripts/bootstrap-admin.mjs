// Promotes an existing Supabase Auth user to Super Admin. Works only while there is no Super Admin yet.
// Usage: node --env-file=.env.local scripts/bootstrap-admin.mjs person@example.com [username]
import { connect } from "./connect.mjs";
const email = process.argv[2], username = process.argv[3]?.toLowerCase() ?? null;
if (!email || !process.env.DATABASE_URL) throw new Error("Usage: bootstrap-admin.mjs <email> [username] with DATABASE_URL set");
const sql = connect();
try {
  const [{ n }] = await sql`select count(*)::int as n from profiles p join roles r on r.id = p.role_id where r.slug = 'super_admin' and p.is_active`;
  if (n > 0) throw new Error("A Super Admin already exists. Use /vitapadmins/users instead.");
  const rows = await sql`update profiles set role_id = (select id from roles where slug = 'super_admin'), username = coalesce(${username}, username) where lower(email) = lower(${email}) returning id, email`;
  if (!rows.length) throw new Error("No such user. Create them in Supabase Auth first.");
  const [{ code }] = await sql`select app.make_setup_code(${rows[0].id}) as code`;
  console.log(rows[0].email, "is now Super Admin.", code ? `Setup code for the authenticator app, shown only now: ${code}` : "The authenticator app is set up already.");
} finally { await sql.end(); }
