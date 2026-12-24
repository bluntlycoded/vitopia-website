-- T-shirt vote: every campus Google account picks its first, second and third design, once.
-- The rules live here, in the database, so nothing above it (page, server, a second server) can bend them.
do $$ begin
  if not exists (select from pg_roles where rolname = 'vote_desk') then create role vote_desk nologin; end if;
  execute format('grant vote_desk to %I', current_user); -- the website's own connection steps down into this role to cast a vote
end $$;
grant usage on schema app to vote_desk;

create table public.shirt_polls (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 80),
  is_current boolean not null default true,
  is_open boolean not null default false,
  opens_at timestamptz,
  closes_at timestamptz,
  ranked boolean not null default true, -- 3, 2 and 1 points; otherwise one point for each pick
  show_results boolean not null default false, -- to everyone, once voting has closed
  results_for text[] not null default '{}' check (results_for <@ array['event_admin','media_admin','content_admin']), -- roles a Super Admin lets see the live counts
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (closes_at is null or opens_at is null or closes_at > opens_at),
  check (not (is_open and show_results))
);
create unique index shirt_polls_one_current on public.shirt_polls(is_current) where is_current;
insert into public.shirt_polls (title) values ('VITopia 2027 T-shirt');

create table public.shirt_designs (
  id uuid primary key default gen_random_uuid(),
  number int not null generated always as identity unique,
  title text not null check (length(trim(title)) between 1 and 80),
  front_id uuid references public.media(id) on delete restrict,
  back_id uuid references public.media(id) on delete restrict,
  front_fit text not null default 'print' check (front_fit in ('print','full')),
  back_fit text not null default 'print' check (back_fit in ('print','full')),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or front_id is not null)
);
create index shirt_designs_front on public.shirt_designs(front_id);
create index shirt_designs_back on public.shirt_designs(back_id);

-- Who has voted, and what was voted, sit in two tables. ballot_id joins them for one reason: so that one person's vote can be deleted.
-- No role can read either table. Only the voter is ever shown their own choice, by app.my_shirt_vote.
create table public.shirt_voters (
  poll_id uuid not null references public.shirt_polls(id) on delete restrict,
  google_id text not null check (length(google_id) between 1 and 255),
  email text not null check (email = lower(email)),
  voted_at timestamptz not null default now(),
  ballot_id uuid not null unique,
  primary key (poll_id, google_id),
  unique (poll_id, email)
);
create table public.shirt_ballots (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.shirt_polls(id) on delete restrict,
  first_id uuid not null references public.shirt_designs(id) on delete restrict,
  second_id uuid not null references public.shirt_designs(id) on delete restrict,
  third_id uuid not null references public.shirt_designs(id) on delete restrict,
  check (first_id <> second_id and second_id <> third_id and first_id <> third_id)
);
alter table public.shirt_voters add foreign key (ballot_id) references public.shirt_ballots(id) on delete restrict deferrable initially deferred; -- the voter goes in first, so a second try stops there
create index shirt_ballots_poll on public.shirt_ballots(poll_id);
create index shirt_ballots_first on public.shirt_ballots(first_id);
create index shirt_ballots_second on public.shirt_ballots(second_id);
create index shirt_ballots_third on public.shirt_ballots(third_id);

-- A cast vote is final for everyone, whatever their role. Nobody can edit one. The only way out is app.delete_shirt_vote, one vote at a time.
create or replace function app.votes_are_final() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' and current_setting('app.deleting_vote', true) = coalesce(to_jsonb(old)->>'ballot_id', to_jsonb(old)->>'id') then return old; end if;
  raise exception 'Votes cannot be changed or removed' using errcode = '22023';
end $$;
revoke execute on function app.votes_are_final() from public;
create trigger final before update or delete on public.shirt_ballots for each row execute function app.votes_are_final();
create trigger final_all before truncate on public.shirt_ballots for each statement execute function app.votes_are_final();
create trigger final before update or delete on public.shirt_voters for each row execute function app.votes_are_final();
create trigger final_all before truncate on public.shirt_voters for each statement execute function app.votes_are_final();

