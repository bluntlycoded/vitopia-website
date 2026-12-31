-- A Super Admin decides, person by person, who signs in without an authenticator app. Everyone needs one until then, and a Super Admin always does.
-- Safe to run before or after the website that goes with it: that one shows the choice only once this is here.
-- To undo it: delete from app.mfa_exempt; everybody needs the app again from their next click.
create table app.mfa_exempt (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table app.mfa_exempt enable row level security;
/** Does this person, with this role, need a code from the app? */
create function app.step_needed(p_user uuid, p_role text) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.needs_second_step(p_role) and (p_role = 'super_admin' or not exists (select from app.mfa_exempt where user_id = p_user))
$$;
create function app.set_step_needed(p_user uuid, p_needed boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r text; mail text;
begin
  perform app.require_super(); perform app.require_fresh();
  select x.slug, p.email into r, mail from public.profiles p left join public.roles x on x.id = p.role_id where p.id = p_user;
  if p_needed is null or mail is null then raise exception 'That account is not there any more.' using errcode = '22023'; end if;
  if not p_needed and (r is null or r = 'super_admin' or not app.needs_second_step(r)) then raise exception 'A Super Admin always needs the authenticator app.' using errcode = '22023'; end if;
  if p_needed then delete from app.mfa_exempt where user_id = p_user; else insert into app.mfa_exempt(user_id) values (p_user) on conflict do nothing; end if;
  if found then perform app.log_activity(case when p_needed then 'app_needed' else 'app_not_needed' end, 'profiles', p_user, mail); end if;
end $$;
/** For the Users page. */
create function app.steps_not_needed() returns setof uuid
language plpgsql stable security definer set search_path = '' as $$
begin perform app.require_super(); return query select user_id from app.mfa_exempt; end $$;
/** Becoming a Super Admin ends it for good, so a later change of role does not bring it back unseen. */
create function app.end_exemption() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select from public.roles where id = new.role_id and slug = 'super_admin') then delete from app.mfa_exempt where user_id = new.id; end if;
  return null;
end $$;
create trigger end_exemption after update of role_id on public.profiles for each row when (old.role_id is distinct from new.role_id) execute function app.end_exemption();
-- the three places that ask, each checked first
do $$ declare x record; s text; begin
  for x in select * from (values ('app.current_role_slug()', 'app.needs_second_step(w.role)', 'app.step_needed(auth.uid(), w.role)'), ('app.my_access()', 'app.needs_second_step(r.slug)', 'app.step_needed(p.id, r.slug)'),
    ('app.google_setup_code(text)', 'app.needs_second_step(r.slug)', 'app.step_needed(p.id, r.slug)')) v(f, was, now) loop
    s := pg_get_functiondef(x.f::regprocedure);
    if position(x.was in s) = 0 then raise exception '% is not as expected', x.f; end if;
    execute replace(s, x.was, x.now);
  end loop;
end $$;
revoke execute on function app.step_needed(uuid, text), app.set_step_needed(uuid, boolean), app.steps_not_needed(), app.end_exemption() from public, anon, authenticated;
grant execute on function app.set_step_needed(uuid, boolean), app.steps_not_needed() to authenticated;
