# Deployment

The test site runs on Vercel (Mumbai, set in `vercel.json`) with a Supabase project in Mumbai. On 21 December 2026 these were checked against that real project: migrations, seed content, public pages, the pooler connection, the live-update connection, refused public sign-ups, and refused public reads of private tables, writes and uploads. The checklist at the end is what remains.

## 1. Supabase

1. Create a project. Under Authentication, turn **off** public sign-ups.
2. Set the Site URL to your domain and allow `https://your-domain/auth/confirm` as a redirect.
3. Copy `.env.example` to `.env.supabase` (git ignores it) and fill it in. `node scripts/set-db-password.mjs` stores the database password without showing it:

| Variable | Where it is used |
|---|---|
| `VITOPIA_BACKEND` | `supabase` |
| `NEXT_PUBLIC_SITE_URL` | Links and share images |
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

The username is optional; with one, you can sign in with either. This refuses to run once a Super Admin exists. Everyone else is invited from `/admin/users`.

## 2. Host

On Vercel, import the GitHub repository and paste the variables; every push to `main` deploys. Point the domain at Vercel with a CNAME. Any other host that runs a Next.js Node server also works. Set the same variables, run `npm run build`, then `npm start`.
Rate limits are kept in memory, so they apply per server instance. Add limits at your host or CDN for a busy launch.

## 3. Checks before going live

- [ ] Sign in, sign out, and accept an invitation email
- [ ] Upload a picture and see it on the site
- [ ] Switch the theme with the site open on a phone; it should change without a reload
- [ ] Sign in as each role and confirm what it can and cannot change
- [ ] Run Supabase's security advisor and clear its findings
- [ ] Open a registration link from the live site
- [ ] Turn on database backups

## 4. Going back

Redeploy the previous build for code. Use the dashboard's history for content and themes. Migrations only go forward, so take a backup before applying new ones.
