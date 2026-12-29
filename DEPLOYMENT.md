# Deployment

The test site runs on Vercel (Mumbai, set in `vercel.json`) with a Supabase project in Mumbai. On 21 December 2026 these were checked against that real project: migrations, seed content, public pages, the pooler connection, the live-update connection, refused public sign-ups, and refused public reads of private tables, writes and uploads. The checklist at the end is what remains.

## 1. Supabase

1. Create a project. Under Authentication, turn **off** public sign-ups.
2. Set the Site URL to your domain and allow `https://your-domain/auth/confirm` as a redirect.
3. Copy `.env.example` to `.env.supabase` (git ignores it) and fill it in. `node scripts/set-db-password.mjs` stores the database password without showing it:

| Variable | Where it is used |
|---|---|
| `VITOPIA_BACKEND` | `supabase` |
| `SITE_URL` | Links and share images |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Safe in the browser |
| `DATABASE_URL` | Server only. Transaction pooler string |
| `SUPABASE_SECRET_KEY` | Server only. Creates accounts and opens the private picture folder |
| `AUTH_SECRET` | Server only. 32 or more random characters. Locks the authenticator secrets and signs picture links. Nobody can finish signing in to the dashboard without it |
| `VOTE_SECRET` | Server only. 32 or more other random characters. Voting stays shut without it |
| `SECURITY_WEBHOOK_URL` | Optional, server only. Hears about serious security events at once |

Never give a server-only value a `NEXT_PUBLIC_` name, and never commit `.env.supabase`.

4. Create the tables. `--seed` loads the past editions and only works on an empty database.

```
node --env-file=.env.supabase scripts/migrate.mjs --seed
```

Never run `supabase/local/00_supabase_shim.sql` there. It is for the local database.

5. Create your own user in the Supabase dashboard, then make them the first Super Admin:

```
node --env-file=.env.supabase scripts/bootstrap-admin.mjs you@example.com yourusername
```

The username is optional; with one, you can sign in with either. This refuses to run once a Super Admin exists. Add everyone else as described under "People" in ADMIN_GUIDE.md.

**Invitation emails need more setup.** On the free plan Supabase's own email service only writes to members of your Supabase team, two messages an hour, and its templates cannot be edited. To use Invite: connect your own email sender under Authentication, Emails; point the invitation template at `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite`; and set `SUPABASE_SECRET_KEY` on the host.

### Sports portal

The portal is part of the same project. Its address can be a page on the main website, such as `https://YOUR-DOMAIN/private-name`, or a domain of its own. Until `PORTAL_URL` is set it does not exist.

1. Run `npm run db:migrate` before the new version goes live. The Users page needs it.
2. Choose the address. Only for a domain of its own, add that domain to the same project on the host and add its DNS record.
3. Set `PORTAL_URL` to that address in `.env.production` and deploy again. A value set in the hosting dashboard replaces it.
4. In Supabase, open Authentication and set up your own SMTP server. The built-in email service is only for testing.
5. In the Magic Link and Confirm signup email templates, include `{{ .Token }}`. Players type that code.
6. For DigiLocker, the university applies through its partner portal. Register `PORTAL_URL/api/digilocker/callback` as the redirect address, then set `DIGILOCKER_CLIENT_ID` and `DIGILOCKER_CLIENT_SECRET` on the server and test with a real account.
7. DigiLocker's terms do not allow its data to be stored outside India without authorisation. Check the regions of the database and the host first.

## 2. Host

On Vercel, import the GitHub repository and paste the variables; every push to `main` deploys. Point the domain at Vercel with a CNAME. To change the address, add it in Vercel and DNS, change `SITE_URL`, change the Site URL and redirect in Supabase, then redeploy. (An older `NEXT_PUBLIC_SITE_URL` is only a fallback.) Any other host that runs a Next.js Node server also works. Set the same variables, run `npm run build`, then `npm start`.
Rate limits are kept in the database, so every server instance counts together. Add the firewall rules in PRODUCTION_DEPLOYMENT_CHECKLIST.md for a busy launch.

The host runs `npm run build:hosted`: the secret scan, types, lint and unit tests come first, and nothing is published when one of them fails.

**The security update of December 2026 has to go live in a set order.** Follow PRODUCTION_DEPLOYMENT_CHECKLIST.md.

## AWS instead of Supabase

With `VITOPIA_BACKEND=aws` nothing of Supabase is used. The data and the accounts are in PostgreSQL (RDS or Aurora, Mumbai), pictures in one private S3 bucket, and the sports portal's sign-in codes go out through SES. Open pages notice a new theme by asking every so often instead of at once.

| Variable | Value |
|---|---|
| `VITOPIA_BACKEND` | `aws` |
| `SITE_URL`, `AUTH_SECRET`, `VOTE_SECRET` | As above |
| `DATABASE_URL` | The `website` login from step 2 below. Never the master user |
| `MEDIA_BUCKET` | The bucket's name |
| `MAIL_FROM` | An address verified in SES |

