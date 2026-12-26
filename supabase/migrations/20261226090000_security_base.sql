-- Security hardening, part 1 of 2. Only adds things, so the website that is live now keeps working while this is in place.
-- Order: this file, then the new website, then part 2 (20261226100000_security_lock.sql). See PRODUCTION_DEPLOYMENT_CHECKLIST.md.
-- Everything new sits in the "app" schema, which Supabase's public API does not serve. The tables have no grants at all: only the functions reach them.
do $$ begin
  if exists (select from information_schema.tables where table_schema = 'app' and table_name = 'migrations') then
    execute 'alter table app.migrations enable row level security'; execute 'revoke all on app.migrations from anon, authenticated';
  end if;
end $$;

-- ---------- rate limits shared by every server ----------
create unlogged table app.rate_hits (
  key text not null check (length(key) <= 80), -- a keyed hash: no address or email is readable here
  slot bigint not null,
  n int not null,
  until timestamptz not null,
  primary key (key, slot)
);
create index rate_hits_until_idx on app.rate_hits(until);
alter table app.rate_hits enable row level security;
/** Counts one try, or p_n at once. True while there have been at most p_max in this window. One statement, so two servers can never both take the last place. */
create function app.take(p_key text, p_max int, p_seconds int, p_n int default 1) returns boolean
language plpgsql security definer set search_path = '' as $$
declare s bigint := floor(extract(epoch from now()) / p_seconds); c int;
begin
  insert into app.rate_hits as h (key, slot, n, until) values (p_key, s, p_n, to_timestamp((s + 1) * p_seconds))
  on conflict (key, slot) do update set n = h.n + p_n returning h.n into c;
  if random() < 0.01 then delete from app.rate_hits where ctid = any(array(select ctid from app.rate_hits where until < now() - interval '1 minute' limit 500 for update skip locked)); end if;
  return c <= p_max;
end $$;

-- ---------- the second step of signing in: an authenticator app ----------
create table app.mfa_factors (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  secret text not null, -- encrypted by the server (AES-256-GCM). The key is AUTH_SECRET, which the database never sees
  confirmed_at timestamptz, -- null until the first right code
  last_step bigint not null default 0, -- a code works once
  created_at timestamptz not null default now()
);
create table app.mfa_codes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  code_hash text not null,
  used_at timestamptz,
  primary key (user_id, code_hash)
);
/** One row for each browser that has passed the second step. The browser holds the token; only its hash is here. */
create table app.mfa_passes (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid not null references public.profiles(id) on delete cascade,
  verified_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 hours'
);
create index mfa_passes_user_idx on app.mfa_passes(user_id);
alter table app.mfa_factors enable row level security;
alter table app.mfa_codes enable row level security;
alter table app.mfa_passes enable row level security;

