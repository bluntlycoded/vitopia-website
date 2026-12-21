-- VITopia core schema. All timestamps are timestamptz (stored in UTC); the UI renders Asia/Kolkata.
create schema if not exists app;
grant usage on schema app to anon, authenticated;

-- ---------- identity ----------
create table public.roles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug in ('super_admin','event_admin','media_admin','content_admin')),
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now()
);
insert into public.roles (slug, name, description) values
  ('super_admin','Super Admin','Full access, including themes, users and site settings'),
  ('event_admin','Event Admin','Events, categories, artists, schedule and registration'),
  ('media_admin','Media Admin','Media library, gallery and sponsor logos'),
  ('content_admin','Content Admin','Homepage, editions, announcements, FAQs, team, contacts and hospitality');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default '',
  role_id uuid references public.roles(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_role_idx on public.profiles(role_id);

-- ---------- media ----------
create table public.media (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  url text not null,
  alt text not null default '',
  credit text not null default '',
  mime text not null check (mime in ('image/webp','image/avif','image/png','image/jpeg')),
  width int check (width > 0),
  height int check (height > 0),
  bytes int check (bytes > 0),
  rights_confirmed boolean not null default false,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- themes ----------
create table public.themes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z][a-z0-9-]{1,40}$'),
  name text not null,
  description text not null default '',
  palette jsonb not null default '[]',
  is_enabled boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.theme_settings (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null unique references public.themes(id) on delete cascade,
  config jsonb not null default '{}' check (jsonb_typeof(config) = 'object'),
  draft_config jsonb check (draft_config is null or jsonb_typeof(draft_config) = 'object'),
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.theme_history (
  id uuid primary key default gen_random_uuid(),
  theme_id uuid not null references public.themes(id) on delete cascade,
  previous_theme_id uuid references public.themes(id) on delete set null,
  action text not null check (action in ('activate','restore','customise','reset','restore_config')),
  config_before jsonb,
  config_after jsonb,
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index theme_history_created_idx on public.theme_history(created_at desc);

-- ---------- editions ----------
create table public.festival_editions (
  id uuid primary key default gen_random_uuid(),
  year int not null unique check (year between 2015 and 2100),
  slug text not null unique,
  name text not null,
  tagline text not null default '',
  summary text not null default '',
  highlights text not null default '',
  starts_at timestamptz,
  ends_at timestamptz,
  dates_confirmed boolean not null default false,
  source_url text not null default '',
  cover_id uuid references public.media(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at >= starts_at),
  check (not dates_confirmed or starts_at is not null)
);

-- One row holds everything that must be globally consistent and cheap to poll.
create table public.site_state (
  id boolean primary key default true check (id),
  active_theme_id uuid not null references public.themes(id),
  previous_theme_id uuid references public.themes(id) on delete set null,
  current_edition_id uuid references public.festival_editions(id) on delete set null,
  theme_version bigint not null default 1,
  content_version bigint not null default 1,
  updated_at timestamptz not null default now()
);
create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null default '{}',
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- programme ----------
create table public.event_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  grouping text not null check (grouping in ('sports','cultural_prime','cultural_non_prime','pro_show')),
  rasa text check (rasa in ('shringara','hasya','karuna','raudra','veera','bhayanaka','bibhatsa','adbhuta','shanta')),
  description text not null default '',
  status text not null default 'published' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.events (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.festival_editions(id) on delete restrict,
  category_id uuid not null references public.event_categories(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(title) between 2 and 160),
  summary text not null default '',
  description text not null default '',
  rules text not null default '',
  participation text not null default 'solo' check (participation in ('solo','team','both')),
  division text not null default 'open' check (division in ('open','men','women','mixed')),
  team_size text not null default '',
  venue text not null default '',
  date_label text not null default '',
  starts_at timestamptz,
  ends_at timestamptz,
  fee_label text not null default '',
  prize_label text not null default '',
  image_id uuid references public.media(id) on delete set null,
  is_featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);
create index events_edition_idx on public.events(edition_id, status, sort);
create index events_category_idx on public.events(category_id);
create table public.artists (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.festival_editions(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  role text not null default '',
  bio text not null default '',
  day_number int check (day_number between 1 and 14),
  image_id uuid references public.media(id) on delete set null,
  link_url text not null default '',
  is_headliner boolean not null default false,
  is_revealed boolean not null default false,
  reveal_at timestamptz,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index artists_edition_idx on public.artists(edition_id, status, sort);
create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.festival_editions(id) on delete restrict,
  title text not null,
  description text not null default '',
  kind text not null default 'cultural' check (kind in ('sports','cultural','pro_show','ceremony','other')),
  venue text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz,
  time_tba boolean not null default false,
  event_id uuid references public.events(id) on delete set null,
  artist_id uuid references public.artists(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);
create index schedules_time_idx on public.schedules(edition_id, starts_at);
create index schedules_event_idx on public.schedules(event_id);
create index schedules_artist_idx on public.schedules(artist_id);

-- ---------- registration ----------
create table public.registration_settings (
  id uuid primary key default gen_random_uuid(),
  event_id uuid unique references public.events(id) on delete cascade, -- null = the global row
  status text not null default 'coming_soon' check (status in ('scheduled','open','coming_soon','closed','sold_out')),
  opens_at timestamptz,
  closes_at timestamptz,
  url text not null default '' check (url = '' or url ~ '^https://events\.vitap\.ac\.in(/[^\s]*)?$'),
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (closes_at is null or opens_at is null or closes_at > opens_at)
);
create unique index registration_settings_global_idx on public.registration_settings((event_id is null)) where event_id is null;
create table public.registration_clicks (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete set null,
  source_path text not null default '' check (length(source_path) <= 200),
  theme_slug text not null default '',
  device text not null default 'desktop' check (device in ('desktop','mobile')),
  created_at timestamptz not null default now()
);
create index registration_clicks_time_idx on public.registration_clicks(created_at desc);
create index registration_clicks_event_idx on public.registration_clicks(event_id);
create table public.page_views (
  day date not null,
  path text not null check (length(path) <= 200),
  theme_slug text not null default '',
  views int not null default 0,
  primary key (day, path, theme_slug)
);

-- ---------- supporting content ----------
create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.festival_editions(id) on delete restrict,
  name text not null,
  tier text not null default 'partner' check (tier in ('title','platinum','gold','silver','partner','media')),
  url text not null default '',
  logo_id uuid references public.media(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.gallery (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.festival_editions(id) on delete restrict,
  media_id uuid not null references public.media(id) on delete cascade,
  caption text not null default '',
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index gallery_media_idx on public.gallery(media_id);
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.festival_editions(id) on delete restrict,
  name text not null,
  role text not null default '',
  group_name text not null default '',
  bio text not null default '',
  image_id uuid references public.media(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.festival_editions(id) on delete restrict,
  name text not null,
  role text not null default '',
  group_name text not null default '',
  email text not null default '',
  phone text not null default '',
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null default '',
  link_url text not null default '',
  link_label text not null default '',
  tone text not null default 'info' check (tone in ('info','highlight','urgent')),
  starts_at timestamptz,
  ends_at timestamptz,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create table public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  topic text not null default 'General',
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.accommodation (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  audience text not null default '',
  price_label text not null default '',
  contact_id uuid references public.contacts(id) on delete set null,
  image_id uuid references public.media(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.transportation (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  mode text not null default 'road' check (mode in ('air','rail','road','shuttle','local')),
  description text not null default '',
  distance_label text not null default '',
  duration_label text not null default '',
  map_url text not null default '',
  contact_id uuid references public.contacts(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- audit ----------
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_email text not null default '',
  action text not null,
  entity text not null,
  entity_id uuid,
  summary text not null default '',
  created_at timestamptz not null default now()
);
create index activity_logs_time_idx on public.activity_logs(created_at desc);
create table public.content_revisions (
  id uuid primary key default gen_random_uuid(),
  entity text not null,
  entity_id uuid not null,
  action text not null,
  snapshot jsonb not null,
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index content_revisions_entity_idx on public.content_revisions(entity, entity_id, created_at desc);