-- Everyone must choose from the same shirts, so published designs freeze from the moment a round opens.
create or replace function app.shirts_frozen() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.shirt_polls p where p.is_current and (p.is_open or exists (select from public.shirt_ballots b where b.poll_id = p.id)))
$$;
create or replace function app.guard_shirt_design() returns trigger
language plpgsql security definer set search_path = '' as $$
declare touched boolean := (tg_op <> 'INSERT' and old.status = 'published') or (tg_op <> 'DELETE' and new.status = 'published');
begin
  perform 1 from public.shirt_polls where is_current for share; -- a round cannot open halfway through a change
  if touched and app.shirts_frozen() then raise exception 'Voting has started, so the shirts are locked. Start a new round to change them.' using errcode = '22023'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
revoke execute on function app.shirts_frozen(), app.guard_shirt_design() from public;
create trigger guard before insert or update or delete on public.shirt_designs for each row execute function app.guard_shirt_design();
create trigger touch before update on public.shirt_designs for each row execute function app.touch();
create trigger audit after insert or update or delete on public.shirt_designs for each row execute function app.audit();
create trigger touch before update on public.shirt_polls for each row execute function app.touch();
create trigger audit after insert or update or delete on public.shirt_polls for each row execute function app.audit();

create or replace function app.shirt_poll_live(p public.shirt_polls) returns boolean
language sql stable set search_path = '' as $$
  select p.is_open and (p.opens_at is null or now() >= p.opens_at) and (p.closes_at is null or now() < p.closes_at)
$$;
revoke execute on function app.shirt_poll_live(public.shirt_polls) from public;

-- The only way a vote gets in. The server has already checked Google's signature; the campus rule is checked again here.
create or replace function app.cast_shirt_vote(p_google_id text, p_email text, p_picks uuid[]) returns text
language plpgsql security definer set search_path = '' as $$
declare p public.shirt_polls; mail text := lower(trim(p_email)); ballot uuid := gen_random_uuid();
begin
  if mail is null or mail !~ '^[^@[:space:]]+@(vitap|vitapstudent)\.ac\.in$' or coalesce(p_google_id, '') = '' then return 'account'; end if;
  select * into p from public.shirt_polls where is_current for share; -- closing waits for votes already being counted
  if p.id is null or not app.shirt_poll_live(p) then return 'closed'; end if;
  if array_length(p_picks, 1) is distinct from 3 or array_ndims(p_picks) <> 1
    or (select count(distinct d.id) from public.shirt_designs d where d.id = any(p_picks) and d.status = 'published') <> 3 then return 'picks'; end if;
  insert into public.shirt_voters(poll_id, google_id, email, ballot_id) values (p.id, p_google_id, mail, ballot) on conflict do nothing;
  if not found then return 'already'; end if;
  insert into public.shirt_ballots(id, poll_id, first_id, second_id, third_id) values (ballot, p.id, p_picks[1], p_picks[2], p_picks[3]);
  return 'counted';
end $$;
-- The saved vote of the person who is signed in, shown to them alone. Null means they have not voted.
create or replace function app.my_shirt_vote(p_google_id text, p_email text) returns uuid[]
language sql stable security definer set search_path = '' as $$
  select array[b.first_id, b.second_id, b.third_id] from public.shirt_voters v join public.shirt_polls p on p.id = v.poll_id and p.is_current join public.shirt_ballots b on b.id = v.ballot_id
  where v.google_id = p_google_id or v.email = lower(trim(p_email)) order by v.google_id = p_google_id desc limit 1
$$;

-- The shirts people choose from. Never the name, which may be the designer's.
create or replace function app.shirt_rack() returns table (id uuid, n int, front text, back text, front_full boolean, back_full boolean)
language sql stable security definer set search_path = '' as $$
  select d.id, d.number, f.url, b.url, d.front_fit = 'full', d.back_fit = 'full' from public.shirt_designs d join public.media f on f.id = d.front_id left join public.media b on b.id = d.back_id
  where d.status = 'published' order by d.sort, d.number
$$;

create or replace function app.count_shirts(p_poll uuid) returns table (design_id uuid, number int, firsts int, seconds int, thirds int, points int)
language sql stable security definer set search_path = '' as $$
  select d.id, d.number, t.f, t.s, t.t, case when p.ranked then 3 * t.f + 2 * t.s + t.t else t.f + t.s + t.t end
  from public.shirt_polls p cross join public.shirt_designs d
  cross join lateral (select count(*) filter (where b.first_id = d.id)::int f, count(*) filter (where b.second_id = d.id)::int s, count(*) filter (where b.third_id = d.id)::int t from public.shirt_ballots b where b.poll_id = p.id) t
  where p.id = p_poll and (d.status = 'published' or t.f + t.s + t.t > 0)
  order by 6 desc, 3 desc, 4 desc, 2