/** Roles that must pass the second step. A coordinator scans at a gate and a viewer changes nothing, so they do not have to. */
create function app.needs_second_step(p_role text) returns boolean
language sql immutable set search_path = '' as $$ select coalesce(p_role in ('super_admin','admin','event_admin','media_admin','content_admin'), false) $$;
create function app.claim(p_name text) returns text
language sql stable set search_path = '' as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> p_name $$;
create function app.second_step_done(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from app.mfa_passes where token_hash = app.claim('step') and user_id = p_user and expires_at > now())
$$;
/** The role as it is written down, whether or not it may be used right now. */
create function app.written_role(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$ select r.slug from public.profiles p join public.roles r on r.id = p.role_id where p.id = p_user and p.is_active $$;

alter table public.profiles add column first_password_until timestamptz; -- set while someone still has the password a Super Admin gave them

/** Who is signed in, and what still stands between them and their role. */
create function app.my_access() returns table (email text, name text, role text, active boolean, step text, first_password_until timestamptz, verified_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.email, p.display_name, r.slug, p.is_active,
    case when not app.needs_second_step(r.slug) or app.second_step_done(p.id) then null
      when exists (select from app.mfa_factors f where f.user_id = p.id and f.confirmed_at is not null) then 'verify' else 'enrol' end,
    p.first_password_until,
    (select x.verified_at from app.mfa_passes x where x.token_hash = app.claim('step') and x.user_id = p.id and x.expires_at > now())
  from public.profiles p left join public.roles r on r.id = p.role_id where p.id = auth.uid()
$$;
/** The stored secret. Only the server's sign-in role may ask, and only the server can decrypt it. */
create function app.mfa_secret(p_user uuid) returns table (secret text, confirmed boolean)
language sql stable security definer set search_path = '' as $$ select f.secret, f.confirmed_at is not null from app.mfa_factors f where f.user_id = p_user $$;
/** A new secret, until one has been confirmed. After that only a Super Admin can start over (app.reset_second_step). */
create function app.mfa_begin(p_user uuid, p_secret text) returns text
language plpgsql security definer set search_path = '' as $$
declare s text;
begin
  insert into app.mfa_factors(user_id, secret) values (p_user, p_secret) on conflict (user_id) do nothing;
  select f.secret into s from app.mfa_factors f where f.user_id = p_user and f.confirmed_at is null;
  return s; -- the same one again when the page is reloaded; null once confirmed
end $$;
/** The server has checked a code against the secret. p_step is the half minute it belongs to: each works once. p_codes: the hashes of the recovery codes, with the first right code. */
create function app.mfa_pass(p_user uuid, p_step bigint, p_token text, p_codes text[]) returns boolean
language plpgsql security definer set search_path = '' as $$
declare f app.mfa_factors;
begin
  select * into f from app.mfa_factors where user_id = p_user for update;
  if f.user_id is null or f.last_step >= p_step then return false; end if;
  if f.confirmed_at is null then
    if coalesce(cardinality(p_codes), 0) <> 10 then return false; end if;
    delete from app.mfa_codes where user_id = p_user;
    insert into app.mfa_codes(user_id, code_hash) select p_user, c from unnest(p_codes) c;
  end if;
  update app.mfa_factors set last_step = p_step, confirmed_at = coalesce(confirmed_at, now()) where user_id = p_user;
  delete from app.mfa_passes where expires_at < now();
  insert into app.mfa_passes(token_hash, user_id) values (p_token, p_user);
  return true;
end $$;
/** A recovery code instead of the phone. Each works once. Returns how many are left, or null when it was wrong. */
create function app.mfa_recover(p_user uuid, p_code text, p_token text) returns int
language plpgsql security definer set search_path = '' as $$
begin
  update app.mfa_codes set used_at = now() where user_id = p_user and code_hash = p_code and used_at is null and exists (select from app.mfa_factors where user_id = p_user and confirmed_at is not null);
  if not found then return null; end if;
  insert into app.mfa_passes(token_hash, user_id) values (p_token, p_user);
  return (select count(*)::int from app.mfa_codes where user_id = p_user and used_at is null);
end $$;
create function app.mfa_end(p_token text) returns void
language sql security definer set search_path = '' as $$ delete from app.mfa_passes where token_hash = p_token $$;

/** For the few actions that matter most: the code has to have been entered within the last 15 minutes. */
create function app.require_fresh() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select from app.mfa_passes where token_hash = app.claim('step') and user_id = auth.uid() and expires_at > now() and verified_at > now() - interval '15 minutes') then
    raise exception 'Confirm that it is you' using errcode = '28000';
  end if;
end $$;
/** For someone who lost their phone. They set up a new one at their next sign-in. */
create function app.reset_second_step(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super(); perform app.require_fresh();
  if p_user = auth.uid() then raise exception 'Another Super Admin has to reset yours.' using errcode = '22023'; end if;
  delete from app.mfa_factors where user_id = p_user; delete from app.mfa_codes where user_id = p_user; delete from app.mfa_passes where user_id = p_user;
  delete from public.google_sessions where user_id = p_user;
  perform app.log_activity('reset_second_step', 'profiles', p_user, (select email from public.profiles where id = p_user));
end $$;
/** A Super Admin has just given this person a password. It works for three days, and only to choose another. */
create function app.gave_first_password(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super(); perform app.require_fresh();
  update public.profiles set first_password_until = now() + interval '3 days' where id = p_user;
  delete from public.google_sessions where user_id = p_user; delete from app.mfa_passes where user_id = p_user and p_user <> auth.uid();
  perform app.log_activity('first_password', 'profiles', p_user, (select email from public.profiles where id = p_user));
end $$;
/** Someone came in by a password-reset email: the next thing they do is choose a password. */
create function app.must_choose_password(p_user uuid) returns void
language sql security definer set search_path = '' as $$ update public.profiles set first_password_until = now() + interval '1 hour' where id = p_user $$;
/** After a password change every other browser is signed out. */
create function app.password_changed() returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set first_password_until = null where id = auth.uid();
  delete from public.google_sessions where user_id = auth.uid();
  delete from app.mfa_passes where user_id = auth.uid() and token_hash is distinct from app.claim('step');
  perform app.log_activity('password', 'profiles', auth.uid(), 'their own password');
end $$;

-- ---------- a record that nobody can edit or clear ----------
-- Every line of the activity log and the sign-in log is copied here as it is kept. Each line carries the hash of the one before it, so a line
-- that is changed or taken out by someone with full access to the database shows up in app.audit_check(). Lines about voters and players carry no names.
create table app.audit_trail (
  seq bigint primary key,
  at timestamptz not null,
  source text not null check (source in ('activity','sign_in')),
  actor text not null,
  action text not null,
  entity text not null,
  entity_id text not null,
  detail text not null,
  prev text not null,
  hash text not null unique
);
alter table app.audit_trail enable row level security;
create function app.audit_hash(t app.audit_trail) returns text
language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(jsonb_build_array(t.seq, extract(epoch from t.at)::text, t.source, t.actor, t.action, t.entity, t.entity_id, t.detail, t.prev)::text, 'UTF8')), 'hex')
$$;
-- Runs as the transaction is about to be kept, after every other lock is taken, so waiting for its turn here can never lock two people against each other.
create function app.keep_trail() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t app.audit_trail; j jsonb := to_jsonb(new); last app.audit_trail;
begin
  perform pg_advisory_xact_lock(727003);
  select * into last from app.audit_trail order by seq desc limit 1;
  t.seq := coalesce(last.seq, 0) + 1; t.at := now(); t.prev := coalesce(last.hash, 'start');
  if tg_table_name = 'activity_logs' then
    t.source := 'activity'; t.actor := coalesce(j->>'actor_email', ''); t.action := j->>'action'; t.entity := j->>'entity'; t.entity_id := coalesce(j->>'entity_id', '');
    t.detail := case when j->>'entity' in ('shirt_votes','sport_members','sport_entries','sport_tickets','portal_emails','approvals') then '' else coalesce(j->>'summary', '') end;
  else
    t.source := 'sign_in'; t.actor := j->>'who'; t.action := j->>'outcome'; t.entity := j->>'door'; t.entity_id := coalesce(j->>'user_id', ''); t.detail := j->>'how';
  end if;
  t.hash := app.audit_hash(t);
  insert into app.audit_trail select t.*;
  return null;
end $$;
create constraint trigger keep_trail after insert on public.activity_logs deferrable initially deferred for each row execute function app.keep_trail();
create constraint trigger keep_trail after insert on public.sign_ins deferrable initially deferred for each row execute function app.keep_trail();
create function app.trail_is_final() returns trigger language plpgsql set search_path = '' as $$
begin raise exception 'The permanent record cannot be changed' using errcode = '42501'; end $$;
create trigger final before update or delete on app.audit_trail for each row execute function app.trail_is_final();
create trigger final_all before truncate on app.audit_trail for each statement execute function app.trail_is_final();
/** Goes through the whole record. broken is the first line that does not fit, or null. */
create function app.audit_check() returns table (entries bigint, broken bigint, last_hash text, last_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform app.require_super();
  return query with x as (select t.seq, t.at, t.hash, t.prev, app.audit_hash(t) as should, lag(t.hash) over (order by t.seq) as before, row_number() over (order by t.seq) as n from app.audit_trail t)
    select count(*), min(x.seq) filter (where x.hash <> x.should or x.prev <> coalesce(x.before, 'start') or x.seq <> x.n), (array_agg(x.hash order by x.seq desc))[1], max(x.at) from x;
end $$;

-- ---------- pictures ----------
alter table public.media add column bucket text not null default 'media' check (bucket in ('media','vault')); -- media: the old public folder. vault: private, served by /media/<name> after a check
/** The pictures on show to everybody: something published uses them. An artist's picture counts only once the artist is revealed. */
create function app.shown_media() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select media_id from public.gallery where status = 'published' union select image_id from public.events where status = 'published'
  union select image_id from public.artists where status = 'published' and (is_revealed or coalesce(reveal_at <= now(), false))
  union select image_id from public.teams where status = 'published' union select logo_id from public.sponsors where status = 'published'
  union select image_id from public.merchandise where status = 'published' union select cover_id from public.festival_editions where status = 'published'
  union select image_id from public.accommodation where status = 'published'
  union select m.id from public.media m join public.theme_settings s on position(m.path in s.config::text) > 0
  union select m.id from public.media m join public.site_settings s on position(m.path in s.value::text) > 0
$$;
/** For someone signed in to the vote: the folder of a picture that is on a design they can vote for. */
create function app.shirt_picture(p_path text) returns text
language sql stable security definer set search_path = '' as $$
  select m.bucket from public.media m where m.path = p_path and exists (select from public.shirt_designs d where d.status = 'published' and m.id in (d.front_id, d.back_id, d.original_id))
$$;
create index if not exists events_image_idx on public.events(image_id);
create index if not exists artists_image_idx on public.artists(image_id);
create index if not exists teams_image_idx on public.teams(image_id);
create index if not exists sponsors_logo_idx on public.sponsors(logo_id);
create index if not exists editions_cover_idx on public.festival_editions(cover_id);
create index if not exists accommodation_image_idx on public.accommodation(image_id);
do $$ begin
  if exists (select from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    -- no policies on purpose: only the server's own key opens this folder
    execute $s$insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('vault','vault',false,8388608,array['image/webp']) on conflict (id) do update set public = false$s$;
  end if;
end $$;

-- ---------- smaller things ----------
-- Made-up page addresses must not fill the table.
create or replace function app.record_page_view(p_path text, p_theme text) returns void
language plpgsql security definer set search_path = '' as $$
declare d date := (now() at time zone 'Asia/Kolkata')::date;
begin
  update public.page_views set views = views + 1 where day = d and path = left(p_path, 200) and theme_slug = left(p_theme, 40);
  if found or (select count(*) from public.page_views where day = d) >= 2000 then return; end if;
  insert into public.page_views(day, path, theme_slug, views) values (d, left(p_path, 200), left(p_theme, 40), 1)
  on conflict (day, path, theme_slug) do update set views = public.page_views.views + 1;
end $$;

do $$ declare f record; begin
  for f in select p.oid::regprocedure::text as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'app' and p.proname in ('take','needs_second_step','claim','second_step_done','written_role','my_access','mfa_secret','mfa_begin','mfa_pass','mfa_recover','mfa_end',
    'require_fresh','reset_second_step','gave_first_password','must_choose_password','password_changed','audit_hash','keep_trail','trail_is_final','audit_check','shown_media','shirt_picture') loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;
-- the server's own sign-in role; no browser can ever use it
grant execute on function app.take(text,int,int,int), app.mfa_secret(uuid), app.mfa_begin(uuid,text), app.mfa_pass(uuid,bigint,text,text[]), app.mfa_recover(uuid,text,text), app.mfa_end(text), app.must_choose_password(uuid), app.sign_in_email(text), app.record_digilocker(text,text,date,text) to google_desk;
grant execute on function app.shirt_picture(text) to vote_desk;
grant execute on function app.shown_media() to anon, authenticated;
grant execute on function app.my_access(), app.require_fresh(), app.reset_second_step(uuid), app.gave_first_password(uuid), app.password_changed(), app.audit_check() to authenticated;
