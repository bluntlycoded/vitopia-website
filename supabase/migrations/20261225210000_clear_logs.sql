-- Empties the activity log ('changes') or the sign-in log ('sign-ins'). Super Admins only. That it was cleared, by whom and how many entries went, stays in the activity log and is never cleared.
create function app.clear_log(p_which text) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform app.require_super();
  if p_which = 'changes' then delete from public.activity_logs where action <> 'clear';
  elsif p_which = 'sign-ins' then delete from public.sign_ins where true;
  else raise exception 'Choose which log to clear.' using errcode = '22023'; end if;
  get diagnostics n = row_count;
  if n > 0 then perform app.log_activity('clear', case p_which when 'changes' then 'activity_logs' else 'sign_ins' end, null, case p_which when 'changes' then 'the list of changes' else 'the list of sign-ins' end || ' (' || n || case n when 1 then ' entry)' else ' entries)' end); end if;
  return n;
end $$;
revoke execute on function app.clear_log(text) from public, anon;
grant execute on function app.clear_log(text) to authenticated;