$$;
revoke execute on function app.count_shirts(uuid) from public;
-- Visitors see the counts only after voting has closed and a Super Admin has published them.
create or replace function app.shirt_results() returns table (design_id uuid, number int, firsts int, seconds int, thirds int, points int)
language sql stable security definer set search_path = '' as $$
  select c.* from public.shirt_polls p cross join lateral app.count_shirts(p.id) c where p.is_current and p.show_results and not p.is_open
$$;
create or replace function app.can_see_shirt_counts(p_poll uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.is_super() or exists (select from public.shirt_polls p where p.id = p_poll and cardinality(p.results_for) > 0 and app.has_role(variadic p.results_for))
$$;
create or replace function app.require_shirt_counts(p_poll uuid) returns void
language plpgsql stable security definer set search_path = '' as $$ begin if app.can_see_shirt_counts(p_poll) is not true then raise exception 'The results are not shared with your role' using errcode = '42501'; end if; end $$;
revoke execute on function app.require_shirt_counts(uuid) from public;
create or replace function app.share_shirt_counts(p_roles text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super();
  update public.shirt_polls set results_for = p_roles where is_current;
end $$;
create or replace function app.shirt_tally(p_poll uuid) returns table (design_id uuid, number int, firsts int, seconds int, thirds int, points int)
language plpgsql stable security definer set search_path = '' as $$ begin perform app.require_shirt_counts(p_poll); return query select * from app.count_shirts(p_poll); end $$;
create or replace function app.shirt_turnout(p_poll uuid) returns table (voters int, ballots int, staff int, last_vote timestamptz)
language plpgsql stable security definer set search_path = '' as $$ begin perform app.require_shirt_counts(p_poll);
  return query select count(*)::int, (select count(*)::int from public.shirt_ballots b where b.poll_id = p_poll), count(*) filter (where v.email like '%@vitap.ac.in')::int, max(v.voted_at) from public.shirt_voters v where v.poll_id = p_poll; end $$;

create or replace function app.save_shirt_poll(p_title text, p_opens timestamptz, p_closes timestamptz, p_ranked boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.shirt_polls;
begin
  perform app.require_super();
  select * into p from public.shirt_polls where is_current for update;
  if p.ranked is distinct from p_ranked and app.shirts_frozen() then raise exception 'Voting has started, so the way votes count is locked.' using errcode = '22023'; end if;
  update public.shirt_polls set title = p_title, opens_at = p_opens, closes_at = p_closes, ranked = p_ranked where id = p.id;
end $$;
create or replace function app.open_shirt_poll(p_open boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.shirt_polls;
begin
  perform app.require_super();
  select * into p from public.shirt_polls where is_current for update;
  if p_open and p.show_results then raise exception 'The results are public, so this round is over. Start a new round instead.' using errcode = '22023'; end if;
  if p_open and p.closes_at <= now() then raise exception 'The closing time has passed. Change it first.' using errcode = '22023'; end if;
  if p_open and (select count(*) from public.shirt_designs where status = 'published') < 3 then raise exception 'Publish at least three shirts first.' using errcode = '22023'; end if;
  update public.shirt_polls set is_open = p_open where id = p.id;
end $$;
create or replace function app.show_shirt_results(p_show boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super();
  if p_show and exists (select from public.shirt_polls where is_current and is_open) then raise exception 'Close voting first.' using errcode = '22023'; end if;
  update public.shirt_polls set show_results = p_show where is_current;
end $$;
create or replace function app.new_shirt_round(p_title text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super();
  if exists (select from public.shirt_polls where is_current and is_open for update) then raise exception 'Close voting first.' using errcode = '22023'; end if;
  update public.shirt_polls set is_current = false where is_current;
  insert into public.shirt_polls(title) values (p_title);
end $$;

-- Who has voted, for Super Admins, 25 at a time. It never says what anyone picked.
create or replace function app.shirt_voter_list(p_poll uuid, p_search text, p_page int) returns table (email text, voted_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$ begin perform app.require_super();
  return query select v.email, v.voted_at from public.shirt_voters v where v.poll_id = p_poll and position(lower(trim(coalesce(p_search, ''))) in v.email) > 0
    order by v.voted_at desc, v.email limit 26 offset greatest(p_page, 0) * 25; end $$;
-- Takes one person's vote out, so that they can vote again. Super Admins only, and always written in the activity log.
create or replace function app.delete_shirt_vote(p_poll uuid, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.shirt_polls; v public.shirt_voters;
begin
  perform app.require_super();
  select * into p from public.shirt_polls where id = p_poll for share; -- results cannot be published halfway through
  if p.show_results then raise exception 'Hide the results first, then delete the vote.' using errcode = '22023'; end if;
  select * into v from public.shirt_voters where poll_id = p_poll and email = lower(trim(p_email)) for update;
  if v.ballot_id is null then raise exception 'That vote is already gone.' using errcode = '22023'; end if;
  perform set_config('app.deleting_vote', v.ballot_id::text, true);
  delete from public.shirt_voters where ballot_id = v.ballot_id;
  delete from public.shirt_ballots where id = v.ballot_id;
  perform set_config('app.deleting_vote', '', true);
  perform app.log_activity('delete', 'shirt_votes', p.id, 'the vote of ' || v.email || ' in ' || p.title);
end $$;

do $$ declare f text; begin
  foreach f in array array['shirt_rack()','shirt_voter_list(uuid,text,int)','delete_shirt_vote(uuid,text)','cast_shirt_vote(text,text,uuid[])','my_shirt_vote(text,text)','shirt_results()','shirt_tally(uuid)','shirt_turnout(uuid)','save_shirt_poll(text,timestamptz,timestamptz,boolean)','open_shirt_poll(boolean)','show_shirt_results(boolean)','new_shirt_round(text)','can_see_shirt_counts(uuid)','share_shirt_counts(text[])'] loop
    execute format('revoke execute on function app.%s from public', f);
  end loop;
end $$;
grant execute on function app.cast_shirt_vote(text,text,uuid[]), app.my_shirt_vote(text,text), app.shirt_rack(), app.shirt_results() to vote_desk; -- the server asks only after someone has signed in
grant execute on function app.shirt_tally(uuid), app.shirt_turnout(uuid), app.save_shirt_poll(text,timestamptz,timestamptz,boolean), app.open_shirt_poll(boolean), app.show_shirt_results(boolean), app.new_shirt_round(text), app.shirt_voter_list(uuid,text,int), app.delete_shirt_vote(uuid,text), app.can_see_shirt_counts(uuid), app.share_shirt_counts(text[]) to authenticated;

alter table public.shirt_polls enable row level security;
alter table public.shirt_designs enable row level security;
alter table public.shirt_voters enable row level security;
alter table public.shirt_ballots enable row level security;
revoke all on public.shirt_polls, public.shirt_designs, public.shirt_voters, public.shirt_ballots from anon, authenticated;
grant select on public.shirt_polls to anon, authenticated;
create policy "current round is public" on public.shirt_polls for select to anon using (is_current);
create policy "staff read rounds" on public.shirt_polls for select to authenticated using ((select app.is_staff()));
grant select, insert, update, delete on public.shirt_designs to authenticated;
create policy "staff read all" on public.shirt_designs for select to authenticated using ((select app.is_staff()));
create policy "role insert" on public.shirt_designs for insert to authenticated with check ((select app.has_role('content_admin','media_admin')));
create policy "role update" on public.shirt_designs for update to authenticated using ((select app.has_role('content_admin','media_admin'))) with check ((select app.has_role('content_admin','media_admin')));
create policy "role delete" on public.shirt_designs for delete to authenticated using ((select app.has_role('content_admin','media_admin')));
-- shirt_voters and shirt_ballots have no policy and no grant: only the functions above can reach them.

-- Shirts are for people who have signed in, so a picture that is only on a shirt design is not in the public picture list either.
create or replace function app.only_on_a_shirt(p_media uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.shirt_designs where front_id = p_media or back_id = p_media)
    and not exists (select from public.merchandise where image_id = p_media) and not exists (select from public.gallery where media_id = p_media) and not exists (select from public.events where image_id = p_media)
    and not exists (select from public.artists where image_id = p_media) and not exists (select from public.teams where image_id = p_media) and not exists (select from public.sponsors where logo_id = p_media)
    and not exists (select from public.festival_editions where cover_id = p_media) and not exists (select from public.accommodation where image_id = p_media)
$$;
drop policy "media is public" on public.media;
create policy "media is public" on public.media for select to anon, authenticated using ((select app.is_staff()) or not app.only_on_a_shirt(id));
