-- Any university can register: any email address may sign up, and players can add a university that is not listed.
alter table public.sports_registration add column any_email boolean not null default true;
-- One that a player typed in works at once for them and their team, but stays off the public list until an admin accepts it.
alter table public.campuses add column listed boolean not null default true, add column added_by uuid references public.profiles(id) on delete set null;
create index campuses_added_by_idx on public.campuses(added_by);
drop policy "active campuses are public" on public.campuses;
create policy "listed campuses are public" on public.campuses for select to anon, authenticated using ((is_active and listed) or (select app.current_role_slug()) is not null);

create or replace function app.may_register(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
  select trim(p_email) ~ '^[^@\s]+@[^@\s]+$' and ((select any_email from public.sports_registration)
    or exists (select 1 from public.portal_emails where name in (lower(trim(p_email)), '@' || split_part(lower(trim(p_email)), '@', 2)))
    or exists (select 1 from public.sport_members m join public.profiles p on p.id = m.user_id where lower(p.email) = lower(trim(p_email))))
$$;

create function app.add_my_campus(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c public.campuses; nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'); nid uuid;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and is_active) then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not (select is_open from public.sports_registration) then perform app.refuse('Sports registration is not open.'); end if;
  if length(nm) not between 4 and 120 or nm !~ '[[:alpha:]]{2}' or nm ~* '(https?:|www\.|[<>@])' then perform app.refuse('Type the full name of your university or college.'); end if;
  select * into c from public.campuses where lower(trim(name)) = lower(nm);
  if c.id is not null then
    if not c.is_active then perform app.refuse('That university is not taking part. Ask the organisers.'); end if;
    return c.id;
  end if;
  if (select count(*) from public.campuses where added_by = auth.uid()) >= 3 then perform app.refuse('You have added several universities already. Ask the organisers to correct yours.'); end if;
  insert into public.campuses(name, listed, added_by) values (nm, false, auth.uid()) returning id into nid;
  return nid;
exception when unique_violation then return (select id from public.campuses where lower(trim(name)) = lower(nm) and is_active);
end $$;

-- For two spellings of one university. Moves its players and teams across, then removes the spare name.
create function app.merge_campus(p_from uuid, p_into uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.campuses; b public.campuses;
begin
  if not app.has_role('event_admin') then raise exception 'Not allowed' using errcode = '42501'; end if;
  select * into a from public.campuses where id = p_from for update; select * into b from public.campuses where id = p_into for update;
  if a.id is null or b.id is null or a.id = b.id then perform app.refuse('Choose a different campus.'); end if;
  update public.sport_members set campus_id = b.id where campus_id = a.id;
  update public.sport_entries set campus_id = b.id where campus_id = a.id;
  delete from public.campuses where id = a.id;
  perform app.log_activity('merge', 'campuses', b.id, a.name || ' into ' || b.name);
end $$;
create function app.allow_any_email(p_any boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app.has_role('event_admin') then raise exception 'Not allowed' using errcode = '42501'; end if;
  update public.sports_registration set any_email = p_any is true, updated_at = now();
  perform app.log_activity('update', 'sports_registration', null, case when p_any then 'Any email address can register' else 'Only approved email addresses can register' end);
end $$;
revoke execute on function app.add_my_campus(text), app.merge_campus(uuid,uuid), app.allow_any_email(boolean) from public;
grant execute on function app.add_my_campus(text), app.merge_campus(uuid,uuid), app.allow_any_email(boolean) to authenticated;
