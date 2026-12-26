# Going live with the security update

Nothing here has been done yet. The order matters: a step that is out of turn can lock every admin out.

## A. The day itself (about half an hour, when nobody is editing)

1. [ ] **Tell the six admins.** Each needs a phone with Google Authenticator or Microsoft Authenticator.
2. [ ] **Take a backup.** Choose a passphrase of 20 characters or more, keep it in a password manager, and put it in `.env.supabase` as `BACKUP_PASSPHRASE`. Then:
   `node --env-file=.env.supabase scripts/backup.mjs save before-security.backup`
3. [ ] **Vercel, Settings, Environment Variables, Production.** Add `AUTH_SECRET` and `VOTE_SECRET`, two different values, marked Sensitive. Make each with:
   `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`
   Keep `AUTH_SECRET` safe: if it is lost, everybody sets up their app again. A new `VOTE_SECRET` signs voters out; their votes stay.
4. [ ] **Database, part 1** (adds things; the old site keeps working, tested):
   `node --env-file=.env.supabase scripts/migrate.mjs --upto 20261226091000`
5. [ ] **Publish** the branch: merge it into `main`. Wait until Vercel says Ready.
6. [ ] **Every admin signs in today**, sets up the app and saves the ten recovery codes. Super Admins first. Until someone has done this, whoever knows their password could do it for them.
7. [ ] **Database, part 2** (closes the old ways in), only after step 5 works:
   `node --env-file=.env.supabase scripts/migrate.mjs`
8. [ ] **Old pictures**: Dashboard, Media library, "Make them private". Press again until none are left. Run step 2 again first if days have passed.
9. [ ] **Look**: home page, a sport, the team page, the song, the vote with a real campus account, one upload, one approval, one ticket scan. Activity log shows "Permanent record: … complete".

**Going back.** Before step 7: Vercel, Deployments, the previous one, Promote. After step 7 the old site can no longer sign staff in, so fix forward instead.

## B. Replace what was seen in chats

- [ ] Google client secret: Google Cloud, Credentials, the web client, add a new secret, remove the old one. The website does not use it, so nothing breaks.
- [ ] Database password: Supabase, Settings, Database. Then `DATABASE_URL` in Vercel and `.env.supabase`, and redeploy.
- [ ] Any password that was ever pasted into a chat.
- [ ] Every six months, and when someone leaves: `SUPABASE_SECRET_KEY`, `TURNSTILE_SECRET_KEY`, the database password. Make the new one, put it in Vercel, redeploy, test, then remove the old one.

## C. Settings only the account owners can change

**Vercel**
- [ ] Firewall: turn on Bot Protection in *log* mode, look at it for a day, then *challenge*. Leave `/merchvoting/google/back` and `/api/digilocker/callback` out.
- [ ] The Hobby plan has one rate-limit rule. Use it for `/vitapadmins` and `/merchvoting/cast`, `POST` only, by IP: 600 in a minute, then challenge. Do not go lower: a whole hostel can share one address.
- [ ] Know the button **Attack Challenge Mode** for a flood.
- [ ] Two-step sign-in for every member. Deployment Protection for previews.
- [ ] Preview settings must not hold the live `DATABASE_URL` or `SUPABASE_SECRET_KEY`. Use a second Supabase project for staging.
- [ ] Before the festival: check the plan. Hobby is for personal, non-commercial use and has fixed limits.
- [ ] Optional: `SECURITY_WEBHOOK_URL`, an incoming webhook of a private Teams or Slack channel.

**Supabase**
- [ ] Two-step sign-in for every member. Public sign-ups stay off.
- [ ] Authentication: minimum password length 12, leaked-password check on (needs a paid plan), access token life 1 hour or less.
- [ ] Settings, Database: enforce SSL.
- [ ] The Free plan makes no backups of its own. Take one with step 2 every week and before every migration, or move to Pro (daily, kept for 7 days).

**Google Cloud**
- [ ] Remove the `localhost` redirect address from the live client. Two-step sign-in on the owner's account.

**Cloudflare**
- [ ] Turnstile: only the real host names in the widget's list. If the domain is behind Cloudflare: Full (strict), managed rules on, and no caching of `/vitapadmins`, `/merchvoting`, `/sportsportaltestone`.

**GitHub** (Settings, Branches, rule for `main`)
- [ ] Require a pull request with one approval, a review from code owners, and the checks `secrets`, `code`, `scan`, `browser`. Block force pushes. *Private repositories need a paid plan for this. Until then the host's own checks still stop a broken version.*
- [ ] Secret scanning and push protection where the plan has them. Two-step sign-in for everyone. Remove people who no longer work on it.

## D. Kept apart

| | Local | Staging | Live |
|---|---|---|---|
| Database | made up, in `.data*` | a second Supabase project, made-up people | the real one |
| Secrets | `.env.local`, random | its own | its own, in Vercel only |
| Sample accounts, test sign-in | yes | refused by the code | refused by the code |
| Search engines | not reachable | `noindex` | `noindex` until the address no longer has "test" in it |

If the test address should be private, turn on Vercel's Deployment Protection. The T-shirt vote on it would then be closed to students.
