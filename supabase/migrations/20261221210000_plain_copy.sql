-- Plainer wording. Each line changes only if it still holds the original text, so nothing an admin has rewritten is touched.
update public.site_settings set value = jsonb_set(value, '{heroLead}', '"The international sports and cultural festival of VIT-AP University, Amaravati."')
  where key = 'homepage' and value->>'heroLead' = 'The international sports and cultural festival of VIT-AP University, Amaravati. One campus that forgets to sleep.';
update public.site_settings set value = jsonb_set(value, '{aboutTitle}', '"What is VITopia?"')
  where key = 'homepage' and value->>'aboutTitle' = 'One campus, every kind of noise';
update public.site_settings set value = jsonb_set(value, '{aboutBody}', '"The annual festival of VIT-AP University, with sports, cultural battles and pro shows on one campus."')
  where key = 'homepage' and value->>'aboutBody' = 'VITopia is the annual international sports and cultural festival of VIT-AP University, Amaravati. Teams come for the trophies. Everyone stays for the nights.';
update public.faqs set answer = 'VITopia 2027 runs from 19 to 21 February 2027 and opens at 9:00 am on 19 February.'
  where question = 'When is the next edition?' and answer = 'The dates have not been announced. The countdown on the homepage starts as soon as they are confirmed.'
  and exists (select 1 from public.festival_editions where year = 2027 and dates_confirmed);
