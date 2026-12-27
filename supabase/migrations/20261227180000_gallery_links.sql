-- A gallery photograph can belong to an event or to a pro show, so it also stands on that event's own page.
-- Only adds two empty columns. Undo: alter table public.gallery drop column event_id, drop column artist_id;
alter table public.gallery add column if not exists event_id uuid references public.events(id) on delete set null;
alter table public.gallery add column if not exists artist_id uuid references public.artists(id) on delete set null;
create index if not exists gallery_event_idx on public.gallery(event_id) where event_id is not null;
create index if not exists gallery_artist_idx on public.gallery(artist_id) where artist_id is not null;
