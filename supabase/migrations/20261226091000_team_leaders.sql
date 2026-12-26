-- The seven people in the "Team" section of the university's own page https://vtapp.vitap.ac.in/team (read on 26 December 2026), with their photographs from there.
-- The pictures are part of the website (public/art/team). Everything here can be changed in the dashboard, under Organising team.
-- Adds nothing where there is no 2027 edition yet, and nobody twice.
create temporary table leader (sort int, file text, name text, role text, w int, h int, bytes int) on commit drop;
insert into leader values
  (1, 'g-viswanathan.webp', 'Dr. G. Viswanathan', 'Founder & Chancellor, VIT', 390, 298, 12954),
  (2, 'sankar-viswanathan.webp', 'Dr. Sankar Viswanathan', 'Vice President', 512, 512, 26256),
  (3, 'sekar-viswanathan.webp', 'Dr. Sekar Viswanathan', 'Vice President', 512, 512, 24522),
  (4, 'gv-selvam.webp', 'Dr. G.V. Selvam', 'Vice President', 512, 512, 15780),
  (5, 'p-arulmozhivarman.webp', 'Dr. P. Arulmozhivarman', 'Vice Chancellor', 512, 512, 29244),
  (6, 'jagadish.webp', 'Dr. Jagadish Chandra Mudiganti', 'Registrar', 599, 599, 22700),
  (7, 'sk-khadheer-pasha.webp', 'Dr. SK Khadheer Pasha', 'Deputy Director, Student Welfare', 512, 512, 32446);
insert into public.media (path, url, alt, credit, mime, width, height, bytes, rights_confirmed)
  select 'team-' || file, '/art/team/' || file, name, 'VIT-AP University', 'image/webp', w, h, bytes, true from leader
  where exists (select from public.festival_editions where year = 2027) on conflict (path) do nothing;
insert into public.teams (edition_id, name, role, group_name, image_id, sort, status)
  select e.id, l.name, l.role, 'Team', m.id, l.sort, 'published' from leader l join public.festival_editions e on e.year = 2027 join public.media m on m.path = 'team-' || l.file
  where not exists (select from public.teams t where t.edition_id = e.id and t.name = l.name);
