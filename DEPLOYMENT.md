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
| `SUPABASE_SECRET_KEY` | Server only. Used only to invite users |

Never give the last two a `NEXT_PUBLIC_` name, and never commit `.env.supabase`.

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
Rate limits are kept in memory, so they apply per server instance. Add limits at your host or CDN for a busy launch.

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
- [ ] Turn on database backups

## 4. Going back

Redeploy the previous build for code. Use the dashboard's history for content and themes. Migrations only go forward, so take a backup before applying new ones.
