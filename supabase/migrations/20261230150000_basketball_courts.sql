-- "Basket Ball Court-1" and "Basket Ball Court-2" are written as the sport is: "Basketball Court". Nothing else about the events changes.
update public.events set venue = regexp_replace(venue, 'basket ball', 'Basketball', 'gi') where venue ~* 'basket ball';
update public.schedules set venue = regexp_replace(venue, 'basket ball', 'Basketball', 'gi') where venue ~* 'basket ball';
