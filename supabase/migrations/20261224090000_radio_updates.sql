-- VITopia Radio: short updates typed in the dashboard, and a role that can do only that.
alter table public.roles drop constraint roles_slug_check;
alter table public.roles add constraint roles_slug_check check (slug in ('super_admin','event_admin','media_admin','content_admin','coordinator','radio_coordinator'));
insert into public.roles (slug, name, description) values
  ('radio_coordinator','Radio Coordinator','Writes the VITopia Radio updates on the website, and sees nothing else');

-- Like a sport coordinator, a radio coordinator is not general staff: drafts, media, analytics and other people stay out of reach.
create or replace function app.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$ select coalesce(app.current_role_slug() not in ('coordinator','radio_coordinator'), false) $$;

create table public.radio_updates (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 80),
  body text not null check (length(trim(body)) between 1 and 400),
  published_at timestamptz,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index radio_updates_live on public.radio_updates(published_at desc) where status = 'published';

-- The time shown beside an update is the moment it first went on the website.
create or replace function app.stamp_radio_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  return new;
end $$;
revoke execute on function app.stamp_radio_update() from public;

-- What the radio already says.
insert into public.radio_updates (title, body, published_at, status) values
  ('VITopia 2027 dates', 'VITopia 2027 runs from 19 to 21 February 2027 on the VIT-AP campus in Amaravati.', '2026-12-21T10:00+05:30', 'published'),
  ('How to register', 'VIT-AP students and guests from other colleges register on the VIT-AP events portal. Open the Registration page for the links.', '2026-12-21T10:05+05:30', 'published'),
  ('Pro-show line-up', 'The 2027 pro-show artists will be announced here first. Keep the radio on.', '2026-12-21T10:10+05:30', 'published');

create trigger stamp before insert or update on public.radio_updates for each row execute function app.stamp_radio_update();
create trigger touch before update on public.radio_updates for each row execute function app.touch();
create trigger audit after insert or update or delete on public.radio_updates for each row execute function app.audit();

alter table public.radio_updates enable row level security;
revoke all on public.radio_updates from anon, authenticated;
grant select on public.radio_updates to anon;
grant select, insert, update, delete on public.radio_updates to authenticated;
create policy "published rows are public" on public.radio_updates for select to anon, authenticated using (status = 'published');
create policy "radio desk reads all" on public.radio_updates for select to authenticated using ((select app.is_staff()) or (select app.has_role('radio_coordinator')));
create policy "role insert" on public.radio_updates for insert to authenticated with check ((select app.has_role('content_admin','radio_coordinator')));
create policy "role update" on public.radio_updates for update to authenticated using ((select app.has_role('content_admin','radio_coordinator'))) with check ((select app.has_role('content_admin','radio_coordinator')));
create policy "role delete" on public.radio_updates for delete to authenticated using ((select app.has_role('content_admin','radio_coordinator')));
