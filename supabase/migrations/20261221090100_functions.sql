-- Helpers live in the unexposed "app" schema. Every SECURITY DEFINER function that changes
-- something privileged checks the caller itself, and all have a pinned search_path.
create or replace function app.current_role_slug() returns text
language sql stable security definer set search_path = '' as $$
  select r.slug from public.profiles p join public.roles r on r.id = p.role_id
  where p.id = (select auth.uid()) and p.is_active
$$;
create or replace function app.is_staff() returns boolean
language sql stable security definer set search_path = '' as $$ select app.current_role_slug() is not null $$;
create or replace function app.is_super() returns boolean
language sql stable security definer set search_path = '' as $$ select coalesce(app.current_role_slug() = 'super_admin', false) $$;
-- Super admins pass every check; others must hold one of the listed roles.
create or replace function app.has_role(variadic allowed text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(app.current_role_slug() = 'super_admin' or app.current_role_slug() = any(allowed), false)
$$;

create or replace function app.log_activity(p_action text, p_entity text, p_entity_id uuid, p_summary text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.activity_logs(actor_id, actor_email, action, entity, entity_id, summary)
  select p.id, p.email, p_action, p_entity, p_entity_id, left(coalesce(p_summary, ''), 300) from public.profiles p where p.id = auth.uid();
end $$;

create or replace function app.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

-- Generic audit trigger: activity log + revision snapshot + cache version bump.
create or replace function app.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare j jsonb; act text := lower(tg_op); rid uuid; label text;
begin
  j := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  if tg_op = 'UPDATE' and (to_jsonb(old) - 'updated_at') = (to_jsonb(new) - 'updated_at') then return null; end if;
  rid := (j->>'id')::uuid;
  label := coalesce(j->>'title', j->>'name', j->>'question', j->>'key', j->>'caption', j->>'path', j->>'status', '');
  if auth.uid() is not null then
    perform app.log_activity(act, tg_table_name::text, rid, label);
    insert into public.content_revisions(entity, entity_id, action, snapshot, actor_id)
    select tg_table_name, rid, act, j, p.id from public.profiles p where p.id = auth.uid();
  end if;
  update public.site_state set content_version = content_version + 1, updated_at = now();
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['media','festival_editions','site_settings','event_categories','events','artists','schedules',
    'registration_settings','sponsors','gallery','teams','contacts','announcements','faqs','accommodation','transportation'] loop
    execute format('create trigger touch before update on public.%I for each row execute function app.touch()', t);
    execute format('create trigger audit after insert or update or delete on public.%I for each row execute function app.audit()', t);
  end loop;
  foreach t in array array['profiles','themes','theme_settings'] loop
    execute format('create trigger touch before update on public.%I for each row execute function app.touch()', t);
  end loop;
end $$;

-- New auth users get a profile with NO role. Role metadata supplied at sign-up is ignored on purpose.
create or replace function app.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, email, display_name)
  values (new.id, new.email, left(coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)), 80))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function app.handle_new_user();

create or replace function app.require_super() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_super() then raise exception 'Only a Super Admin can do this' using errcode = '42501'; end if;
end $$;

