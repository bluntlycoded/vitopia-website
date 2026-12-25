-- A Viewer sees every page of the dashboard, as a Super Admin does, and can change nothing.
-- Students' personal details stay out: who voted, sports players, and the email addresses approved for the portal.
-- app.has_role('viewer') means "a Super Admin or a Viewer", and is only ever used for reading.
alter table public.roles drop constraint roles_slug_check;
alter table public.roles add constraint roles_slug_check check (slug in ('super_admin','event_admin','media_admin','content_admin','viewer','coordinator','radio_coordinator'));
insert into public.roles (slug, name, description) values
  ('viewer','Viewer','Sees every page of this dashboard and can change nothing. Does not see who voted or the details of sports players');

-- A Viewer counts as staff, which lets them read drafts, analytics and the team's accounts. Adding pictures was open to all staff, so name who may.
drop policy "staff insert media" on public.media;
create policy "staff insert media" on public.media for insert to authenticated
  with check ((select app.has_role('event_admin','media_admin','content_admin')) and uploaded_by = (select auth.uid()));
do $$ begin
  if exists (select from information_schema.tables where table_schema = 'storage' and table_name = 'objects') then
    execute 'drop policy if exists "staff upload media" on storage.objects';
    execute $s$create policy "staff upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select app.has_role('event_admin','media_admin','content_admin')))$s$;
  end if;
end $$;

-- The log names voters whose vote was deleted, players and approved email addresses. A Viewer reads the rest of it.
drop policy "super reads activity" on public.activity_logs;
create policy "super and viewer read activity" on public.activity_logs for select to authenticated
  using ((select app.is_super()) or ((select app.has_role('viewer')) and entity not in ('shirt_votes','sport_members','sport_entries','sport_tickets','portal_emails')));
drop policy "staff read revisions" on public.content_revisions;
create policy "staff read revisions" on public.content_revisions for select to authenticated
  using ((select app.is_staff()) and (entity <> 'portal_emails' or (select app.current_role_slug()) <> 'viewer'));
drop policy "own assignments or super" on public.coordinator_events;
create policy "own assignments, super and viewer" on public.coordinator_events for select to authenticated using (user_id = (select auth.uid()) or (select app.has_role('viewer')));

-- Entries of each sport and players of each campus, as numbers only: a Viewer may not read the rows, and would otherwise count none.
create function app.sports_numbers() returns table (id uuid, n int)
language sql stable security definer set search_path = '' as $$
  select e.event_id, count(*)::int from public.sport_entries e where e.status in ('submitted','confirmed') and (select app.has_role('event_admin','viewer')) group by 1
  union all
  select m.campus_id, count(*)::int from public.sport_members m where m.campus_id is not null and (select app.has_role('event_admin','viewer')) group by 1
$$;
revoke execute on function app.sports_numbers() from public;
grant execute on function app.sports_numbers() to authenticated;

-- The live counts, for both votes. The list of who voted stays with Super Admins: next to live counts, a name could show what that person picked.
create or replace function app.can_see_shirt_counts(p_poll uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.has_role('viewer') or exists (select from public.shirt_polls p where p.id = p_poll and cardinality(p.results_for) > 0 and app.has_role(variadic p.results_for))
$$;
