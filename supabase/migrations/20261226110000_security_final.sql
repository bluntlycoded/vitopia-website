-- Security hardening, part 3. Run it BEFORE the website that goes with it. The website that is live now keeps working with it, with one
-- exception that is meant: until the new website is up, nobody can set up a new authenticator app. Apps that are set up already go on working.

-- ---------- setting up an authenticator app needs a Super Admin's yes ----------
-- Before this, whoever had a stolen password first could register their own phone. Now a setup code has to come from a Super Admin as well.
create table app.mfa_invites (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  code_hash text not null, -- the code itself is shown once and kept nowhere
  until timestamptz not null default now() + interval '3 days',
  tries int not null default 0,
  created_at timestamptz not null default now()
);
alter table app.mfa_invites enable row level security;
create function app.setup_hash(p_user uuid, p_code text) returns text
language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(p_user::text || ':' || regexp_replace(upper(p_code), '[^0-9A-F]', '', 'g'), 'UTF8')), 'hex') $$;
/** A new code in place of any earlier one: 64 random bits, such as 1A2B-3C4D-5E6F-7089. Null when an app is set up already. For the functions below and the rescue scripts. */
create function app.make_setup_code(p_user uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare h text := upper(replace(gen_random_uuid()::text, '-', '')); c text;
begin
  if exists (select from app.mfa_factors where user_id = p_user and confirmed_at is not null) then return null; end if;
  c := substr(h, 1, 4) || '-' || substr(h, 5, 4) || '-' || substr(h, 21, 4) || '-' || substr(h, 25, 4);
  insert into app.mfa_invites(user_id, code_hash) values (p_user, app.setup_hash(p_user, c))
  on conflict (user_id) do update set code_hash = excluded.code_hash, until = excluded.until, tries = 0, created_at = now();
  return c;
end $$;
create function app.give_setup_code(p_user uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare c text;
begin
  perform app.require_super(); perform app.require_fresh();
  if p_user = auth.uid() then raise exception 'Another Super Admin has to give you yours.' using errcode = '22023'; end if;
  c := app.make_setup_code(p_user);
  if c is not null then perform app.log_activity('setup_code', 'profiles', p_user, (select email from public.profiles where id = p_user)); end if;
  return c;
end $$;
/** Is this the code this person was given? Ten wrong ones and it is worth nothing. */
create function app.setup_code_fits(p_user uuid, p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare i app.mfa_invites;
begin
  select * into i from app.mfa_invites where user_id = p_user for update;
  if i.user_id is null or i.until < now() or i.tries >= 10 then return false; end if;
  if i.code_hash <> app.setup_hash(p_user, p_code) then update app.mfa_invites set tries = tries + 1 where user_id = p_user; return false; end if;
  return true;
end $$;
/** With the right code: a new secret, every time. An earlier one that somebody may have seen on a screen is worth nothing. */
create function app.mfa_open(p_user uuid, p_code text, p_secret text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not app.setup_code_fits(p_user, p_code) then return false; end if;
  insert into app.mfa_factors(user_id, secret) values (p_user, p_secret)
  on conflict (user_id) do update set secret = excluded.secret, last_step = 0, created_at = now() where app.mfa_factors.confirmed_at is null;
  return found;
end $$;
/** The first right code from the app, together with the setup code once more. */
create function app.mfa_enrol(p_user uuid, p_code text, p_step bigint, p_token text, p_codes text[]) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(cardinality(p_codes), 0) <> 10 or not app.setup_code_fits(p_user, p_code) then return false; end if;
  update app.mfa_factors set last_step = p_step, confirmed_at = now() where user_id = p_user and confirmed_at is null and last_step < p_step;
  if not found then return false; end if;
  delete from app.mfa_invites where user_id = p_user; delete from app.mfa_codes where user_id = p_user; delete from app.mfa_passes where user_id = p_user;
  insert into app.mfa_codes(user_id, code_hash) select p_user, c from unnest(p_codes) c;
  insert into app.mfa_passes(token_hash, user_id) values (p_token, p_user);
  return true;
end $$;
-- The old way in, without a setup code, is shut. The website before this one shows this sentence.
create or replace function app.mfa_begin(p_user uuid, p_secret text) returns text
language plpgsql security definer set search_path = '' as $$
begin raise exception 'Setting up an authenticator app now needs a setup code from a Super Admin.' using errcode = '22023'; end $$;
create or replace function app.mfa_pass(p_user uuid, p_step bigint, p_token text, p_codes text[]) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update app.mfa_factors set last_step = p_step where user_id = p_user and confirmed_at is not null and last_step < p_step; -- each code works once
  if not found then return false; end if;
  delete from app.mfa_passes where expires_at < now();
  insert into app.mfa_passes(token_hash, user_id) values (p_token, p_user);
  return true;
end $$;
do $$ declare s text := pg_get_functiondef('app.reset_second_step(uuid)'::regprocedure); begin
  if position('delete from app.mfa_factors where user_id = p_user;' in s) = 0 then raise exception 'app.reset_second_step is not as expected'; end if;
  execute replace(s, 'delete from app.mfa_factors where user_id = p_user;', 'delete from app.mfa_factors where user_id = p_user; delete from app.mfa_invites where user_id = p_user;');
end $$;
/** For the Users page: who has an app, and who holds a setup code that still works. */
create function app.second_steps() returns table (user_id uuid, state text)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_super();
  return query select p.id, case when f.confirmed_at is not null then 'set' when i.until > now() and i.tries < 10 then 'code' else 'none' end
    from public.profiles p left join app.mfa_factors f on f.user_id = p.id left join app.mfa_invites i on i.user_id = p.id where p.role_id is not null;
end $$;
-- A viewer changes nothing, but reads what a Super Admin reads, colleagues' addresses included. So a password alone is no longer enough.
create or replace function app.needs_second_step(p_role text) returns boolean
language sql immutable set search_path = '' as $$ select coalesce(p_role in ('super_admin','admin','event_admin','media_admin','content_admin','viewer'), false) $$;

-- ---------- picture files that have to go ----------
-- Written in the same transaction that takes a picture out of use, so it cannot be forgotten: a server that stops half way, or a storage service
-- that refuses, leaves the line here, and the next visit to the media library tries again. A line is done only once the file was checked to be gone.
create table app.media_removals (
  bucket text not null check (bucket in ('media','vault')),
  path text not null check (path ~ '^[a-z0-9-]+\.webp$'),
  queued_at timestamptz not null default now(),
  tries int not null default 0,
  last_try timestamptz,
  last_error text,
  held_until timestamptz, -- somebody is at it: two servers never take the same line
  done_at timestamptz,
  primary key (bucket, path)
);
create index media_removals_open_idx on app.media_removals(queued_at) where done_at is null;
alter table app.media_removals enable row level security;
create function app.queue_removal(p_bucket text, p_path text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select from public.media where bucket = p_bucket and path = p_path) then return false; end if; -- in use: never
  insert into app.media_removals as r (bucket, path) values (p_bucket, p_path)
  on conflict (bucket, path) do update set queued_at = now(), tries = 0, last_error = null, held_until = null, done_at = null where r.done_at is not null;
  return true;
end $$;
create function app.note_removal() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op <> 'INSERT' and old.path ~ '^[a-z0-9-]+\.webp$' and old.url not like '/art/%' then perform app.queue_removal(old.bucket, old.path); end if;
  if tg_op <> 'DELETE' then delete from app.media_removals where bucket = new.bucket and path = new.path; end if;
  return null;
end $$;
create trigger note_removal after insert or delete or update of bucket, path on public.media for each row execute function app.note_removal();
/** The next files to remove, held for two minutes. A picture that is in use is never among them. */
create function app.next_removals(p_limit int) returns table (bucket text, path text)
language sql security definer set search_path = '' as $$
  update app.media_removals r set held_until = now() + interval '2 minutes', tries = r.tries + 1, last_try = now()
  where (r.bucket, r.path) in (select q.bucket, q.path from app.media_removals q where q.done_at is null and coalesce(q.held_until, '-infinity') < now()
    and not exists (select from public.media m where m.bucket = q.bucket and m.path = q.path) order by q.bucket, q.tries, q.queued_at limit least(p_limit, 100) for update skip locked)
  returning r.bucket, r.path
$$;
create function app.removal_result(p_bucket text, p_path text, p_error text) returns void
language sql security definer set search_path = '' as $$
  update app.media_removals set held_until = null, last_error = left(p_error, 300), done_at = case when p_error is null then now() end where bucket = p_bucket and path = p_path and done_at is null
$$;
create function app.removals_waiting() returns table (waiting int, open_to_all int, problem text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_staff() then raise exception 'Not allowed' using errcode = '42501'; end if;
  return query select count(*)::int, (count(*) filter (where r.bucket = 'media'))::int, max(r.last_error) from app.media_removals r where r.done_at is null;
end $$;
-- The old public folder is shut once nothing is left in it. Turning "public" on again is all it takes to undo this.
do $$ begin
  if exists (select from information_schema.tables where table_schema = 'storage' and table_name = 'objects') and not exists (select from public.media where bucket = 'media' and url not like '/art/%') then
    execute $s$update storage.buckets set public = false where id = 'media' and not exists (select from storage.objects where bucket_id = 'media')$s$;
  end if;
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure::text as sig from pg_proc p where p.pronamespace = 'app'::regnamespace and p.proname in ('setup_hash','make_setup_code','give_setup_code','setup_code_fits','mfa_open','mfa_enrol','second_steps','queue_removal','note_removal','next_removals','removal_result','removals_waiting') loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;
grant execute on function app.mfa_open(uuid,text,text), app.mfa_enrol(uuid,text,bigint,text,text[]), app.queue_removal(text,text), app.next_removals(int), app.removal_result(text,text,text) to google_desk;
grant execute on function app.give_setup_code(uuid), app.second_steps(), app.removals_waiting() to authenticated;
