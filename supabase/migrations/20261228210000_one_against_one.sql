-- A new kind of round: one design against another. The voter swipes one out, the other stays and meets the next, until one is left.
-- Rounds that exist keep the way they were voted in, with every vote in them. Rounds started from now on are fights.
-- Points: every fight won is 1 point. The design that is left at the end has beaten all the others, so it gets a point for each of them, however late it came in.
alter table public.shirt_polls add column duel boolean not null default false;
grant select (duel) on public.shirt_polls to anon; -- the voting page shows the kind of round it is
alter table public.shirt_ballots alter column second_id drop not null, alter column third_id drop not null;
alter table public.shirt_ballots add constraint shirt_ballots_three_or_one check ((second_id is null) = (third_id is null)); -- a ballot of fights names only its winner here

create table public.shirt_fights (
  ballot_id uuid not null references public.shirt_ballots(id) on delete restrict,
  design_id uuid not null references public.shirt_designs(id) on delete restrict,
  place int not null check (place > 0), -- when it came in: the first two meet in the first fight
  points int not null check (points >= 0),
  primary key (ballot_id, design_id),
  unique (ballot_id, place)
);
create index shirt_fights_design on public.shirt_fights(design_id);
create trigger final before update or delete on public.shirt_fights for each row execute function app.votes_are_final();
create trigger final_all before truncate on public.shirt_fights for each statement execute function app.votes_are_final();
alter table public.shirt_fights enable row level security;
revoke all on public.shirt_fights from anon, authenticated;

-- The old ballot is not taken in a round of fights. All else in it is as it was.
create or replace function app.cast_shirt_vote(p_google_id text, p_email text, p_picks uuid[], p_kind text default 'tshirt') returns text
language plpgsql security definer set search_path = '' as $$
declare p public.shirt_polls; mail text := lower(trim(p_email)); ballot uuid := gen_random_uuid();
begin
  if mail is null or mail !~ '^[^@[:space:]]+@(vitap|vitapstudent)\.ac\.in$' or coalesce(p_google_id, '') = '' then return 'account'; end if;
  select * into p from public.shirt_polls where is_current and kind = p_kind for share; -- closing waits for votes already being counted
  if p.id is null or not app.shirt_poll_live(p) then return 'closed'; end if;
  if p.duel or array_length(p_picks, 1) is distinct from 3 or array_ndims(p_picks) <> 1
    or (select count(distinct d.id) from public.shirt_designs d where d.id = any(p_picks) and d.kind = p.kind and d.status = 'published') <> 3 then return 'picks'; end if;
  insert into public.shirt_voters(poll_id, google_id, email, ballot_id) values (p.id, p_google_id, mail, ballot) on conflict do nothing;
  if not found then return 'already'; end if;
  insert into public.shirt_ballots(id, poll_id, first_id, second_id, third_id) values (ballot, p.id, p_picks[1], p_picks[2], p_picks[3]);
  return 'counted';
end $$;

-- p_order: every published design, in the order it came in. p_outs: who was swiped out of each fight. The points are worked out here, never taken from the page.
create function app.cast_shirt_fights(p_google_id text, p_email text, p_order uuid[], p_outs uuid[], p_kind text) returns text
language plpgsql security definer set search_path = '' as $$
declare p public.shirt_polls; mail text := lower(trim(p_email)); ballot uuid := gen_random_uuid(); n int := array_length(p_order, 1); won int[]; stays int := 1; i int;
begin
  if mail is null or mail !~ '^[^@[:space:]]+@(vitap|vitapstudent)\.ac\.in$' or coalesce(p_google_id, '') = '' then return 'account'; end if;
  select * into p from public.shirt_polls where is_current and kind = p_kind for share;
  if p.id is null or not app.shirt_poll_live(p) then return 'closed'; end if;
  if not p.duel or n is null or n < 2 or array_ndims(p_order) <> 1 or array_ndims(p_outs) is distinct from 1 or array_length(p_outs, 1) is distinct from n - 1 or array_position(p_outs, null) is not null
    or (select count(*) from public.shirt_designs d where d.kind = p.kind and d.status = 'published') <> n
    or (select count(distinct d.id) from public.shirt_designs d where d.id = any(p_order) and d.kind = p.kind and d.status = 'published') <> n then return 'picks'; end if;
  won := array_fill(0, array[n]);
  for i in 2..n loop
    if p_outs[i - 1] = p_order[stays] then stays := i; elsif p_outs[i - 1] <> p_order[i] then return 'picks'; end if; -- only one of the two in a fight can go out
    won[stays] := won[stays] + 1;
  end loop;
  won[stays] := n - 1;
  insert into public.shirt_voters(poll_id, google_id, email, ballot_id) values (p.id, p_google_id, mail, ballot) on conflict do nothing;
  if not found then return 'already'; end if;
  insert into public.shirt_ballots(id, poll_id, first_id) values (ballot, p.id, p_order[stays]);
  insert into public.shirt_fights(ballot_id, design_id, place, points) select ballot, p_order[g], g, won[g] from generate_series(1, n) g;
  return 'counted';
