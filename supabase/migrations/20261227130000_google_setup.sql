-- Someone who signs in with Google sets up their authenticator app straight away, without a setup code from a Super Admin: Google has just vouched
-- for them. With a password the setup code stays. Safe to run before or after the website that goes with it: that one asks for the code until this is here.
-- To undo it: drop function app.google_setup_code(text);
/** A setup code for the person behind a Google session that still runs, and for nobody else. Null when they have an app already, or need none. p_hash: of the session's token, never a person's id. */
create function app.google_setup_code(p_hash text) returns text
language plpgsql security definer set search_path = '' as $$
declare u uuid := app.google_session(p_hash);
begin
  if not exists (select from public.profiles p join public.roles r on r.id = p.role_id where p.id = u and p.is_active and app.needs_second_step(r.slug)) then return null; end if;
  return app.make_setup_code(u);
end $$;
revoke execute on function app.google_setup_code(text) from public, anon, authenticated;
grant execute on function app.google_setup_code(text) to google_desk;
