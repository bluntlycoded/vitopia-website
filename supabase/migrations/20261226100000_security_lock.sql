-- Security hardening, part 2 of 2. Run it only once the website that goes with it is live: the version before it would lose its dashboard.

-- A role now counts only when the website's own server is asking, and, for administrators, only in a browser that has passed the second step.
-- The server marks its requests ("via"); a token from Supabase cannot carry that mark. So a staff password used straight against Supabase's
-- public API opens nothing, and the rules on sign-in, approvals and logging cannot be walked around.
create or replace function app.current_role_slug() returns text
language sql stable security definer set search_path = '' as $$
  select w.role from (select app.written_role(auth.uid()) as role) w
  where app.claim('via') = 'vitopia' and (not app.needs_second_step(w.role) or app.second_step_done(auth.uid()))
$$;
-- "No role" let a change through here, for players. It must mean a person without a role, not a role that is locked.
do $$ declare s text := pg_get_functiondef('app.needs_super()'::regprocedure); begin
  if position('app.current_role_slug()' in s) = 0 then raise exception 'app.needs_super is not as expected'; end if;
  execute replace(s, 'app.current_role_slug()', 'app.written_role(auth.uid())');
end $$;
-- The functions whose effect cannot be undone, or that hand out power, also want a code from the last 15 minutes.
do $$ declare f regprocedure; s text; begin
  foreach f in array array['app.set_user_access(uuid,text,boolean)','app.delete_shirt_vote(uuid,text)','app.clear_log(text)','app.show_shirt_results(boolean,text)','app.new_shirt_round(text,text)']::regprocedure[] loop
    s := pg_get_functiondef(f);
    if position('perform app.require_super();' in s) = 0 then raise exception '% is not as expected', f; end if;
    execute replace(s, 'perform app.require_super();', 'perform app.require_super(); perform app.require_fresh();');
  end loop;
end $$;
-- Taking someone's access away, or changing it, also ends every session they have.
create function app.end_sessions() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.id is distinct from auth.uid() then delete from public.google_sessions where user_id = new.id; delete from app.mfa_passes where user_id = new.id; end if;
  return null;
end $$;
revoke execute on function app.end_sessions() from public;
create trigger end_sessions after update of role_id, is_active on public.profiles for each row when (old.role_id is distinct from new.role_id or old.is_active and not new.is_active) execute function app.end_sessions();

-- The list of pictures showed everything but the vote's designs, artists that are still secret and drafts included.
drop policy "media is public" on public.media;
create policy "pictures on show are public" on public.media for select to anon, authenticated using ((select app.is_staff()) or id in (select app.shown_media()));
drop function app.only_on_a_shirt(uuid);
-- Which roles see the live counts is not for visitors.
revoke select on public.shirt_polls from anon;
grant select (id, kind, title, is_current, is_open, opens_at, closes_at, ranked, show_results) on public.shirt_polls to anon;

-- These answered to any role the website uses. Only the sign-in role needs them.
revoke execute on function app.sign_in_email(text) from anon, authenticated;
revoke execute on function app.record_digilocker(text,text,date,text) from authenticated; -- otherwise a player could vouch for themselves

-- Picture files: the server stores and deletes them, after its own checks. Nobody does it straight from a browser.
do $$ begin
  if exists (select from information_schema.tables where table_schema = 'storage' and table_name = 'objects') then
    execute 'drop policy if exists "staff upload media" on storage.objects';
    execute 'drop policy if exists "staff read media objects" on storage.objects';
    execute 'drop policy if exists "super deletes media objects" on storage.objects';
  end if;
end $$;
