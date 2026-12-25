-- 1. An Admin runs the whole dashboard except accounts, themes, website settings, the activity log and the control of the votes.
-- 2. Nothing below a Super Admin changes the website by itself: their changes become requests, and a Super Admin approves each one.
alter table public.roles drop constraint roles_slug_check;
alter table public.roles add constraint roles_slug_check check (slug in ('super_admin','admin','event_admin','media_admin','content_admin','viewer','coordinator','radio_coordinator'));
insert into public.roles (slug, name, description) values
  ('admin','Admin','Everything Event, Media and Content Admins can do. No accounts, themes, website settings or control of the votes');

-- An Admin passes wherever one of the three narrower admins does.
create or replace function app.has_role(variadic allowed text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(r.slug = 'super_admin' or r.slug = any(allowed) or (r.slug = 'admin' and allowed && array['event_admin','media_admin','content_admin']), false)
  from (select app.current_role_slug() as slug) r
$$;
-- The live counts are shared role by role, so sharing them with Event Admins does not also share them with Admins.
alter table public.shirt_polls drop constraint shirt_polls_results_for_check;
alter table public.shirt_polls add constraint shirt_polls_results_for_check check (results_for <@ array['admin','event_admin','media_admin','content_admin']);
create or replace function app.can_see_shirt_counts(p_poll uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.has_role('viewer') or exists (select from public.shirt_polls p where p.id = p_poll and app.current_role_slug() = any(p.results_for))
$$;

-- ---------- requests ----------
create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  action text not null check (length(action) between 1 and 60),
  args jsonb not null, -- what the server needs to make the change; emptied once the request is settled
  target text not null default '' check (length(target) <= 120),
  title text not null check (length(title) between 1 and 300),
  changes jsonb not null default '[]',
  status text not null default 'waiting' check (status in ('waiting','approved','declined','withdrawn')),
  note text not null default '' check (length(note) <= 300),
  asked_by uuid not null references public.profiles(id) on delete cascade,
  asker text not null, asker_role text not null,
  asked_at timestamptz not null default now(),
  settled_by uuid references public.profiles(id) on delete set null,
  settled_at timestamptz
);
create index approvals_status_idx on public.approvals(status, asked_at);
create index approvals_asker_idx on public.approvals(asked_by, asked_at desc);
create index approvals_target_idx on public.approvals(target);
create index approvals_settled_by_idx on public.approvals(settled_by);
alter table public.approvals enable row level security;
revoke all on public.approvals from anon, authenticated;
grant select on public.approvals to authenticated;
create policy "own requests, or all for a super" on public.approvals for select to authenticated using (asked_by = (select auth.uid()) or (select app.is_super()));

create function app.ask_approval(p_action text, p_args jsonb, p_target text, p_title text, p_changes jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare r text := app.current_role_slug(); nid uuid;
begin
  if r is null or r in ('viewer','super_admin') then raise exception 'Not allowed' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 7));
  select id into nid from public.approvals where asked_by = auth.uid() and status = 'waiting' and action = p_action and args = p_args; -- pressed twice
  if nid is not null then return nid; end if;
  if (select count(*) from public.approvals where asked_by = auth.uid() and status = 'waiting') >= 100 then
    raise exception 'You have 100 changes waiting. Ask a Super Admin to go through them first.' using errcode = '22023';
  end if;
  insert into public.approvals(action, args, target, title, changes, asked_by, asker, asker_role)
  select p_action, p_args, p_target, left(p_title, 300), p_changes, p.id, coalesce(nullif(p.display_name, ''), p.email), r from public.profiles p where p.id = auth.uid() returning id into nid;
  return nid;