end $$;
revoke execute on function app.cast_shirt_fights(text,text,uuid[],uuid[],text) from public;
grant execute on function app.cast_shirt_fights(text,text,uuid[],uuid[],text) to vote_desk;

-- In a round of fights, firsts says how many voters it was the last one standing for.
create or replace function app.count_shirts(p_poll uuid) returns table (design_id uuid, number int, firsts int, seconds int, thirds int, points int)
language sql stable security definer set search_path = '' as $$
  select d.id, d.number, t.f, t.s, t.t, case when p.duel then w.points when p.ranked then 3 * t.f + 2 * t.s + t.t else t.f + t.s + t.t end
  from public.shirt_polls p join public.shirt_designs d on d.kind = p.kind
  cross join lateral (select count(*) filter (where b.first_id = d.id)::int f, count(*) filter (where b.second_id = d.id)::int s, count(*) filter (where b.third_id = d.id)::int t from public.shirt_ballots b where b.poll_id = p.id) t
  cross join lateral (select coalesce(sum(x.points), 0)::int points, count(*) n from public.shirt_fights x join public.shirt_ballots b on b.id = x.ballot_id where p.duel and x.design_id = d.id and b.poll_id = p.id) w
  where p.id = p_poll and (d.status = 'published' or t.f + t.s + t.t > 0 or w.n > 0)
  order by 6 desc, 3 desc, 4 desc, 2
$$;

create or replace function app.open_shirt_poll(p_open boolean, p_kind text default 'tshirt') returns void
language plpgsql security definer set search_path = '' as $$
declare p public.shirt_polls; n int;
begin
  perform app.require_super();
  select * into p from public.shirt_polls where is_current and kind = p_kind for update;
  if p_open and p.show_results then raise exception 'The results are public, so this round is over. Start a new round instead.' using errcode = '22023'; end if;
  if p_open and p.closes_at <= now() then raise exception 'The closing time has passed. Change it first.' using errcode = '22023'; end if;
  select count(*) into n from public.shirt_designs where status = 'published' and kind = p_kind;
  if p_open and not p.duel and n < 3 then raise exception 'Publish at least three designs first.' using errcode = '22023'; end if;
  if p_open and p.duel and n not between 2 and 12 then raise exception 'A 1 vs 1 round takes 2 to 12 published designs. There are % now.', n using errcode = '22023'; end if;
  update public.shirt_polls set is_open = p_open where id = p.id;
end $$;
create or replace function app.new_shirt_round(p_title text, p_kind text default 'tshirt') returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super(); perform app.require_fresh();
  if exists (select from public.shirt_polls where is_current and kind = p_kind and is_open for update) then raise exception 'Close voting first.' using errcode = '22023'; end if;
  update public.shirt_polls set is_current = false where is_current and kind = p_kind;
  insert into public.shirt_polls(kind, title, duel) values (p_kind, p_title, true);
end $$;

-- What someone chose, best first. In a round of fights that is every design, by the points they gave it.
create or replace function app.my_shirt_vote(p_google_id text, p_email text, p_kind text default 'tshirt') returns uuid[]
language sql stable security definer set search_path = '' as $$
  select case when p.duel then (select array_agg(x.design_id order by x.design_id = b.first_id desc, x.points desc, x.place) from public.shirt_fights x where x.ballot_id = b.id) else array[b.first_id, b.second_id, b.third_id] end
  from public.shirt_voters v join public.shirt_polls p on p.id = v.poll_id and p.is_current and p.kind = p_kind join public.shirt_ballots b on b.id = v.ballot_id
  where v.google_id = p_google_id or v.email = lower(trim(p_email)) order by v.google_id = p_google_id desc limit 1
$$;

-- Deleting one person's vote takes its fights with it.
create or replace function app.delete_shirt_vote(p_poll uuid, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.shirt_polls; v public.shirt_voters;
begin
  perform app.require_super(); perform app.require_fresh();
  select * into p from public.shirt_polls where id = p_poll for share; -- results cannot be published halfway through
  if p.show_results then raise exception 'Hide the results first, then delete the vote.' using errcode = '22023'; end if;
  select * into v from public.shirt_voters where poll_id = p_poll and email = lower(trim(p_email)) for update;
  if v.ballot_id is null then raise exception 'That vote is already gone.' using errcode = '22023'; end if;
  perform set_config('app.deleting_vote', v.ballot_id::text, true);
  delete from public.shirt_voters where ballot_id = v.ballot_id;
  delete from public.shirt_fights where ballot_id = v.ballot_id;
  delete from public.shirt_ballots where id = v.ballot_id;
  perform set_config('app.deleting_vote', '', true);
  perform app.log_activity('delete', 'shirt_votes', p.id, 'the vote of ' || v.email || ' in ' || p.title);
end $$;
