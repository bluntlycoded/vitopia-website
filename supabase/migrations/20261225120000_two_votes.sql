-- Two votes, one for T-shirts and one for hoodies. Each has its own designs, rounds, dates, votes and results, and a person votes once in each.
-- Every function that works on "the current round" now asks which vote is meant. Left out, it is the T-shirts, so the site before this change keeps working while the new one is put live.
alter table public.shirt_polls add column kind text not null default 'tshirt' check (kind in ('tshirt','hoodie'));
drop index public.shirt_polls_one_current;
create unique index shirt_polls_one_current on public.shirt_polls(kind) where is_current;
insert into public.shirt_polls(kind, title) values ('hoodie', 'VITopia 2027 hoodie');

-- A design also keeps its designer's registration number and the picture exactly as it was sent.
-- shape: the outline of the shirt or hoodie in that picture, for designs whose 3D view is made from the designer's own photograph (src/components/vote/fit.ts).
alter table public.shirt_designs
  add column kind text not null default 'tshirt' check (kind in ('tshirt','hoodie')),
  add column reg_no text check (reg_no ~ '^[0-9]{2}[A-Z]{3}[0-9]{4,5}$'),
  add column original_id uuid references public.media(id) on delete restrict,
  add column shape jsonb check (shape is null or coalesce(jsonb_typeof(shape->'f'->'o') = 'array' and jsonb_typeof(shape->'b'->'o') = 'array' and length(shape::text) < 9000, false)),
  drop constraint shirt_designs_number_key,
  add constraint shirt_designs_number_key unique (kind, number), -- an entry with a T-shirt and a hoodie has the same number in both votes
  drop constraint shirt_designs_front_fit_check,
  drop constraint shirt_designs_back_fit_check,
  add constraint shirt_designs_front_fit_check check (front_fit in ('print','body','full','whole')), -- whole: no 3D view, the picture as it is
  add constraint shirt_designs_back_fit_check check (back_fit in ('print','body','full'));
create index shirt_designs_original on public.shirt_designs(original_id);

drop function app.shirts_frozen();
create function app.shirts_frozen(p_kind text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.shirt_polls p where p.kind = p_kind and p.is_current and (p.is_open or exists (select from public.shirt_ballots b where b.poll_id = p.id)))
$$;
create or replace function app.guard_shirt_design() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.shirt_polls where is_current and (tg_op <> 'INSERT' and kind = old.kind or tg_op <> 'DELETE' and kind = new.kind) order by kind for share; -- a round cannot open halfway through a change
  if (tg_op <> 'INSERT' and old.status = 'published' and app.shirts_frozen(old.kind)) or (tg_op <> 'DELETE' and new.status = 'published' and app.shirts_frozen(new.kind)) then
    raise exception 'Voting has started, so these designs are locked. Start a new round to change them.' using errcode = '22023'; end if;
  if tg_op = 'DELETE' then return old; end if;
  new.reg_no := nullif(upper(trim(new.reg_no)), '');
  if tg_op = 'UPDATE' and new.shape is not distinct from old.shape and (new.front_id, new.back_id, new.kind) is distinct from (old.front_id, old.back_id, old.kind) then new.shape := null; end if; -- the outline belongs to the old picture
  return new;
end $$;

