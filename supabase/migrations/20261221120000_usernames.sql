-- Lets a person sign in with a username as well as an email address.
-- Only a direct database connection can set one: nobody can claim a username through the site.
alter table public.profiles add column username text unique
  check (username ~ '^[a-z0-9][a-z0-9_.-]{2,39}$');

-- Called by the website's server while signing someone in. The app schema is not part of Supabase's public API,
-- so the address behind a username is never sent to a browser.
create function app.sign_in_email(p_username text) returns text
language sql stable security definer set search_path = '' as $$
  select email from public.profiles where username = lower(p_username) and is_active
$$;
revoke execute on function app.sign_in_email(text) from public;
grant execute on function app.sign_in_email(text) to anon;
