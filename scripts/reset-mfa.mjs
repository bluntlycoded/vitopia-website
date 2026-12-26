// The way back in when the only Super Admin has lost both the phone and the recovery codes. Needs the database's own password.
// node --env-file=.env.supabase scripts/reset-mfa.mjs person@example.org          says what it would do
// node --env-file=.env.supabase scripts/reset-mfa.mjs person@example.org --go     does it
import { connect } from "./connect.mjs";
const [email, go] = process.argv.slice(2);
if (!process.env.DATABASE_URL || !email?.includes("@")) { console.error("Give DATABASE_URL and the person's email address"); process.exit(1); }
const sql = connect();
try {
  const [p] = await sql`select p.id, r.slug, f.confirmed_at is not null as set from public.profiles p left join public.roles r on r.id = p.role_id left join app.mfa_factors f on f.user_id = p.id where lower(p.email) = ${email.toLowerCase()}`;
  if (!p) console.log("Nobody has that address.");
  else if (go !== "--go") console.log(`${p.slug ?? "no role"}, authenticator app ${p.set ? "set up" : "not set up"}. Add --go to remove it and sign them out.`);
  else { const code = await sql.begin(async (t) => { for (const x of ["mfa_passes", "mfa_codes", "mfa_factors"]) await t.unsafe(`delete from app.${x} where user_id = $1`, [p.id]); await t`delete from public.google_sessions where user_id = ${p.id}`; await t`insert into public.activity_logs(actor_email, action, entity, entity_id, summary) values ('rescue script', 'reset_second_step', 'profiles', ${p.id}, ${email})`; return (await t`select app.make_setup_code(${p.id}) as c`)[0].c; }); console.log(`Done. The permanent record says so. They sign in and set up a new app with this setup code, shown only now: ${code}`); }
} finally { await sql.end(); }
