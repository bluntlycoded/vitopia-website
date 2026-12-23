-- Sports registration: members, same-campus teams, ID checks, QR tickets and sport coordinators.
-- Nobody writes to these tables directly (campuses excepted). Every change goes through an app.* function
-- that checks the caller, so the rules hold whatever the website does.

-- ---------- coordinators ----------
alter table public.roles drop constraint roles_slug_check;
alter table public.roles add constraint roles_slug_check check (slug in ('super_admin','event_admin','media_admin','content_admin','coordinator'));
insert into public.roles (slug, name, description) values
  ('coordinator','Coordinator','Checks IDs, confirms entries and scans tickets, only for the sports they are given');

-- A coordinator is not general staff: drafts, media, analytics and other people stay out of reach.
create or replace function app.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$ select coalesce(app.current_role_slug() <> 'coordinator', false) $$;

-- Marks accounts made by signing up for sports, so the Users page can leave them out.
alter table public.profiles add column is_participant boolean not null default false;
-- Members now have profiles too, so staff may only read other organisers' profiles.
drop policy "read own profile or staff" on public.profiles;
create policy "read own profile or organisers" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select app.is_super()) or ((select app.is_staff()) and role_id is not null));

-- ---------- tables ----------
create table public.campuses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 120),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index campuses_name_idx on public.campuses(lower(trim(name)));