end $$;
-- Runs in the same transaction as the change it approves, so the two always happen together and only once.
create function app.settle_approval(p_id uuid, p_ok boolean, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.approvals;
begin
  perform app.require_super();
  select * into a from public.approvals where id = p_id for update;
  if a.id is null or a.status <> 'waiting' then raise exception 'This request is already settled. Reload the page.' using errcode = '22023'; end if;
  update public.approvals set status = case when p_ok then 'approved' else 'declined' end, note = left(trim(coalesce(p_note, '')), 300), args = '{}', settled_by = auth.uid(), settled_at = now() where id = p_id;
  perform app.log_activity(case when p_ok then 'approved' else 'declined' end, 'approvals', p_id, a.title || ', asked by ' || a.asker);
end $$;
create function app.withdraw_approval(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.approvals set status = 'withdrawn', args = '{}', settled_at = now() where id = p_id and asked_by = auth.uid() and status = 'waiting';
  if not found then raise exception 'This request is already settled. Reload the page.' using errcode = '22023'; end if;
end $$;
revoke execute on function app.ask_approval(text,jsonb,text,text,jsonb), app.settle_approval(uuid,boolean,text), app.withdraw_approval(uuid) from public;
grant execute on function app.ask_approval(text,jsonb,text,text,jsonb), app.settle_approval(uuid,boolean,text), app.withdraw_approval(uuid) to authenticated;

-- ---------- the lock ----------
-- Checked when a transaction is about to be kept. The server tries a change as the person who asks for it, so every rule about what
-- they may ask for still applies, and then undoes it. Whatever way in someone finds, keeping the change takes a Super Admin.
-- People without a role (players in the sports portal) are not staff, and other rules cover them.
create function app.needs_super() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(app.current_role_slug(), 'super_admin') = 'super_admin' then return null; end if;
  if tg_table_name = 'campuses' and tg_op = 'INSERT' then
    if not new.listed and new.added_by = auth.uid() then return null; end if; -- typed in by a player who also has a role
  elsif tg_table_name = 'sport_members' then
    if new.id_checked_by is distinct from auth.uid() or new.id_checked_at is not distinct from old.id_checked_at then return null; end if; -- their own details
  elsif tg_table_name = 'sport_entries' then
    if new.decided_at is not distinct from old.decided_at then return null; end if;
  elsif tg_table_name = 'sport_tickets' and tg_op = 'UPDATE' then
    if not (old.status = 'used' and new.status = 'valid') then return null; end if; -- scanning at the gate works at once, undoing a scan waits
  end if;
  raise exception 'A Super Admin has to approve this' using errcode = '42501';
end $$;
revoke execute on function app.needs_super() from public;
do $$ declare t text; begin
  foreach t in array array['festival_editions','site_settings','event_categories','events','artists','schedules','registration_settings','sponsors','gallery','teams','contacts',
    'announcements','faqs','accommodation','transportation','merchandise','radio_updates','shirt_designs','campuses','portal_emails','sport_settings','sports_registration'] loop
    execute format('create constraint trigger needs_super after insert or update or delete on public.%I deferrable initially deferred for each row execute function app.needs_super()', t);
  end loop;
end $$;
create constraint trigger needs_super after update or delete on public.media deferrable initially deferred for each row execute function app.needs_super(); -- adding a picture shows it nowhere
create constraint trigger needs_super after update on public.site_state deferrable initially deferred for each row when (old.current_edition_id is distinct from new.current_edition_id) execute function app.needs_super();
create constraint trigger needs_super after update on public.sport_members deferrable initially deferred for each row execute function app.needs_super();
create constraint trigger needs_super after update on public.sport_entries deferrable initially deferred for each row execute function app.needs_super();
create constraint trigger needs_super after insert or update on public.sport_tickets deferrable initially deferred for each row execute function app.needs_super();

-- The picture files themselves: only a Super Admin deletes one.
do $$ begin
  if exists (select from information_schema.tables where table_schema = 'storage' and table_name = 'objects') then
    execute 'drop policy if exists "media admin delete objects" on storage.objects';
    execute $s$create policy "super deletes media objects" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select app.is_super()))$s$;
  end if;
end $$;
-- Requests can name players, so a Viewer does not read about them in the log either.
drop policy "super and viewer read activity" on public.activity_logs;
create policy "super and viewer read activity" on public.activity_logs for select to authenticated
  using ((select app.is_super()) or ((select app.has_role('viewer')) and entity not in ('shirt_votes','sport_members','sport_entries','sport_tickets','portal_emails','approvals')));
