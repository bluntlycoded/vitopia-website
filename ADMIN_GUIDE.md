# Admin guide

Sign in at `/vitapadmins`. What you see depends on your role.

There are two ways to sign in: your email and password, or **Sign in with Google**. Google works only with an @vitap.ac.in or @vitapstudent.ac.in account that a Super Admin has already added in **Users**. Signing in with Google never gives anyone a role. It lasts up to 8 hours.

**Then a code from your phone.** Everyone who can change the website also needs an authenticator app, such as Google Authenticator or Microsoft Authenticator. The first time, the dashboard shows a picture to scan and then ten recovery codes: save them, because each lets you in once if you lose your phone. A sign-in lasts 12 hours. For things that cannot be undone, or that give someone power, the dashboard asks for a new code if the last one is more than 15 minutes old. Viewers and coordinators need only their password or Google.

A Super Admin can let someone in without the app: open **Users**, untick **Authenticator app** beside their name and press **Save**. They then sign in with only Google or their password, so do this for few people, with small roles. Tick it again and they need the app from their next click. A Super Admin always needs it.

Lost your phone and your codes? Another Super Admin opens **Users** and resets your authenticator app. If there is no other Super Admin, see INCIDENT_RESPONSE_PLAN.md.

A password that someone gave you works for three days and opens only one thing: the page to choose your own. Changing your password signs you out everywhere else.

| Role | Can change |
|---|---|
| Super Admin | Everything, including themes, users, website settings and the activity log, which only they can clear |
| Admin | Everything the Event, Media and Content Admins can. Not themes, users, website settings, the activity log or control of the votes |
| Event Admin | Events, categories, artists, schedule, registration |
| Media Admin | Media library, gallery, sponsors, merchandise |
| Viewer | Nothing. Sees every page here, including drafts and the live vote counts, but not who voted or the details of sports players |
| Coordinator | Nothing here. Works in the sports portal, only on the sports a Super Admin gives them |
| Content Admin | Homepage, editions, announcements, FAQs, team, contacts, accommodation, transport |

### Who signed in

**Activity log**, then **Sign-ins**, shows Super Admins who signed in to the dashboard or the sports staff pages, who tried and was not let in, how, and when. It never holds passwords. Entries are deleted after 180 days. A permanent record keeps its own copy of both lists, without the names of voters and players. Nobody can edit or clear it in the dashboard, and the top of the page says whether it is still complete.

### Approvals

Nothing changes on the website until a Super Admin says yes. When anyone else saves, publishes, deletes or restores something, it becomes a request.

- **Super Admins** see every request under **Approvals**, with the old and the new wording side by side, and press Approve or Decline. Their own changes take effect at once.
- **Everyone else** sees their requests under **My requests**, and can take one back while it waits.
- Two things do not wait: adding a picture to the media library, which shows nowhere until a change that uses it is approved, and scanning tickets at the gate.
- For sports entries, a player's ID check has to be approved before a coordinator can ask to confirm the entry.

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

## Sports portal

Sports registration has its own portal at its own address. The public website never links to it or mentions it. Players and coordinators need the link from you. Players from any university can register, or you can allow only email addresses you approve.

1. **Sports**: add this year's sports. Make separate events for men and women, and set each one's Division.
2. **Portal set-up**: add the campuses you expect, switch on each sport and set how many players an entry needs. A sport with 1 to 1 players is solo.
3. **Users**: invite each coordinator with the Coordinator role, then tick their sports under Sport coordinators. They see those sports and nothing else.
4. **Portal set-up**: press Open registration, then share the portal address shown there.

A player whose university is not in the list types its name. It then appears under Universities players added: accept it, or move its players if it is another spelling of one you already have.

Coordinators sign in at the portal address followed by `/staff`, not at `/vitapadmins`. They can use their password or Google in the same way. Players sign in with Google (Gmail or a university account) or with a code sent by email. In **Entries** they look at each player's college ID, check any payment on the Events Portal, then confirm. Confirming gives every player a QR ticket. **Scan tickets** checks players in; each ticket works once. A lost or shared ticket can be replaced, which stops the old one. Scanning needs an internet connection.

DigiLocker confirms a player's name, date of birth and gender once the university has its own credentials. It does not show which campus someone attends, so coordinators still check the college ID.

## Undoing mistakes

Deleting asks first. **Preview and publishing** keeps earlier versions of every record, and can bring back deleted ones. Deleted pictures cannot be brought back.

## People

To add someone without email:

1. In the Supabase dashboard open Authentication, Users, Add user, Create new user. Enter their email and a starting password of at least 12 characters, and keep "Auto confirm user" ticked.
2. In the site's dashboard open **Users**, find them, choose a role and save.
3. Give them the password privately. They sign in with their email, then change it under **Password**.

**Invite** on the Users page sends an email instead. It works only after the email setup in DEPLOYMENT.md. Turning off access takes effect on their next click. The last Super Admin cannot be removed.

## Merchandise

Until an item is published, the home page and `/merchandise` show a sealed gift box with no products or prices.

1. Open **Merchandise** and choose **Add item**.
2. Fill in the name, what it is, the price as you want it read, and the sizes. Add a photograph; without one the site draws the item for you.
3. Set **Availability**. The order button appears only when the item is **Available** and **Where to order** has a link. The site never takes payment itself.
4. Set **Visibility** to Published and save.

The Homepage page has a switch that hides the section. Content Admins and Media Admins can both edit merchandise.

## T-shirt vote

Open **Voting and results**. Super Admins open and close voting, choose who else sees the live counts, and publish the results. Viewers always see the counts.

**Who voted** lists everyone who voted, by email. Only Super Admins see it. Press **Delete** beside a name to remove that one vote. It cannot be undone, the activity log records it, and that person can vote again while voting is open. If the results are public, hide them first.

The list does not show what a person picked. Deleting a vote changes the totals, though, so whoever deletes it can work out that person's picks.

## Sponsors

Sponsors have their own section on the home page. The size of the logo follows the tier: title is largest, then platinum, gold and the rest. With no sponsors published, the Maya home page invites partners to write in.

## Guests

The "Who is the guest?" scene on the Maya home page ends with the real names as soon as artists for the current edition are published with **Show the name now** on, or when their reveal time passes.