drop function app.cast_shirt_vote(text,text,uuid[]);
create function app.cast_shirt_vote(p_google_id text, p_email text, p_picks uuid[], p_kind text default 'tshirt') returns text
language plpgsql security definer set search_path = '' as $$
declare p public.shirt_polls; mail text := lower(trim(p_email)); ballot uuid := gen_random_uuid();
begin
  if mail is null or mail !~ '^[^@[:space:]]+@(vitap|vitapstudent)\.ac\.in$' or coalesce(p_google_id, '') = '' then return 'account'; end if;
  select * into p from public.shirt_polls where is_current and kind = p_kind for share; -- closing waits for votes already being counted
  if p.id is null or not app.shirt_poll_live(p) then return 'closed'; end if;
  if array_length(p_picks, 1) is distinct from 3 or array_ndims(p_picks) <> 1
    or (select count(distinct d.id) from public.shirt_designs d where d.id = any(p_picks) and d.kind = p.kind and d.status = 'published') <> 3 then return 'picks'; end if;
  insert into public.shirt_voters(poll_id, google_id, email, ballot_id) values (p.id, p_google_id, mail, ballot) on conflict do nothing;
  if not found then return 'already'; end if;
  insert into public.shirt_ballots(id, poll_id, first_id, second_id, third_id) values (ballot, p.id, p_picks[1], p_picks[2], p_picks[3]);
  return 'counted';
end $$;
drop function app.my_shirt_vote(text,text);
create function app.my_shirt_vote(p_google_id text, p_email text, p_kind text default 'tshirt') returns uuid[]
language sql stable security definer set search_path = '' as $$
  select array[b.first_id, b.second_id, b.third_id] from public.shirt_voters v join public.shirt_polls p on p.id = v.poll_id and p.is_current and p.kind = p_kind join public.shirt_ballots b on b.id = v.ballot_id
  where v.google_id = p_google_id or v.email = lower(trim(p_email)) order by v.google_id = p_google_id desc limit 1
$$;

-- The designs people choose from. Never the name. A hoodie without an outline of its own is shown as its picture, because a plain 3D shirt would be wrong.
drop function app.shirt_rack();
create function app.shirt_rack(p_kind text default 'tshirt') returns table (id uuid, n int, front text, back text, front_full boolean, back_full boolean, reg text, front_fit text, back_fit text, shape jsonb, original text)
language sql stable security definer set search_path = '' as $$
  select d.id, d.number, f.url, b.url, d.front_fit = 'full', d.back_fit = 'full', d.reg_no, case when d.kind = 'hoodie' and d.shape is null then 'whole' else d.front_fit end, d.back_fit, d.shape, o.url
  from public.shirt_designs d join public.media f on f.id = d.front_id left join public.media b on b.id = d.back_id left join public.media o on o.id = d.original_id
  where d.status = 'published' and d.kind = p_kind order by d.sort, d.number
$$;
create or replace function app.count_shirts(p_poll uuid) returns table (design_id uuid, number int, firsts int, seconds int, thirds int, points int)
language sql stable security definer set search_path = '' as $$
  select d.id, d.number, t.f, t.s, t.t, case when p.ranked then 3 * t.f + 2 * t.s + t.t else t.f + t.s + t.t end
  from public.shirt_polls p join public.shirt_designs d on d.kind = p.kind
  cross join lateral (select count(*) filter (where b.first_id = d.id)::int f, count(*) filter (where b.second_id = d.id)::int s, count(*) filter (where b.third_id = d.id)::int t from public.shirt_ballots b where b.poll_id = p.id) t
  where p.id = p_poll and (d.status = 'published' or t.f + t.s + t.t > 0)
  order by 6 desc, 3 desc, 4 desc, 2
$$;
drop function app.shirt_results();
create function app.shirt_results(p_kind text default 'tshirt') returns table (design_id uuid, number int, firsts int, seconds int, thirds int, points int)
language sql stable security definer set search_path = '' as $$
  select c.* from public.shirt_polls p cross join lateral app.count_shirts(p.id) c where p.is_current and p.kind = p_kind and p.show_results and not p.is_open
$$;

drop function app.share_shirt_counts(text[]);
create function app.share_shirt_counts(p_roles text[], p_kind text default 'tshirt') returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super();
  update public.shirt_polls set results_for = p_roles where is_current and kind = p_kind;
