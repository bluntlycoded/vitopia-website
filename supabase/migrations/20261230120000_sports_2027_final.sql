-- The organisers' final list, "VITOPIA SPORTS & GAMES- 2027" (91 entries), where it differs from 20261229210000_sports_2027.sql:
-- the size of the kho-kho squads, some fees and prizes, and the venue and weight classes of boxing. Dates and all other events are the same in both.
-- Does nothing on a database without VITopia 2027.
create temp table final_2027 (slug text, team_size text, venue text, fee text, prize text, summary text, description text) on commit drop;
insert into final_2027 values
  ('kho-kho-men-2027', '15 players', null, null, '₹20,000 first, ₹15,000 second', 'A squad of 15 players per entry.', null),
  ('kho-kho-women-2027', '15 players', null, null, '₹20,000 first, ₹15,000 second', 'A squad of 15 players per entry.', null),
  ('kabaddi-men-2027', null, null, null, '₹30,000 first, ₹20,000 second', null, null),
  ('kabaddi-women-2027', null, null, null, '₹30,000 first, ₹20,000 second', null, null),
  ('badminton-singles-men-2027', null, null, null, '₹5,000 first, ₹3,000 second', null, null),
  ('badminton-singles-women-2027', null, null, null, '₹5,000 first, ₹3,000 second', null, null),
  ('table-tennis-singles-men-2027', null, null, '₹500, tax included', '₹5,000 first, ₹3,000 second', null, null),
  ('table-tennis-singles-women-2027', null, null, '₹500, tax included', '₹5,000 first, ₹3,000 second', null, null),
  ('table-tennis-doubles-men-2027', null, null, '₹1,000 a pair, tax included', '₹10,000 first, ₹6,000 second', null, null),
  ('table-tennis-doubles-women-2027', null, null, '₹1,000 a pair, tax included', '₹10,000 first, ₹6,000 second', null, null),
  ('4-x-100-m-relay-men-2027', null, null, '₹800 a team, tax included', '₹8,000 first, ₹6,000 second', null, null),
  ('4-x-100-m-relay-women-2027', null, null, '₹800 a team, tax included', '₹8,000 first, ₹6,000 second', null, null),
  ('4-x-400-m-relay-men-2027', null, null, '₹800 a team, tax included', '₹8,000 first, ₹6,000 second', null, null),
  ('4-x-400-m-relay-women-2027', null, null, '₹800 a team, tax included', '₹8,000 first, ₹6,000 second', null, null),
  ('power-lifting-59-64-kg-men-2027', null, null, null, '₹5,000 first, ₹3,000 second', null, null),
  ('power-lifting-65-74-kg-men-2027', null, null, null, '₹5,000 first, ₹3,000 second', null, null),
  ('power-lifting-75-84-kg-men-2027', null, null, null, '₹5,000 first, ₹3,000 second', null, null),
  ('power-lifting-over-85-kg-men-2027', null, null, null, '₹5,000 first, ₹3,000 second', null, null),
  ('boxing-men-2027', null, 'Sports Triangle-2', '₹500 a weight class, tax included', '₹3,000 first, ₹2,000 second in each class', 'Individual entry by weight class.', E'Weight classes: 47 to 50 kg, 55 kg, 60 kg, 65 kg, 70 kg, 75 kg, 80 kg and 85 kg.\nThe fee and prizes are for each weight class.\n\nMedals: 1 gold, 1 silver and 1 bronze\nTrophies: 3');
update public.events e set team_size = coalesce(n.team_size, e.team_size), venue = coalesce(n.venue, e.venue), fee_label = coalesce(n.fee, e.fee_label), prize_label = coalesce(n.prize, e.prize_label),
  summary = coalesce(n.summary, e.summary), description = coalesce(n.description, e.description) from final_2027 n where e.slug = n.slug;
update public.schedules s set venue = n.venue from final_2027 n join public.events e on e.slug = n.slug where s.event_id = e.id and n.venue is not null;