1. Put the master user's address in `.env.aws-admin` as `DATABASE_ADMIN_URL` (git ignores it), then prepare the empty database: `node --env-file=.env.aws-admin scripts/aws-database.mjs --seed`. Run it again, without `--seed`, whenever there are new migrations.
2. `node --env-file=.env.aws-admin scripts/aws-database.mjs --password` gives the website's own login a password and writes its `DATABASE_URL` to `.env.aws`.
3. `node --env-file=.env.aws-admin scripts/aws-first-admin.mjs you@example.com "Your Name"` makes the first Super Admin (Node 24).
4. The bucket: block all public access. The server's role needs `s3:GetObject`, `s3:PutObject` and `s3:DeleteObject` on `BUCKET/pictures/*`, `s3:ListBucket` on the bucket (without it a missing picture looks like a refusal), and `ses:SendEmail` for the sender.
5. SES starts in a sandbox that only writes to verified addresses: ask AWS for production access early.

### The test copy on Amplify, December 2026

The Amplify app `vitopia-test` (Mumbai) builds the branch `aws-backend` of `bluntlycoded/vitopia-website` on every push (since 29 December 2026, 23:26; before that the copy in `vitopia-vitap`), with `amplify.jsonc`. The database is the RDS instance `vitopia`, pictures are in `vitopia-pictures-211994362240`, and the site runs as the IAM role `vitopia-website`.

**The database is not private yet**, because Amplify's free plan cannot enter a private network. It has a public address, but takes connections only from Amazon's own Mumbai network (50 address blocks in the security group `vitopia-db`, from ip-ranges.amazonaws.com, 29 December 2026) and only encrypted ones. That keeps the internet out, not other customers of Amazon in Mumbai. If the site suddenly cannot reach it, Amazon may have added a block. Until it is private: no real registrations, votes or accounts in it. To close it, before any real data:

1. Upgrade Amplify to Pro or higher.
2. Google sign-in, the robot check and email need a way out to the internet from there: a NAT gateway in a public subnet (about 45 dollars a month), and `0.0.0.0/0` of the route table `vitopia-app` sent to it. For looking at pages and using the dashboard with a password it works without.
3. `aws amplifygen3 network connect --name vitopia --env production --app vitopia-test`, then deploy and check the site.
4. `aws rds modify-db-instance --db-instance-identifier vitopia --no-publicly-accessible --apply-immediately`, take every rule except the one for `vitopia-app` out of the security group `vitopia-db`, and take the route to the internet out of the route table `vitopia-db`.
5. Give the website's login a new password (step 2 above) and set `DATABASE_URL` again.

**Loading the data of the Supabase website.** The owner hands over an encrypted file and, by another way, its passphrase. After the five steps above, on the computer with `.env.aws-admin`:

1. Take a snapshot of the RDS database.
2. `node --env-file=.env.aws-admin scripts/aws-load.mjs FILE --try --database-is-closed` tries it and takes everything back.
3. The same without `--try` loads it. All of it goes in, or nothing. It replaces the content that is here and keeps the accounts that are here. It stops if there are votes or sports entries already.

People come without a password and without a role: a Super Admin gives staff access again under Users. With the database closed, run this from a computer inside its network.

**The uploaded pictures**, after the data: with this computer signed in to AWS, `MEDIA_BUCKET` set to the bucket's name and `npm ci` done, run `node scripts/aws-pictures.mjs FILE`. It refuses a bucket that is open to the public, reads every picture back and compares it. Running it again does no harm. `scripts/pictures-save.mjs` makes that file from the Supabase project.

Not covered yet: `scripts/backup.mjs`, `watch.mjs` and `audit-export.mjs`, which have only been used with Supabase. Use the database's own automatic backups until then.

## 3. Checks before going live

- [x] Sign in with a username as Super Admin; all 27 dashboard pages open
- [ ] Accept an invitation email (after the email setup above)
- [x] Upload a 5.4 MB picture, see it load, and delete it (large ones are shrunk in the browser, because Vercel refuses requests over 4.5 MB)
- [ ] Place an uploaded picture on a public page
- [x] Switch the theme with the site open at laptop and phone sizes: both changed in about a second without a reload
- [ ] Repeat that on a real phone
- [ ] Sign in as each role and confirm what it can and cannot change
- [x] Run Supabase's security advisor. It lists two views, `public_artists` and `public_schedules`, which are meant to bypass row security: they expose only published columns and hide unrevealed artists
- [ ] Open a registration link from the live site
- [ ] Take a backup and restore it into an empty project (INCIDENT_RESPONSE_PLAN.md)

## 4. Going back

Redeploy the previous build for code. Use the dashboard's history for content and themes. Migrations only go forward, so take a backup before applying new ones: `node --env-file=.env.supabase scripts/backup.mjs save FILE`.