create table public.sports_registration (
  id boolean primary key default true check (id),
  is_open boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.sports_registration default values;

-- Who may register: whole college domains ("@college.edu") or single addresses. An empty list lets nobody in.
create table public.portal_emails (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name = lower(name) and name ~ '^[^@\s]*@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now()
);

create table public.sport_settings (
  event_id uuid primary key references public.events(id) on delete cascade,
  is_open boolean not null default false,
  min_players int not null check (min_players between 1 and 40),
  max_players int not null check (max_players between 1 and 40),
  updated_at timestamptz not null default now(),
  check (max_players >= min_players)
);

create table public.coordinator_events (
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  primary key (user_id, event_id)
);
create index coordinator_events_event_idx on public.coordinator_events(event_id);

create table public.sport_members (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  full_name text not null check (length(full_name) between 2 and 80),
  phone text not null check (phone ~ '^\+?[0-9]{10,13}$'),
  date_of_birth date not null,
  gender text not null check (gender in ('male','female','other')),
  side text not null check (side in ('men','women')), -- which events they enter
  campus_id uuid not null references public.campuses(id) on delete restrict,
  college_number text not null check (length(college_number) between 2 and 40),
  guardian_name text not null default '' check (length(guardian_name) <= 80),
  guardian_phone text not null default '' check (guardian_phone = '' or guardian_phone ~ '^\+?[0-9]{10,13}$'),
  guardian_agreed boolean not null default false,
  agreed_at timestamptz not null default now(),
  id_status text not null default 'not_checked' check (id_status in ('not_checked','checked','rejected')),
  id_note text not null default '',
  id_checked_by uuid references public.profiles(id) on delete set null,
  id_checked_at timestamptz,
  digilocker_ref text unique, -- one-way hash of the DigiLocker account, so one account cannot verify two people
  digilocker_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((gender = 'male' and side = 'men') or (gender = 'female' and side = 'women') or gender = 'other')
);
create index sport_members_campus_idx on public.sport_members(campus_id);

create table public.sport_entries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete restrict,
  campus_id uuid not null references public.campuses(id) on delete restrict,
  captain_id uuid not null references public.sport_members(user_id) on delete cascade,
  name text not null default '' check (length(name) <= 40), -- empty for solo sports
  join_code text not null unique,
  status text not null default 'forming' check (status in ('forming','submitted','confirmed','rejected','cancelled','withdrawn')),
  payment_ref text not null default '' check (length(payment_ref) <= 80),
  note text not null default '' check (length(note) <= 300),
  submitted_at timestamptz,
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index sport_entries_event_idx on public.sport_entries(event_id, status);
create index sport_entries_captain_idx on public.sport_entries(captain_id);
create unique index sport_entries_name_idx on public.sport_entries(event_id, lower(name)) where name <> '' and status in ('forming','submitted','confirmed');

create table public.sport_entry_members (
  entry_id uuid not null references public.sport_entries(id) on delete cascade,
  member_id uuid not null references public.sport_members(user_id) on delete cascade,
  event_id uuid not null references public.events(id) on delete restrict,
  state text not null check (state in ('invited','joined')),
  active boolean not null default true, -- false once the entry is over, which frees the player
  created_at timestamptz not null default now(),
  primary key (entry_id, member_id)
);
create index sport_entry_members_member_idx on public.sport_entry_members(member_id);
create unique index one_entry_per_sport on public.sport_entry_members(event_id, member_id) where active and state = 'joined';

create table public.sport_tickets (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.sport_entries(id) on delete cascade,
  member_id uuid not null references public.sport_members(user_id) on delete cascade,
  code text not null unique,
  status text not null default 'valid' check (status in ('valid','used','cancelled')),
  used_at timestamptz,
  used_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index one_live_ticket on public.sport_tickets(entry_id, member_id) where status <> 'cancelled';

create trigger touch before update on public.campuses for each row execute function app.touch();
create trigger audit after insert or update or delete on public.campuses for each row execute function app.audit();
create trigger audit after insert or update or delete on public.portal_emails for each row execute function app.audit();
create trigger touch before update on public.sport_members for each row execute function app.touch();
create trigger touch before update on public.sport_settings for each row execute function app.touch();

-- ---------- who may see what ----------
create function app.coordinates(p_event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.has_role('event_admin') or (coalesce(app.current_role_slug() = 'coordinator', false)
    and exists (select 1 from public.coordinator_events c where c.user_id = auth.uid() and c.event_id = p_event))
$$;
create function app.coordinates_member(p_member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.has_role('event_admin') or (coalesce(app.current_role_slug() = 'coordinator', false)
    and exists (select 1 from public.sport_entry_members m join public.sport_entries e on e.id = m.entry_id
      join public.coordinator_events c on c.event_id = e.event_id and c.user_id = auth.uid()
      where m.member_id = p_member and m.state = 'joined' and m.active and e.status in ('submitted','confirmed')))
$$;
create function app.coordinates_entry(p_entry uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.sport_entries e where e.id = p_entry and e.status not in ('forming','withdrawn') and app.coordinates(e.event_id))
$$;

do $$ declare t text; begin
  foreach t in array array['campuses','portal_emails','sports_registration','sport_settings','coordinator_events','sport_members','sport_entries','sport_entry_members','sport_tickets'] loop
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
grant select on public.campuses, public.sports_registration, public.sport_settings to anon, authenticated;
grant insert, update on public.campuses to authenticated;
create policy "active campuses are public" on public.campuses for select to anon, authenticated using (is_active or (select app.current_role_slug()) is not null);
create policy "event admin insert" on public.campuses for insert to authenticated with check ((select app.has_role('event_admin')));
create policy "event admin update" on public.campuses for update to authenticated using ((select app.has_role('event_admin'))) with check ((select app.has_role('event_admin')));
grant select, insert, delete on public.portal_emails to authenticated;
create policy "event admin reads" on public.portal_emails for select to authenticated using ((select app.has_role('event_admin')));
create policy "event admin adds" on public.portal_emails for insert to authenticated with check ((select app.has_role('event_admin')));
create policy "event admin removes" on public.portal_emails for delete to authenticated using ((select app.has_role('event_admin')));
create policy "switch is public" on public.sports_registration for select to anon, authenticated using (true);
create policy "sport settings are public" on public.sport_settings for select to anon, authenticated using (true);

grant select on public.coordinator_events, public.sport_members, public.sport_entries, public.sport_entry_members to authenticated;
-- The secret code is deliberately missing: only the ticket's owner can read it, through app.my_sports().
grant select (id, entry_id, member_id, status, used_at, used_by, created_at) on public.sport_tickets to authenticated;
create policy "own assignments or super" on public.coordinator_events for select to authenticated using (user_id = (select auth.uid()) or (select app.is_super()));
create policy "self or their coordinator" on public.sport_members for select to authenticated using (user_id = (select auth.uid()) or app.coordinates_member(user_id));
create policy "their coordinator" on public.sport_entries for select to authenticated using (status not in ('forming','withdrawn') and app.coordinates(event_id));
create policy "their coordinator" on public.sport_entry_members for select to authenticated using (app.coordinates_entry(entry_id));
create policy "their coordinator" on public.sport_tickets for select to authenticated using (app.coordinates_entry(entry_id));

-- ---------- helpers, not callable from outside ----------
create function app.refuse(p_message text) returns void language plpgsql set search_path = '' as $$
begin raise exception '%', p_message using errcode = '22023'; end $$;
create function app.short_code(p_groups int) returns text language sql volatile set search_path = '' as $$
  select string_agg(upper(left(replace(gen_random_uuid()::text, '-', ''), 4)), '-') from generate_series(1, p_groups)
$$;
create function app.sport_label(p_event uuid) returns text language sql stable security definer set search_path = '' as $$ select title from public.events where id = p_event $$;
create function app.me_as_member() returns public.sport_members
language plpgsql stable security definer set search_path = '' as $$
declare m public.sport_members;
begin
  select sm.* into m from public.sport_members sm join public.profiles p on p.id = sm.user_id where sm.user_id = auth.uid() and p.is_active;
  if m.user_id is null then perform app.refuse('Add your details first.'); end if;
  return m;
end $$;
-- Is this sport taking entries, and may this person enter it?
create function app.check_can_enter(p_event uuid, m public.sport_members) returns public.sport_settings
language plpgsql stable security definer set search_path = '' as $$
declare s public.sport_settings; e public.events;
begin
  select * into s from public.sport_settings where event_id = p_event;
  select * into e from public.events where id = p_event;
  if s.event_id is null or not s.is_open or e.status <> 'published' or not (select is_open from public.sports_registration)
     or e.edition_id is distinct from (select current_edition_id from public.site_state) then
    perform app.refuse('This sport is not taking entries right now.');
  end if;
  if e.division <> m.side then perform app.refuse(case when e.division = 'men' then 'This is a men''s event.' else 'This is a women''s event.' end); end if;
  if m.id_status = 'rejected' then perform app.refuse('A coordinator could not match your ID. Correct your details first.'); end if;
  return s;
end $$;
create function app.lock_entry(p_entry uuid) returns public.sport_entries
language plpgsql security definer set search_path = '' as $$
declare e public.sport_entries;
begin
  select * into e from public.sport_entries where id = p_entry for update;
  if e.id is null then perform app.refuse('That entry no longer exists.'); end if;
  return e;
end $$;
create function app.lock_my_team(p_entry uuid) returns public.sport_entries
language plpgsql security definer set search_path = '' as $$
declare e public.sport_entries;
begin
  e := app.lock_entry(p_entry);
  if e.captain_id is distinct from auth.uid() then raise exception 'Not allowed' using errcode = '42501'; end if;
  return e;
end $$;
create function app.lock_for_coordinator(p_entry uuid) returns public.sport_entries
language plpgsql security definer set search_path = '' as $$
declare e public.sport_entries;
begin
  e := app.lock_entry(p_entry);
  if e.status in ('forming','withdrawn') or not app.coordinates(e.event_id) then raise exception 'Not allowed' using errcode = '42501'; end if;
  if exists (select 1 from public.sport_entry_members where entry_id = p_entry and member_id = auth.uid()) then
    perform app.refuse('You are playing in this entry, so another coordinator has to handle it.');
  end if;
  return e;
end $$;

-- ---------- members ----------
-- Asked before a sign-in code is sent. People who have already registered are always let back in.
create function app.may_register(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
  select trim(p_email) ~ '^[^@\s]+@[^@\s]+$' and (exists (select 1 from public.portal_emails where name in (lower(trim(p_email)), '@' || split_part(lower(trim(p_email)), '@', 2)))
    or exists (select 1 from public.sport_members m join public.profiles p on p.id = m.user_id where lower(p.email) = lower(trim(p_email))))
$$;
create function app.start_participant() returns void
language sql security definer set search_path = '' as $$ update public.profiles set is_participant = true where id = auth.uid() and role_id is null and not is_participant $$;

create function app.save_member(p_name text, p_phone text, p_dob date, p_gender text, p_side text, p_campus uuid, p_number text, p_guardian_name text, p_guardian_phone text, p_guardian_agreed boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare old public.sport_members; busy boolean; minor boolean; today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and is_active) then raise exception 'Sign in first' using errcode = '42501'; end if;
  if p_dob is null or p_dob > today - interval '10 years' or p_dob < today - interval '100 years' then perform app.refuse('Check your date of birth.'); end if;
  minor := p_dob > today - interval '18 years';
  if minor and (coalesce(trim(p_guardian_name), '') = '' or coalesce(p_guardian_phone, '') = '' or p_guardian_agreed is not true) then
    perform app.refuse('You are under 18, so we need a parent or guardian''s name, phone number and consent.');
  end if;
  select * into old from public.sport_members where user_id = auth.uid() for update;
  if old.user_id is null then
    if not app.may_register((select email from public.profiles where id = auth.uid())) then perform app.refuse('This email address is not approved for registration.'); end if;
    if not (select is_open from public.sports_registration) then perform app.refuse('Sports registration is not open.'); end if;
  else
    busy := exists (select 1 from public.sport_entry_members where member_id = old.user_id and active and state = 'joined');
    if (busy or old.id_status = 'checked') and (old.gender, old.side, old.campus_id) is distinct from (p_gender, p_side, p_campus) then
      perform app.refuse('Your gender and campus are fixed while you have an entry or once your ID is checked. Ask a coordinator.');
    end if;
    if (old.id_status = 'checked' or (busy and old.id_status <> 'rejected')) and (old.full_name, old.date_of_birth, old.college_number) is distinct from (trim(p_name), p_dob, trim(p_number)) then
      perform app.refuse('Your name, date of birth and college ID number are fixed now. Ask a coordinator to correct them.');
    end if;
  end if;
  if old.campus_id is distinct from p_campus and not exists (select 1 from public.campuses where id = p_campus and is_active) then perform app.refuse('Choose your campus from the list.'); end if;
  insert into public.sport_members as sm (user_id, full_name, phone, date_of_birth, gender, side, campus_id, college_number, guardian_name, guardian_phone, guardian_agreed)
  values (auth.uid(), trim(p_name), p_phone, p_dob, p_gender, p_side, p_campus, trim(p_number),
    case when minor then trim(p_guardian_name) else '' end, case when minor then p_guardian_phone else '' end, minor)
  on conflict (user_id) do update set full_name = excluded.full_name, phone = excluded.phone, date_of_birth = excluded.date_of_birth, gender = excluded.gender,
    side = excluded.side, campus_id = excluded.campus_id, college_number = excluded.college_number, guardian_name = excluded.guardian_name,
    guardian_phone = excluded.guardian_phone, guardian_agreed = excluded.guardian_agreed,
    id_status = case when sm.id_status = 'rejected' then 'not_checked' else sm.id_status end,
    id_note = case when sm.id_status = 'rejected' then '' else sm.id_note end;
  perform app.start_participant();
end $$;

create function app.delete_member() returns void
language plpgsql security definer set search_path = '' as $$
declare m public.sport_members;
begin
  m := app.me_as_member();
  if exists (select 1 from public.sport_entry_members where member_id = m.user_id and active and state = 'joined') then
    perform app.refuse('Leave or withdraw your entries first. If one is confirmed, ask its coordinator to cancel it.');
  end if;
  delete from public.sport_members where user_id = m.user_id;
end $$;

-- Called by the server after DigiLocker itself has confirmed the person. DigiLocker's details replace typed ones.
create function app.record_digilocker(p_ref text, p_name text, p_dob date, p_gender text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.sport_members; today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  m := app.me_as_member();
  if exists (select 1 from public.sport_members where digilocker_ref = p_ref and user_id <> m.user_id) then perform app.refuse('That DigiLocker account already belongs to another registration.'); end if;
  if p_gender <> m.gender then perform app.refuse('DigiLocker shows a different gender from the one you entered. Correct your details, or ask a coordinator.'); end if;
  if p_dob > today - interval '18 years' and not m.guardian_agreed then perform app.refuse('DigiLocker shows you are under 18. Correct your date of birth and add a parent or guardian first.'); end if;
  update public.sport_members set digilocker_ref = p_ref, digilocker_at = now(), full_name = left(trim(p_name), 80), date_of_birth = p_dob where user_id = m.user_id;
end $$;

-- ---------- entries ----------
create function app.enter_sport(p_event uuid, p_name text, p_payment text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare m public.sport_members; s public.sport_settings; nid uuid; solo boolean; nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  m := app.me_as_member();
  s := app.check_can_enter(p_event, m);
  solo := s.max_players = 1;
  if not solo and length(nm) not between 3 and 40 then perform app.refuse('Give the team a name of 3 to 40 letters.'); end if;
  if exists (select 1 from public.sport_entry_members where event_id = p_event and member_id = m.user_id and active and state = 'joined') then perform app.refuse('You already have an entry in this sport.'); end if;
  if not solo and exists (select 1 from public.sport_entries where event_id = p_event and lower(name) = lower(nm) and status in ('forming','submitted','confirmed')) then perform app.refuse('Another team in this sport already has that name.'); end if;
  insert into public.sport_entries(event_id, campus_id, captain_id, name, join_code, status, payment_ref, submitted_at)
  values (p_event, m.campus_id, m.user_id, case when solo then '' else nm end, app.short_code(2), case when solo then 'submitted' else 'forming' end,
    case when solo then trim(coalesce(p_payment, '')) else '' end, case when solo then now() end) returning id into nid;
  insert into public.sport_entry_members(entry_id, member_id, event_id, state) values (nid, m.user_id, p_event, 'joined');
  return nid;
exception when unique_violation then perform app.refuse('That name was just taken, or you already have an entry in this sport.'); return null;
end $$;

create function app.add_to_team(e public.sport_entries, m public.sport_members) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.sport_settings;
begin
  s := app.check_can_enter(e.event_id, m);
  if e.status <> 'forming' then perform app.refuse('This team is already locked.'); end if;
  if e.campus_id <> m.campus_id then perform app.refuse('This team is from another campus. Teams are for players from one campus.'); end if;
  if (select count(*) from public.sport_entry_members where entry_id = e.id and state = 'joined') >= s.max_players then perform app.refuse('This team is full.'); end if;
  insert into public.sport_entry_members(entry_id, member_id, event_id, state) values (e.id, m.user_id, e.event_id, 'joined')
  on conflict (entry_id, member_id) do update set state = 'joined';
exception when unique_violation then perform app.refuse('You are already in a team for this sport.');
end $$;
create function app.join_team(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare m public.sport_members; eid uuid;
begin
  m := app.me_as_member();
  select id into eid from public.sport_entries where replace(join_code, '-', '') = upper(regexp_replace(p_code, '[^0-9a-zA-Z]', '', 'g')) and name <> '' and status in ('forming','submitted','confirmed');
  if eid is null then perform app.refuse('No team has that code. Check it with your captain.'); end if;
  perform app.add_to_team(app.lock_entry(eid), m);
  return eid;
end $$;
create function app.answer_invite(p_entry uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.sport_members; e public.sport_entries;
begin
  m := app.me_as_member(); e := app.lock_entry(p_entry);
  if not exists (select 1 from public.sport_entry_members where entry_id = p_entry and member_id = m.user_id and state = 'invited' and active) then perform app.refuse('That invitation is no longer there.'); end if;
  if p_accept then perform app.add_to_team(e, m);
  else delete from public.sport_entry_members where entry_id = p_entry and member_id = m.user_id and state = 'invited'; end if;
end $$;
-- Says nothing about whether the address is registered, so it cannot be used to look people up.
create function app.invite_to_team(p_entry uuid, p_email text) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.sport_entries; target uuid;
begin
  e := app.lock_my_team(p_entry);
  if e.status <> 'forming' then perform app.refuse('This team is already locked.'); end if;
  if (select count(*) from public.sport_entry_members where entry_id = p_entry and state = 'invited') >= 40 then perform app.refuse('That is a lot of open invitations. Wait for some answers.'); end if;
  select m.user_id into target from public.sport_members m join public.profiles p on p.id = m.user_id
  where lower(p.email) = lower(trim(p_email)) and p.is_active and m.campus_id = e.campus_id and m.side = (select division from public.events where id = e.event_id);
  if target is not null then
    insert into public.sport_entry_members(entry_id, member_id, event_id, state) values (p_entry, target, e.event_id, 'invited') on conflict do nothing;
  end if;
end $$;
create function app.remove_from_team(p_entry uuid, p_member uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.sport_entries;
begin
  e := app.lock_entry(p_entry);
  if auth.uid() is distinct from e.captain_id and auth.uid() is distinct from p_member then raise exception 'Not allowed' using errcode = '42501'; end if;
  if e.status <> 'forming' then perform app.refuse('This team is locked. Ask the coordinator to change it.'); end if;
  if p_member = e.captain_id then perform app.refuse('The captain cannot leave. Withdraw the team instead.'); end if;
  delete from public.sport_entry_members where entry_id = p_entry and member_id = p_member;
end $$;
create function app.submit_team(p_entry uuid, p_payment text) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.sport_entries; s public.sport_settings; n int;
begin
  e := app.lock_my_team(p_entry);
  if e.status <> 'forming' then perform app.refuse('This team has already been sent.'); end if;
  s := app.check_can_enter(e.event_id, app.me_as_member());
  select count(*) into n from public.sport_entry_members where entry_id = p_entry and state = 'joined';
  if n < s.min_players then perform app.refuse(format('You need %s players and have %s.', s.min_players, n)); end if;
  if n > s.max_players then perform app.refuse(format('This sport allows %s players at most.', s.max_players)); end if;
  delete from public.sport_entry_members where entry_id = p_entry and state = 'invited';
  update public.sport_entries set status = 'submitted', submitted_at = now(), payment_ref = trim(coalesce(p_payment, '')), note = '' where id = p_entry;
end $$;
create function app.withdraw_entry(p_entry uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.sport_entries;
begin
  e := app.lock_my_team(p_entry);
  if e.status not in ('forming','submitted') then perform app.refuse('Ask the coordinator to cancel this entry.'); end if;
  delete from public.sport_entry_members where entry_id = p_entry and state = 'invited';
  update public.sport_entry_members set active = false where entry_id = p_entry;
  update public.sport_entries set status = 'withdrawn' where id = p_entry;
end $$;

-- Everything one member's page needs, and nothing about anyone outside their own teams.
create function app.my_sports() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'member', (select to_jsonb(m) - 'digilocker_ref' - 'id_checked_by' || jsonb_build_object('campus', c.name) from public.sport_members m join public.campuses c on c.id = m.campus_id where m.user_id = auth.uid()),
    'entries', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'event_id', e.event_id, 'sport', v.title, 'name', e.name, 'campus', c.name, 'status', e.status, 'note', e.note, 'state', me.state,
        'captain', e.captain_id = auth.uid(), 'code', case when me.state = 'joined' and e.name <> '' and e.status = 'forming' then e.join_code end, 'payment_ref', case when e.captain_id = auth.uid() then e.payment_ref else '' end,
        'min', s.min_players, 'max', s.max_players,
        'players', (select jsonb_agg(jsonb_build_object('id', p.member_id, 'name', pm.full_name, 'captain', p.member_id = e.captain_id, 'state', p.state, 'id_status', pm.id_status) order by p.member_id <> e.captain_id, p.created_at)
          from public.sport_entry_members p join public.sport_members pm on pm.user_id = p.member_id where p.entry_id = e.id and (p.state = 'joined' or e.captain_id = auth.uid())),
        'ticket', (select jsonb_build_object('code', t.code, 'status', t.status, 'used_at', t.used_at) from public.sport_tickets t where t.entry_id = e.id and t.member_id = auth.uid() and t.status <> 'cancelled')
      ) order by e.created_at desc)
      from public.sport_entry_members me join public.sport_entries e on e.id = me.entry_id join public.events v on v.id = e.event_id join public.campuses c on c.id = e.campus_id left join public.sport_settings s on s.event_id = e.event_id
      where me.member_id = auth.uid() and e.status <> 'withdrawn'), '[]'::jsonb))
$$;

-- ---------- coordinators at work ----------
create function app.check_member_id(p_member uuid, p_ok boolean, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.sport_members;
begin
  if not app.coordinates_member(p_member) then raise exception 'Not allowed' using errcode = '42501'; end if;
  if p_member = auth.uid() then perform app.refuse('Another coordinator has to check your own ID.'); end if;
  select * into m from public.sport_members where user_id = p_member for update;
  if not p_ok and exists (select 1 from public.sport_entry_members x join public.sport_entries e on e.id = x.entry_id where x.member_id = p_member and x.active and e.status = 'confirmed') then
    perform app.refuse('This player has a confirmed entry. Cancel that first.');
  end if;
  if not p_ok and length(trim(coalesce(p_note, ''))) < 3 then perform app.refuse('Say what does not match, so the player can correct it.'); end if;
  update public.sport_members set id_status = case when p_ok then 'checked' else 'rejected' end, id_note = case when p_ok then '' else left(trim(p_note), 300) end, id_checked_by = auth.uid(), id_checked_at = now() where user_id = p_member;
  perform app.log_activity(case when p_ok then 'id_checked' else 'id_rejected' end, 'sport_members', p_member, m.full_name);
end $$;

create function app.decide_entry(p_entry uuid, p_decision text, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.sport_entries; nt text := left(trim(coalesce(p_note, '')), 300);
begin
  e := app.lock_for_coordinator(p_entry);
  if p_decision not in ('confirmed','rejected','returned','cancelled') then perform app.refuse('Unknown decision.'); end if;
  if p_decision in ('confirmed','rejected') and e.status <> 'submitted' or p_decision = 'cancelled' and e.status <> 'confirmed' or p_decision = 'returned' and e.status not in ('submitted','confirmed') then
    perform app.refuse('Someone already changed this entry. Reload the page.');
  end if;
  if p_decision = 'returned' and e.name = '' then perform app.refuse('A solo entry has no team to change. Reject it instead.'); end if;
  if p_decision <> 'confirmed' and length(nt) < 3 then perform app.refuse('Give a reason. The players will see it.'); end if;
  if p_decision = 'confirmed' then
    perform 1 from public.sport_members where user_id in (select member_id from public.sport_entry_members where entry_id = p_entry) order by user_id for update;
    if exists (select 1 from public.sport_entry_members x join public.sport_members m on m.user_id = x.member_id where x.entry_id = p_entry and m.id_status <> 'checked') then
      perform app.refuse('Check every player''s ID before confirming.');
    end if;
    insert into public.sport_tickets(entry_id, member_id, code) select p_entry, member_id, app.short_code(4) from public.sport_entry_members where entry_id = p_entry and state = 'joined';
  else
    if exists (select 1 from public.sport_tickets where entry_id = p_entry and status = 'used') then perform app.refuse('A player has already checked in with this entry.'); end if;
    update public.sport_tickets set status = 'cancelled' where entry_id = p_entry and status = 'valid';
    if p_decision <> 'returned' then update public.sport_entry_members set active = false where entry_id = p_entry; end if;
  end if;
  update public.sport_entries set status = case when p_decision = 'returned' then 'forming' else p_decision end, note = case when p_decision = 'confirmed' then '' else nt end, decided_by = auth.uid(), decided_at = now() where id = p_entry;
  perform app.log_activity('entry_' || p_decision, 'sport_entries', p_entry, coalesce(nullif(e.name, ''), (select full_name from public.sport_members where user_id = e.captain_id)) || ', ' || app.sport_label(e.event_id));
end $$;

-- For a lost phone or a shared screenshot: the old code stops working at once.
create function app.reissue_ticket(p_ticket uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.sport_tickets; e public.sport_entries;
begin
  select * into t from public.sport_tickets where id = p_ticket;
  if t.id is null then raise exception 'Not allowed' using errcode = '42501'; end if;
  e := app.lock_for_coordinator(t.entry_id);
  update public.sport_tickets set status = 'cancelled' where id = p_ticket and status = 'valid';
  if not found then perform app.refuse('Only an unused ticket can be replaced.'); end if;
  insert into public.sport_tickets(entry_id, member_id, code) values (t.entry_id, t.member_id, app.short_code(4));
  perform app.log_activity('ticket_reissued', 'sport_tickets', p_ticket, (select full_name from public.sport_members where user_id = t.member_id) || ', ' || app.sport_label(e.event_id));
end $$;

-- One statement marks the ticket used, so two scanners can never both let the same ticket in.
create function app.scan_ticket(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t public.sport_tickets; e public.sport_entries; r text; who jsonb;
begin
  if not (app.has_role('event_admin') or coalesce(app.current_role_slug() = 'coordinator', false)) then raise exception 'Not allowed' using errcode = '42501'; end if;
  select * into t from public.sport_tickets where replace(code, '-', '') = upper(regexp_replace(regexp_replace(p_code, '^VITOPIA:', '', 'i'), '[^0-9a-zA-Z]', '', 'g'));
  if t.id is null then return jsonb_build_object('result', 'invalid', 'message', 'This is not a VITopia sports ticket.'); end if;
  select * into e from public.sport_entries where id = t.entry_id;
  if not app.coordinates(e.event_id) then return jsonb_build_object('result', 'invalid', 'message', 'This ticket is for a sport you do not look after.'); end if;
  update public.sport_tickets set status = 'used', used_at = now(), used_by = auth.uid() where id = t.id and status = 'valid' and e.status = 'confirmed';
  r := case when found then 'valid' when (select status from public.sport_tickets where id = t.id) = 'used' then 'used' else 'invalid' end;
  who := (select jsonb_build_object('ticket', x.id, 'name', m.full_name, 'college_number', m.college_number, 'campus', c.name, 'team', e.name, 'sport', app.sport_label(e.event_id), 'used_at', x.used_at, 'used_by', p.display_name)
    from public.sport_tickets x join public.sport_members m on m.user_id = x.member_id join public.campuses c on c.id = m.campus_id left join public.profiles p on p.id = x.used_by where x.id = t.id);
  if r = 'valid' then perform app.log_activity('ticket_used', 'sport_tickets', t.id, (who->>'name') || ', ' || (who->>'sport')); end if;
  return who || jsonb_build_object('result', r, 'message', case r when 'valid' then 'Let them in.' when 'used' then 'This ticket has already been used.' else 'This ticket was cancelled.' end);
end $$;
create function app.undo_scan(p_ticket uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.sport_tickets; e public.sport_entries;
begin
  select * into t from public.sport_tickets where id = p_ticket;
  if t.id is null then raise exception 'Not allowed' using errcode = '42501'; end if;
  e := app.lock_for_coordinator(t.entry_id);
  update public.sport_tickets set status = 'valid', used_at = null, used_by = null where id = p_ticket and status = 'used';
  if not found then perform app.refuse('This ticket has not been used.'); end if;
  perform app.log_activity('ticket_undone', 'sport_tickets', p_ticket, (select full_name from public.sport_members where user_id = t.member_id) || ', ' || app.sport_label(e.event_id));
end $$;

-- ---------- set-up ----------
create function app.open_sports_registration(p_open boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app.has_role('event_admin') then raise exception 'Not allowed' using errcode = '42501'; end if;
  update public.sports_registration set is_open = p_open is true, updated_at = now();
  perform app.log_activity(case when p_open then 'open' else 'close' end, 'sports_registration', null, 'Sports registration');
end $$;
create function app.save_sport_settings(p_event uuid, p_open boolean, p_min int, p_max int) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.events;
begin
  if not app.has_role('event_admin') then raise exception 'Not allowed' using errcode = '42501'; end if;
  select e.* into v from public.events e join public.event_categories c on c.id = e.category_id where e.id = p_event and c.grouping = 'sports';
  if v.id is null then perform app.refuse('That is not a sport.'); end if;
  if v.division not in ('men','women') then perform app.refuse('Set this sport to men or women first, on its event page.'); end if;
  if p_min is null or p_max is null or p_min < 1 or p_max > 40 or p_max < p_min then perform app.refuse('Use 1 to 40 players, with the most at least as high as the fewest.'); end if;
  if exists (select 1 from public.sport_settings s where s.event_id = p_event and (s.max_players = 1) <> (p_max = 1))
     and exists (select 1 from public.sport_entries where event_id = p_event and status in ('forming','submitted','confirmed')) then
    perform app.refuse('This sport already has entries, so it cannot switch between solo and team.');
  end if;
  insert into public.sport_settings(event_id, is_open, min_players, max_players) values (p_event, p_open is true, p_min, p_max)
  on conflict (event_id) do update set is_open = excluded.is_open, min_players = excluded.min_players, max_players = excluded.max_players;
  perform app.log_activity('update', 'sport_settings', p_event, v.title);
end $$;
create function app.set_coordinator_sports(p_user uuid, p_events uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super();
  if not exists (select 1 from public.profiles p join public.roles r on r.id = p.role_id where p.id = p_user and r.slug = 'coordinator') then perform app.refuse('Give this person the Coordinator role first.'); end if;
  if exists (select 1 from unnest(p_events) x where not exists (select 1 from public.events e join public.event_categories c on c.id = e.category_id where e.id = x and c.grouping = 'sports')) then perform app.refuse('One of those is not a sport.'); end if;
  delete from public.coordinator_events where user_id = p_user and event_id <> all(p_events);
  insert into public.coordinator_events(user_id, event_id) select p_user, x from unnest(p_events) x on conflict do nothing;
  perform app.log_activity('set_sports', 'profiles', p_user, (select email from public.profiles where id = p_user) || ' looks after ' || coalesce((select string_agg(title, ', ' order by title) from public.events where id = any(p_events)), 'no sports'));
end $$;

revoke execute on all functions in schema app from public;
grant execute on function app.may_register(text) to anon, authenticated;
grant execute on function app.coordinates(uuid), app.coordinates_member(uuid), app.coordinates_entry(uuid), app.start_participant(),
  app.save_member(text,text,date,text,text,uuid,text,text,text,boolean), app.delete_member(), app.record_digilocker(text,text,date,text),
  app.enter_sport(uuid,text,text), app.join_team(text), app.answer_invite(uuid,boolean), app.invite_to_team(uuid,text), app.remove_from_team(uuid,uuid),
  app.submit_team(uuid,text), app.withdraw_entry(uuid), app.my_sports(), app.check_member_id(uuid,boolean,text), app.decide_entry(uuid,text,text),
  app.reissue_ticket(uuid), app.scan_ticket(text), app.undo_scan(uuid), app.open_sports_registration(boolean),
  app.save_sport_settings(uuid,boolean,int,int), app.set_coordinator_sports(uuid,uuid[]) to authenticated;
