-- Which day each artist of VITopia 2024 (24 and 25 February) played, so that year is split by day like the others. Student videos of day 1 name Jammers, Thaikkudam Bridge and Nucleya;
-- the other three are put on day 2. A day already set in the dashboard is kept.
update public.artists a set day_number = d.day
  from public.festival_editions e, (values ('jammers-2024', 1), ('thaikkudam-bridge-2024', 1), ('nucleya-2024', 1), ('jonita-gandhi-2024', 2), ('salim-sulaiman-2024', 2), ('progressive-brothers-2024', 2)) d(slug, day)
  where e.id = a.edition_id and e.year = 2024 and a.slug = d.slug and a.day_number is null;
