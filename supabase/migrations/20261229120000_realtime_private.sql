-- Live theme changes reach open pages through one Realtime channel, "site_state". Until now it was a public channel, and public channels let anybody
-- with the website's public key open channels of their own and send on them. From now on the page asks for it as a private channel, and this rule
-- says who may listen: everyone, on this one channel. There is no rule for sending, so nobody can, and none for any other name.
-- What travels on it is only what visitors may read anyway (row security on public.site_state still decides).
-- It takes full effect once "Allow public access" is switched off under Realtime, Settings (PRODUCTION_DEPLOYMENT_CHECKLIST.md). Before, between and
-- after the two steps the website works: a page that cannot listen asks every 15 seconds instead.
-- To undo: drop policy "visitors listen for theme changes" on realtime.messages;
do $$ begin
  if to_regclass('realtime.messages') is not null and to_regprocedure('realtime.topic()') is not null then
    drop policy if exists "visitors listen for theme changes" on realtime.messages;
    create policy "visitors listen for theme changes" on realtime.messages for select to anon
      using ((select realtime.topic()) = 'site_state' and extension = 'broadcast');
  end if;
end $$;
