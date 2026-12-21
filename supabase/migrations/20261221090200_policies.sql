-- Grants are the outer gate, RLS the inner one. Nothing here lets anon write to a table.
revoke all on all tables in schema public from anon, authenticated;
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Content tables: (table, roles that may write, whether anon reads the table directly)
do $$
declare r record;
begin
  for r in select * from (values
    ('event_categories', array['event_admin'], true),
    ('events', array['event_admin'], true),
    ('artists', array['event_admin'], false),
    ('schedules', array['event_admin'], false),
    ('festival_editions', array['content_admin'], true),
    ('announcements', array['content_admin'], true),
    ('faqs', array['content_admin'], true),
    ('accommodation', array['content_admin'], true),
    ('transportation', array['content_admin'], true),
    ('contacts', array['content_admin'], true),
    ('teams', array['content_admin'], true),
    ('sponsors', array['content_admin','media_admin'], true),
    ('gallery', array['media_admin'], true)
  ) as v(tbl, roles, public_read) loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', r.tbl);
    if r.public_read then
      execute format('grant select on public.%I to anon', r.tbl);
      execute format('create policy "published rows are public" on public.%I for select to anon, authenticated using (status = ''published'')', r.tbl);
    end if;
    execute format('create policy "staff read all" on public.%I for select to authenticated using ((select app.is_staff()))', r.tbl);
    execute format('create policy "role insert" on public.%I for insert to authenticated with check ((select app.has_role(variadic %L::text[])))', r.tbl, r.roles);
    execute format('create policy "role update" on public.%I for update to authenticated using ((select app.has_role(variadic %L::text[]))) with check ((select app.has_role(variadic %L::text[])))', r.tbl, r.roles, r.roles);
    execute format('create policy "role delete" on public.%I for delete to authenticated using ((select app.has_role(variadic %L::text[])))', r.tbl, r.roles);
  end loop;
end $$;
grant select on public.public_artists, public.public_schedules to anon, authenticated;

-- Media: any staff member can add a file, only media admins can change or remove one.
grant select on public.media to anon;
grant select, insert, update, delete on public.media to authenticated;
create policy "media is public" on public.media for select to anon, authenticated using (true);
create policy "staff insert media" on public.media for insert to authenticated with check ((select app.is_staff()) and uploaded_by = (select auth.uid()));
create policy "media admin update" on public.media for update to authenticated using ((select app.has_role('media_admin'))) with check ((select app.has_role('media_admin')));
create policy "media admin delete" on public.media for delete to authenticated using ((select app.has_role('media_admin')));

-- Registration
grant select on public.registration_settings to anon;
grant select, insert, update, delete on public.registration_settings to authenticated;
create policy "registration is public" on public.registration_settings for select to anon, authenticated using (true);
create policy "event admin insert" on public.registration_settings for insert to authenticated with check ((select app.has_role('event_admin')));
create policy "event admin update" on public.registration_settings for update to authenticated using ((select app.has_role('event_admin'))) with check ((select app.has_role('event_admin')));
create policy "event admin delete" on public.registration_settings for delete to authenticated using ((select app.has_role('event_admin')) and event_id is not null);
grant select on public.registration_clicks, public.page_views to authenticated;
create policy "staff read clicks" on public.registration_clicks for select to authenticated using ((select app.is_staff()));
create policy "staff read views" on public.page_views for select to authenticated using ((select app.is_staff()));

-- Themes and state: readable by everyone, writable only through the app.* functions.
grant select on public.themes, public.site_state to anon, authenticated;
grant select (id, theme_id, config, updated_at) on public.theme_settings to anon;
grant select on public.theme_settings, public.theme_history to authenticated;
create policy "themes are public" on public.themes for select to anon, authenticated using (true);
create policy "state is public" on public.site_state for select to anon, authenticated using (true);
create policy "live theme settings are public" on public.theme_settings for select to anon using (true);
create policy "staff read theme settings" on public.theme_settings for select to authenticated using ((select app.is_staff()));
create policy "staff read theme history" on public.theme_history for select to authenticated using ((select app.is_staff()));

-- Settings: content admins own the homepage, everything else is Super Admin only.
grant select on public.site_settings to anon;
grant select, insert, update on public.site_settings to authenticated;
create policy "settings are public" on public.site_settings for select to anon, authenticated using (true);
create policy "settings insert" on public.site_settings for insert to authenticated
  with check ((select app.is_super()) or (key = 'homepage' and (select app.has_role('content_admin'))));
create policy "settings update" on public.site_settings for update to authenticated
  using ((select app.is_super()) or (key = 'homepage' and (select app.has_role('content_admin'))))
  with check ((select app.is_super()) or (key = 'homepage' and (select app.has_role('content_admin'))));

-- Identity: people may rename themselves; role_id and is_active have no column grant at all.
grant select on public.roles, public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
create policy "read roles" on public.roles for select to authenticated using (true);
create policy "read own profile or staff" on public.profiles for select to authenticated using (id = (select auth.uid()) or (select app.is_staff()));
create policy "rename self" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Audit: append-only through definer functions; no write grants exist.
grant select on public.activity_logs, public.content_revisions to authenticated;
create policy "super reads activity" on public.activity_logs for select to authenticated using ((select app.is_super()));
create policy "staff read revisions" on public.content_revisions for select to authenticated using ((select app.is_staff()));

-- Supabase-only pieces; skipped when the schema runs locally.
do $$ begin
  if exists (select from pg_publication where pubname = 'supabase_realtime') then
    execute 'alter publication supabase_realtime add table public.site_state';
  end if;
  if exists (select from information_schema.tables where table_schema = 'storage' and table_name = 'buckets') then
    execute $s$insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
      values ('media','media',true,8388608,array['image/webp']) on conflict (id) do nothing$s$;
    execute $s$create policy "staff upload media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select app.is_staff()))$s$;
    execute $s$create policy "staff read media objects" on storage.objects for select to authenticated using (bucket_id = 'media' and (select app.is_staff()))$s$;
    execute $s$create policy "media admin delete objects" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select app.has_role('media_admin')))$s$;
  end if;
end $$;
