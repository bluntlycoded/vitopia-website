-- AWS ONLY (RDS or Aurora PostgreSQL). Never run this against a Supabase project, which has all of it already.
-- Run by scripts/aws-database.mjs before the migrations: the few things that Supabase provides and the migrations rely on.
do $$ begin
  if to_regclass('storage.objects') is not null or exists (select from pg_roles where rolname = 'supabase_admin') then raise exception 'This is a Supabase database'; end if;
  if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select from pg_roles where rolname = 'account_desk') then create role account_desk nologin; end if;
end $$;
create schema if not exists auth;
revoke all on schema auth from public;
grant usage on schema auth, public to anon, authenticated;
create table if not exists auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null check (email = lower(email)),
  encrypted_password text,
  raw_user_meta_data jsonb not null default '{}',
  last_sign_in_at timestamptz,
  created_at timestamptz not null default now()
);
-- Word for word what Supabase runs, so that the same policies mean the same thing here.
create or replace function auth.uid() returns uuid language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid
$$;
revoke execute on function auth.uid() from public;
grant execute on function auth.uid() to anon, authenticated;
