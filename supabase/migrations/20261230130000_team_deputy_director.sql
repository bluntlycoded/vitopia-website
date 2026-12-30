-- The organisers asked for the Deputy Director, Student Welfare to be taken off the team page. Kept as a draft in the dashboard, so it can be published again.
update public.teams t set status = 'draft' from public.festival_editions e
  where e.id = t.edition_id and e.year = 2027 and t.name = 'Dr. SK Khadheer Pasha' and t.role = 'Deputy Director, Student Welfare';
