-- Planned dates can be shown before they are confirmed. Confirmed dates always win.
alter table public.festival_editions add column dates_tentative boolean not null default false;
alter table public.festival_editions add constraint tentative_needs_a_date check (not dates_tentative or starts_at is not null);
