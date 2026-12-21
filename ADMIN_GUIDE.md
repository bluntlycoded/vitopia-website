# Admin guide

Sign in at `/admin`. What you see depends on your role.

| Role | Can change |
|---|---|
| Super Admin | Everything, including themes, users, website settings and the activity log |
| Event Admin | Events, categories, artists, schedule, registration |
| Media Admin | Media library, gallery, sponsors |
| Content Admin | Homepage, editions, announcements, FAQs, team, contacts, accommodation, transport |

## Adding VITopia 2027

Nothing about 2027 is filled in for you. The site says "to be announced" until you add it. The Overview page lists what is still missing.

1. **Dates.** Editions, VITopia 2027. Fill in the first and last day, then tick **The dates are confirmed**. Until that box is ticked, visitors do not see the dates. Once it is, the countdown starts.
2. **Artists.** Artists, Add artist. New records are drafts, which only staff can see.
   - To tease someone, set Visibility to published and leave **Show the name now** off. Visitors see "Artist to be revealed". The name is not in the page source either.
   - To reveal at a set time, fill in **Reveal automatically at**. Visitors get a countdown.
3. **Events.** All events, Add event. As soon as one 2027 event is published, the event pages stop showing the 2026 programme and show 2027.
4. **Schedule.** Tick **Only the day is confirmed** if you do not have a time yet.
5. **Registration.** Open the festival's master switch, then each event. Both must be open.

To check drafts before publishing, use **Preview and publishing**.

All times are entered and shown in Indian Standard Time.

## Themes

**Theme Manager** shows each theme as it really looks. **Preview** opens the whole site in that theme for you alone.
**Activate** switches it for every visitor, including people with the site already open. **Go back to…** undoes the last switch.

**Customise** changes colours, fonts, animation, particles, background and hero pictures. Save a draft to try it in Preview; publish to make it live. You cannot publish colours that make text unreadable. Every change is in the history and can be undone.

## Registration

Links must start with `https://events.vitap.ac.in/`. Anything else is refused.
"Outbound clicks" are people who left for the portal. They are not registrations; the portal has the real numbers.

## Undoing mistakes

Deleting asks first. **Preview and publishing** keeps earlier versions of every record, and can bring back deleted ones. Deleted pictures cannot be brought back.

## People

To add someone without email:

1. In the Supabase dashboard open Authentication, Users, Add user, Create new user. Enter their email and a starting password of at least 12 characters, and keep "Auto confirm user" ticked.
2. In the site's dashboard open **Users**, find them, choose a role and save.
3. Give them the password privately. They sign in with their email, then change it under **Password**.

**Invite** on the Users page sends an email instead. It works only after the email setup in DEPLOYMENT.md. Turning off access takes effect on their next click. The last Super Admin cannot be removed.
