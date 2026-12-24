-- One Google sign-in for the dashboard and the sports portal, as the T-shirt vote already has: the website checks Google's
-- signed answer itself, and the session is kept here. Only the google_desk role can open one, and the browser can never use that role.
do $$ begin
  if not exists (select from pg_roles where rolname = 'google_desk') then create role google_desk nologin; end if;
  execute format('grant google_desk to %I', current_user); -- the website's own connection steps down into this role to sign someone in
end $$;
grant usage on schema app to google_desk;

create table public.google_sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'), -- the browser holds the token itself, which is not kept here
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index google_sessions_user_idx on public.google_sessions(user_id);
create index google_sessions_expiry_idx on public.google_sessions(expires_at);
alter table public.google_sessions enable row level security; -- no policies: only the functions below read or write it
revoke all on public.google_sessions from public, anon, authenticated;

/** Opens a session for an existing account. 'new': nobody has this address yet. 'unknown': not allowed in through this door.
 *  Google never gives anyone a role: organisers get in only if a Super Admin added them, and only with a campus account. */
create function app.google_open(p_email text, p_hash text, p_staff boolean, p_campus boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare p public.profiles;
begin
  select pr.* into p from auth.users u join public.profiles pr on pr.id = u.id where lower(u.email) = lower(trim(p_email)) order by u.created_at limit 1;
  if p.id is null then return case when p_staff then 'unknown' else 'new' end; end if;
  if not p.is_active or (p_staff and p.role_id is null) then return 'unknown'; end if;
  if p.role_id is not null and p_campus is not true then return 'domain'; end if;
  if not p_staff and p.role_id is null then update public.profiles set is_participant = true where id = p.id and not is_participant; end if; -- players stay out of the Users list
  delete from public.google_sessions where expires_at < now();
  insert into public.google_sessions(token_hash, user_id, expires_at) values (p_hash, p.id, now() + interval '8 hours');
  return 'ok';
end $$;
create function app.google_session(p_hash text) returns uuid
language sql stable security definer set search_path = '' as $$ select user_id from public.google_sessions where token_hash = p_hash and expires_at > now() $$;
create function app.google_close(p_hash text) returns void
language sql security definer set search_path = '' as $$ delete from public.google_sessions where token_hash = p_hash $$;
revoke execute on function app.google_open(text,text,boolean,boolean), app.google_session(text), app.google_close(text) from public, anon, authenticated;
grant execute on function app.google_open(text,text,boolean,boolean), app.google_session(text), app.google_close(text) to google_desk;