end $$;
drop function app.save_shirt_poll(text,timestamptz,timestamptz,boolean);
create function app.save_shirt_poll(p_title text, p_opens timestamptz, p_closes timestamptz, p_ranked boolean, p_kind text default 'tshirt') returns void
language plpgsql security definer set search_path = '' as $$
declare p public.shirt_polls;
begin
  perform app.require_super();
  select * into p from public.shirt_polls where is_current and kind = p_kind for update;
  if p.ranked is distinct from p_ranked and app.shirts_frozen(p_kind) then raise exception 'Voting has started, so the way votes count is locked.' using errcode = '22023'; end if;
  update public.shirt_polls set title = p_title, opens_at = p_opens, closes_at = p_closes, ranked = p_ranked where id = p.id;
end $$;
drop function app.open_shirt_poll(boolean);
create function app.open_shirt_poll(p_open boolean, p_kind text default 'tshirt') returns void
language plpgsql security definer set search_path = '' as $$
declare p public.shirt_polls;
begin
  perform app.require_super();
  select * into p from public.shirt_polls where is_current and kind = p_kind for update;
  if p_open and p.show_results then raise exception 'The results are public, so this round is over. Start a new round instead.' using errcode = '22023'; end if;
  if p_open and p.closes_at <= now() then raise exception 'The closing time has passed. Change it first.' using errcode = '22023'; end if;
  if p_open and (select count(*) from public.shirt_designs where status = 'published' and kind = p_kind) < 3 then raise exception 'Publish at least three designs first.' using errcode = '22023'; end if;
  update public.shirt_polls set is_open = p_open where id = p.id;
end $$;
drop function app.show_shirt_results(boolean);
create function app.show_shirt_results(p_show boolean, p_kind text default 'tshirt') returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super();
  if p_show and exists (select from public.shirt_polls where is_current and kind = p_kind and is_open) then raise exception 'Close voting first.' using errcode = '22023'; end if;
  update public.shirt_polls set show_results = p_show where is_current and kind = p_kind;
end $$;
drop function app.new_shirt_round(text);
create function app.new_shirt_round(p_title text, p_kind text default 'tshirt') returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super();
  if exists (select from public.shirt_polls where is_current and kind = p_kind and is_open for update) then raise exception 'Close voting first.' using errcode = '22023'; end if;
  update public.shirt_polls set is_current = false where is_current and kind = p_kind;
  insert into public.shirt_polls(kind, title) values (p_kind, p_title);
end $$;

do $$ declare f text; begin
  foreach f in array array['shirts_frozen(text)','shirt_rack(text)','cast_shirt_vote(text,text,uuid[],text)','my_shirt_vote(text,text,text)','shirt_results(text)','save_shirt_poll(text,timestamptz,timestamptz,boolean,text)','open_shirt_poll(boolean,text)','show_shirt_results(boolean,text)','new_shirt_round(text,text)','share_shirt_counts(text[],text)'] loop
    execute format('revoke execute on function app.%s from public', f);
  end loop;
end $$;
grant execute on function app.cast_shirt_vote(text,text,uuid[],text), app.my_shirt_vote(text,text,text), app.shirt_rack(text), app.shirt_results(text) to vote_desk; -- the server asks only after someone has signed in
grant execute on function app.save_shirt_poll(text,timestamptz,timestamptz,boolean,text), app.open_shirt_poll(boolean,text), app.show_shirt_results(boolean,text), app.new_shirt_round(text,text), app.share_shirt_counts(text[],text) to authenticated;

-- Designs are for people who have signed in, so a picture that is only on a design is not in the public picture list either.
create or replace function app.only_on_a_shirt(p_media uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.shirt_designs where front_id = p_media or back_id = p_media or original_id = p_media)
    and not exists (select from public.merchandise where image_id = p_media) and not exists (select from public.gallery where media_id = p_media) and not exists (select from public.events where image_id = p_media)
    and not exists (select from public.artists where image_id = p_media) and not exists (select from public.teams where image_id = p_media) and not exists (select from public.sponsors where logo_id = p_media)
    and not exists (select from public.festival_editions where cover_id = p_media) and not exists (select from public.accommodation where image_id = p_media)
$$;
