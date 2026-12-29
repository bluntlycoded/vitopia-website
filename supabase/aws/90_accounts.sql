-- AWS ONLY. Accounts and sign-in, which Supabase Auth does on the other backend. Run by scripts/aws-database.mjs after the migrations; running it again does no harm.
-- Nobody can read these tables directly. The website goes through the functions below: "account_desk" is the server's own role for signing people in,
-- and what only a Super Admin may do is checked here once more, whatever the website thinks.
create table if not exists auth.sessions (
  token_hash text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists sessions_user on auth.sessions(user_id);
create index if not exists sessions_expiry on auth.sessions(expires_at);
create table if not exists auth.codes (
  email text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  tries int not null default 0
);
revoke all on all tables in schema auth from public, anon, authenticated, account_desk;

/** The stored password, for the server to check. It is a salted scrypt hash. */
create or replace function app.account_password(p_email text) returns table (id uuid, hash text)
language sql stable security definer set search_path = '' as $$ select u.id, u.encrypted_password from auth.users u where u.email = lower(trim(p_email)) $$;

create or replace function app.account_open(p_user uuid, p_token text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.sessions where expires_at < now();
  insert into auth.sessions(token_hash, user_id, expires_at) values (p_token, p_user, now() + interval '7 days');
  update auth.users set last_sign_in_at = now() where id = p_user;
end $$;
/** Who is signed in, and since when: staff have to sign in again after 12 hours (src/lib/auth/session.ts). */
create or replace function app.account_session(p_token text) returns table (id uuid, since timestamptz)
language sql stable security definer set search_path = '' as $$ select s.user_id, s.created_at from auth.sessions s where s.token_hash = p_token and s.expires_at > now() $$;
create or replace function app.account_close(p_token text) returns void
language sql security definer set search_path = '' as $$ delete from auth.sessions where token_hash = p_token $$;
/** Someone chooses a password of their own. Only for the person who is signed in here, and every other browser of theirs is signed out. */
create or replace function app.account_set_password(p_hash text, p_keep text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in' using errcode = '42501'; end if;
  update auth.users set encrypted_password = p_hash where id = auth.uid();
  delete from auth.sessions where user_id = auth.uid() and token_hash is distinct from p_keep;
end $$;

/** Keeps a one-time code for a sports player. False for anyone with a role: they sign in with their password and second step. */
create or replace function app.account_code(p_email text, p_code text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.codes where expires_at < now();
  if exists (select from public.profiles where lower(email) = lower(p_email) and role_id is not null) then return false; end if;
  insert into auth.codes(email, code_hash, expires_at) values (lower(p_email), p_code, now() + interval '10 minutes')
    on conflict (email) do update set code_hash = excluded.code_hash, expires_at = excluded.expires_at, tries = 0;
  return true;
end $$;
/** Uses a code up: five tries, ten minutes, once. The account is made at the first sign-in. */
create or replace function app.account_use_code(p_email text, p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare h text; who uuid;
begin
  update auth.codes set tries = tries + 1 where email = lower(p_email) and expires_at > now() and tries < 5 returning code_hash into h;
  if h is null or h <> p_code then return null; end if;
  delete from auth.codes where email = lower(p_email);
  if exists (select from public.profiles where lower(email) = lower(p_email) and role_id is not null) then return null; end if; -- given a role since the code was sent
  insert into auth.users(email) values (lower(p_email)) on conflict (email) do nothing;
  select id into who from auth.users where email = lower(p_email);
  return who;
end $$;
/** A player whom Google has vouched for. No password and no role. */
create or replace function app.account_add_player(p_email text) returns void
language sql security definer set search_path = '' as $$ insert into auth.users(email) values (lower(p_email)) on conflict (email) do nothing $$;

create or replace function app.account_invite(p_email text, p_name text, p_hash text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super(); perform app.require_fresh();
  insert into auth.users(email, encrypted_password, raw_user_meta_data) values (lower(p_email), p_hash, jsonb_build_object('display_name', p_name));
exception when unique_violation then
  raise exception 'That email address already has an account. If it is in the list below, change its role there.' using errcode = '22023';
end $$;
/** A first password for someone who already signs in as a player. Every browser of theirs is signed out. */
create or replace function app.account_first_password(p_user uuid, p_email text, p_hash text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super(); perform app.require_fresh();
  update auth.users u set encrypted_password = p_hash where u.id = p_user and u.email = lower(p_email) and exists (select from public.profiles p where p.id = u.id and p.role_id is null);
  if not found then raise exception 'That account could not be checked. Try again.' using errcode = '22023'; end if;
  delete from auth.sessions where user_id = p_user;
end $$;
/** Deletes an account for good. Their access has to be off already (app.set_user_access), and they must not play: their entries would go too. */
create or replace function app.account_delete(p_user uuid, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super(); perform app.require_fresh();
  delete from auth.users u where u.id = p_user and u.email = lower(p_email) and p_user <> auth.uid()
    and exists (select from public.profiles p where p.id = u.id and p.role_id is null and not p.is_active)
    and not exists (select from public.sport_members m where m.user_id = u.id);
  if not found then raise exception 'That account could not be checked. Try again.' using errcode = '22023'; end if;
end $$;

do $$ declare f text; begin
  foreach f in array array['account_password(text)','account_open(uuid,text)','account_session(text)','account_close(text)','account_set_password(text,text)','account_code(text,text)','account_use_code(text,text)','account_add_player(text)'] loop
    execute format('revoke execute on function app.%s from public, anon, authenticated', f); execute format('grant execute on function app.%s to account_desk', f);
  end loop;
  foreach f in array array['account_invite(text,text,text)','account_first_password(uuid,text,text)','account_delete(uuid,text)'] loop
    execute format('revoke execute on function app.%s from public, anon, account_desk', f); execute format('grant execute on function app.%s to authenticated', f);
  end loop;
end $$;
grant usage on schema app to account_desk;

-- The website signs in to the database as this one. By itself it may do nothing: it can only step down into the roles below. scripts/aws-database.mjs gives it a password.
do $$ begin
  if not exists (select from pg_roles where rolname = 'website') then create role website login noinherit connection limit 80; end if;
end $$;
grant anon, authenticated, vote_desk, google_desk, account_desk to website;
