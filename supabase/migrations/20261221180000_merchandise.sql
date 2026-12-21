-- Merchandise: a catalogue only. Orders and payment happen wherever buy_url points, never on this site.
create table public.merchandise (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.festival_editions(id) on delete restrict,
  name text not null,
  kind text not null default 'tshirt' check (kind in ('tshirt','hoodie','cap','bag','badge','poster','other')),
  description text not null default '',
  price_label text not null default '',
  sizes text not null default '',
  buy_url text not null default '',
  availability text not null default 'coming' check (availability in ('coming','available','sold_out')),
  image_id uuid references public.media(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index merchandise_edition on public.merchandise(edition_id);
create index merchandise_image on public.merchandise(image_id);
create trigger touch before update on public.merchandise for each row execute function app.touch();
create trigger audit after insert or update or delete on public.merchandise for each row execute function app.audit();

alter table public.merchandise enable row level security;
revoke all on public.merchandise from anon, authenticated;
grant select on public.merchandise to anon;
grant select, insert, update, delete on public.merchandise to authenticated;
create policy "published rows are public" on public.merchandise for select to anon, authenticated using (status = 'published');
create policy "staff read all" on public.merchandise for select to authenticated using ((select app.is_staff()));
create policy "role insert" on public.merchandise for insert to authenticated with check ((select app.has_role('content_admin','media_admin')));
create policy "role update" on public.merchandise for update to authenticated using ((select app.has_role('content_admin','media_admin'))) with check ((select app.has_role('content_admin','media_admin')));
create policy "role delete" on public.merchandise for delete to authenticated using ((select app.has_role('content_admin','media_admin')));