-- Activation is one transaction holding a lock on the single state row, so it is atomic
-- and two admins clicking at once serialise instead of interleaving.
create or replace function app.activate_theme(p_slug text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare s public.site_state; t public.themes; v bigint;
begin
  perform app.require_super();
  select * into s from public.site_state for update;
  select * into t from public.themes where slug = p_slug and is_enabled;
  if t.id is null then raise exception 'Unknown or disabled theme: %', p_slug using errcode = '22023'; end if;
  if t.id = s.active_theme_id then return s.theme_version; end if;
  insert into public.theme_history(theme_id, previous_theme_id, action, actor_id) values (t.id, s.active_theme_id, 'activate', auth.uid());
  update public.site_state set active_theme_id = t.id, previous_theme_id = s.active_theme_id,
    theme_version = theme_version + 1, updated_at = now() returning theme_version into v;
  perform app.log_activity('activate', 'themes', t.id, t.name);
  return v;
end $$;

create or replace function app.restore_previous_theme() returns bigint
language plpgsql security definer set search_path = '' as $$
declare s public.site_state; v bigint;
begin
  perform app.require_super();
  select * into s from public.site_state for update;
  if s.previous_theme_id is null then raise exception 'There is no previous theme to restore' using errcode = '22023'; end if;
  insert into public.theme_history(theme_id, previous_theme_id, action, actor_id)
  values (s.previous_theme_id, s.active_theme_id, 'restore', auth.uid());
  update public.site_state set active_theme_id = s.previous_theme_id, previous_theme_id = s.active_theme_id,
    theme_version = theme_version + 1, updated_at = now() returning theme_version into v;
  perform app.log_activity('restore', 'themes', s.previous_theme_id, (select name from public.themes where id = s.previous_theme_id));
  return v;
end $$;

create or replace function app.save_theme_draft(p_slug text, p_config jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.require_super();
  if jsonb_typeof(p_config) is distinct from 'object' then raise exception 'Theme settings must be an object' using errcode = '22023'; end if;
  update public.theme_settings set draft_config = p_config, updated_by = auth.uid()
  where theme_id = (select id from public.themes where slug = p_slug);
  if not found then raise exception 'Unknown theme: %', p_slug using errcode = '22023'; end if;
end $$;

create or replace function app.write_theme_config(p_theme uuid, p_config jsonb, p_action text) returns void
language plpgsql security definer set search_path = '' as $$
declare before jsonb;
begin
  perform app.require_super();
  perform 1 from public.site_state for update;
  select config into before from public.theme_settings where theme_id = p_theme for update;
  if before is null then raise exception 'Unknown theme' using errcode = '22023'; end if;
  update public.theme_settings set config = p_config, draft_config = null, updated_by = auth.uid() where theme_id = p_theme;
  insert into public.theme_history(theme_id, action, config_before, config_after, actor_id)
  values (p_theme, p_action, before, p_config, auth.uid());
  update public.site_state set theme_version = theme_version + 1, updated_at = now() where active_theme_id = p_theme;
  perform app.log_activity(p_action, 'theme_settings', p_theme, (select name from public.themes where id = p_theme));
end $$;
create or replace function app.publish_theme_draft(p_slug text) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.theme_settings;
begin
  perform app.require_super();
  select ts.* into s from public.theme_settings ts join public.themes t on t.id = ts.theme_id where t.slug = p_slug;
  if s.draft_config is null then raise exception 'There is no draft to publish' using errcode = '22023'; end if;
  perform app.write_theme_config(s.theme_id, s.draft_config, 'customise');
end $$;
create or replace function app.reset_theme_config(p_slug text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.write_theme_config((select id from public.themes where slug = p_slug), '{}'::jsonb, 'reset');
end $$;
create or replace function app.restore_theme_config(p_history uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare h public.theme_history;
begin
  perform app.require_super();
  select * into h from public.theme_history where id = p_history;
  if h.config_before is null then raise exception 'That entry has no settings to restore' using errcode = '22023'; end if;
  perform app.write_theme_config(h.theme_id, h.config_before, 'restore_config');
end $$;

create or replace function app.set_current_edition(p_edition uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not app.has_role('content_admin') then raise exception 'Not allowed' using errcode = '42501'; end if;
  if not exists (select 1 from public.festival_editions where id = p_edition and status = 'published') then
    raise exception 'Publish the edition before making it current' using errcode = '22023';
  end if;
  update public.site_state set current_edition_id = p_edition, content_version = content_version + 1, updated_at = now();
  perform app.log_activity('set_current', 'festival_editions', p_edition, (select name from public.festival_editions where id = p_edition));
end $$;

create or replace function app.set_user_access(p_user uuid, p_role text, p_active boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare rid uuid; super uuid;
begin
  perform app.require_super();
  perform 1 from public.site_state for update; -- serialises concurrent role edits
  select id into super from public.roles where slug = 'super_admin';
  if p_role is not null then
    select id into rid from public.roles where slug = p_role;
    if rid is null then raise exception 'Unknown role' using errcode = '22023'; end if;
  end if;
  update public.profiles set role_id = rid, is_active = p_active where id = p_user;
  if not found then raise exception 'Unknown user' using errcode = '22023'; end if;
  if not exists (select 1 from public.profiles where role_id = super and is_active) then
    raise exception 'The site must keep at least one active Super Admin' using errcode = '22023';
  end if;
  perform app.log_activity('set_access', 'profiles', p_user,
    (select email from public.profiles where id = p_user) || ' is now ' || coalesce(p_role, 'without a role') || case when p_active then '' else ' (disabled)' end);
end $$;

-- Anonymous write paths: each one inserts a single, bounded row and returns nothing.
create or replace function app.record_registration_click(p_event uuid, p_path text, p_theme text, p_device text) returns void
language sql security definer set search_path = '' as $$
  insert into public.registration_clicks(event_id, source_path, theme_slug, device)
  values (p_event, left(coalesce(p_path, ''), 200), left(coalesce(p_theme, ''), 40), case when p_device = 'mobile' then 'mobile' else 'desktop' end)
$$;
create or replace function app.record_page_view(p_path text, p_theme text) returns void
language sql security definer set search_path = '' as $$
  insert into public.page_views(day, path, theme_slug, views)
  values ((now() at time zone 'Asia/Kolkata')::date, left(p_path, 200), left(p_theme, 40), 1)
  on conflict (day, path, theme_slug) do update set views = public.page_views.views + 1
$$;

-- Unrevealed artists: the real row is never readable by the public. These owner-rights views
-- are the only public path, and they mask everything identifying until the reveal.
create view public.public_artists with (security_barrier = true) as
select a.id, a.edition_id, r.revealed as is_revealed, a.reveal_at, a.day_number, a.is_headliner, a.sort,
  case when r.revealed then a.slug else 'reveal-' || left(a.id::text, 8) end as slug,
  case when r.revealed then a.name else 'Artist to be revealed' end as name,
  case when r.revealed then a.role else '' end as role,
  case when r.revealed then a.bio else '' end as bio,
  case when r.revealed then a.link_url else '' end as link_url,
  case when r.revealed then a.image_id end as image_id
from public.artists a
cross join lateral (select a.is_revealed or (a.reveal_at is not null and a.reveal_at <= now()) as revealed) r
where a.status = 'published';

create view public.public_schedules with (security_barrier = true) as
select s.id, s.edition_id, s.kind, s.venue, s.starts_at, s.ends_at, s.time_tba, s.event_id, s.artist_id, s.sort,
  case when s.artist_id is null or r.revealed then s.title else 'Artist to be revealed' end as title,
  case when s.artist_id is null or r.revealed then s.description else '' end as description
from public.schedules s
left join lateral (
  select a.status = 'published' and (a.is_revealed or (a.reveal_at is not null and a.reveal_at <= now())) as revealed
  from public.artists a where a.id = s.artist_id
) r on true
where s.status = 'published';

revoke execute on all functions in schema app from public;
grant execute on function app.current_role_slug(), app.is_staff(), app.is_super(), app.has_role(text[]) to anon, authenticated;
grant execute on function app.record_registration_click(uuid,text,text,text), app.record_page_view(text,text) to anon, authenticated;
grant execute on function app.activate_theme(text), app.restore_previous_theme(), app.save_theme_draft(text,jsonb), app.publish_theme_draft(text),
  app.reset_theme_config(text), app.restore_theme_config(uuid), app.set_current_edition(uuid), app.set_user_access(uuid,text,boolean) to authenticated;
