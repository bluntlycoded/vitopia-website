-- Ball badminton on 10 February 2027, added by the organisers after their final list. Venue, team size and division are not announced yet: "open" until they are.
-- Does nothing on a database without VITopia 2027.
insert into public.events (edition_id, category_id, slug, title, summary, description, participation, division, team_size, venue, date_label, fee_label, prize_label, sort, status)
select ed.id, c.id, 'ball-badminton-2027', 'Ball Badminton', 'Team entry.', '', 'team', 'open', '', '', '10 Feb 2027', '₹4,000 a team', '₹20,000 first, ₹15,000 second', 58, 'published'
from public.festival_editions ed join public.event_categories c on c.slug = 'team-sports' where ed.year = 2027 on conflict (slug) do nothing;
insert into public.schedules (edition_id, title, kind, venue, starts_at, ends_at, time_tba, event_id, sort, status)
select e.edition_id, e.title, 'sports', e.venue, timestamptz '2027-02-10 09:00+05:30', null, true, e.id, e.sort, 'published'
from public.events e where e.slug = 'ball-badminton-2027' and not exists (select 1 from public.schedules s where s.event_id = e.id);
