// The way back in when the only Super Admin has lost both the phone and the recovery codes. Needs the database's own password.
// node --env-file=.env.supabase scripts/reset-mfa.mjs person@example.org          says what it would do
// node --env-file=.env.supabase scripts/reset-mfa.mjs person@example.org --go     does it
import postgres from "postgres";
const [email, go] = process.argv.slice(2);
if (!process.env.DATABASE_URL || !email?.includes("@")) { console.error("Give DATABASE_URL and the person's email address"); process.exit(1); }
const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 });
try {
  const [p] = await sql`select p.id, r.slug, f.confirmed_at is not null as set from public.profiles p left join public.roles r on r.id = p.role_id left join app.mfa_factors f on f.user_id = p.id where lower(p.email) = ${email.toLowerCase()}`;
  if (!p) console.log("Nobody has that address.");
  else if (go !== "--go") console.log(`${p.slug ?? "no role"}, authenticator app ${p.set ? "set up" : "not set up"}. Add --go to remove it and sign them out.`);
  else { await sql.begin(async (t) => { for (const x of ["mfa_passes", "mfa_codes", "mfa_factors"]) await t.unsafe(`delete from app.${x} where user_id = $1`, [p.id]); await t`delete from public.google_sessions where user_id = ${p.id}`; await t`insert into public.activity_logs(actor_email, action, entity, entity_id, summary) values ('rescue script', 'reset_second_step', 'profiles', ${p.id}, ${email})`; }); console.log("Done. They set up a new app at the next sign-in. The permanent record says so."); }
} finally { await sql.end(); }
