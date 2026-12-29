# Moving to AWS Amplify and vitopia.vitap.ac.in

The present website on Vercel stays up until the last step, so there is always a way back.

This repository is the Amplify version. The live site on Vercel has its own repository, which also keeps the nightly backup and its keys: that job (`care.yml`) comes here only when this version takes over.

**Tried on 29 December 2026:** a test copy runs on Amplify at https://vitopia-test.amplify.app, with a database of its own on Amazon RDS instead of Supabase (`VITOPIA_BACKEND=aws`). How it is set up, and how to close its database before real data goes in: "AWS instead of Supabase" in DEPLOYMENT.md. The steps below are for Amplify with Supabase; what was learned holds for both:

- `proxy.ts` works. The website's own address arrives in `X-Forwarded-Host`, not in `Host`: with `VITOPIA_BACKEND=aws` the website reads it there. With Supabase on Amplify the same has to be switched on first (`src/lib/origin.ts`), or the portal and the vote are not found.
- The visitor's address is in `CloudFront-Viewer-Address`, which step 4 can use instead of counting proxies.
- Amplify's picture resizer sometimes answers 500 to the first request for a size. The AWS backend does not use it.
- The free plan cannot enter a private network, so a private database needs Pro.

## 1. Trial on Amplify's own address

1. [ ] An AWS account from the college, with billing, two-step sign-in and a budget alert. Region: Asia Pacific (Mumbai).
2. [ ] Amplify console, new app, GitHub, this repository, the branch `aws-backend`, which is the main branch here: every push to it goes live by itself, in about a minute. The build steps come from `amplify.jsonc`.
3. [ ] Environment variables, before the first build. Paste the secret ones yourself and mark them as secret. All of them together may take up 4 KB.

   | Name | Value |
   |---|---|
   | `SITE_URL` | Amplify's address for the trial, `https://….amplifyapp.com` |
   | `PORTAL_URL`, `VOTE_URL` | `/sportsportaltestone`, `/merchvoting` |
   | `VOTE_GOOGLE_CLIENT_ID`, `TURNSTILE_SITE_KEY` | as in `.env.production` |
   | `VITOPIA_BACKEND` | `supabase` |
   | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | of the Supabase project `vitopia-trial`: Settings, API Keys |
   | `DATABASE_URL` | secret. `vitopia-trial`, Connect, Direct, Transaction pooler, with that project's password in it |
   | `SUPABASE_SECRET_KEY` | secret. `vitopia-trial`, Settings, API Keys, Secret keys |
   | `AUTH_SECRET`, `VOTE_SECRET` | secret. Two new ones, never those of the live site: run `node -p "crypto.randomBytes(32).toString('hex')"` twice |
   | `TURNSTILE_SECRET_KEY` | secret. Cloudflare, Turnstile, the widget |
   | `SHOW_ADDRESS` | `1`, only until the next step is done |

   **Never the live project's keys in a trial.** `vitopia-trial` has every table and the starter content, and no students, votes or accounts. For the dashboard, add a user there (Authentication, Users), then make them Super Admin with `node --env-file=.env.trial scripts/bootstrap-admin.mjs EMAIL NAME`.
4. [ ] **The visitor's address.** AWS does not say how it passes it on, and a wrong guess would make all visitors share one sign-in limit. As Super Admin open Activity log, Sign-ins: it shows your address as the website sees it. Compare it with a "what is my IP" page, on Wi-Fi and on mobile data. If it differs, set `TRUSTED_PROXIES` to 2, then 3, and build again. Then remove `SHOW_ADDRESS`. No vote and no public link before this is right.
5. [ ] Google sign-in, authorised redirect addresses: `<SITE_URL>/merchvoting/google/back` and `<SITE_URL>/auth/google/done`. Cloudflare Turnstile: add the host name.
6. [ ] Try: home page on a phone, song, 3D campus, sign-in with the second step, uploading a picture of 7 MB, changing the theme while another phone has the site open, one vote, the sports portal. The page's headers must have `X-Robots-Tag: noindex`.
7. [ ] **Load.** Amplify allows 1,000 "request tokens" a second for one app and does not raise it. 100,000 requests a minute are 1,667 a second. AWS does not say how the two compare, so ask AWS support, and make a practice run on a trial with test data (`scripts/load-test.mjs`). If it is not enough: the server way on the branch `aws-copy`.

## 2. Before the address changes

- [ ] `vitopia.vitap.ac.in` shows VITopia '26 today. The college agrees to replace it, and gives the old site another name, such as `vitopia2026.vitap.ac.in`. Then put that into the dashboard under Editions, 2026, Website. Until then the 2026 page has no link to it, because it would lead to itself.
- [ ] The rule book stands on the old site: `https://vitopia.vitap.ac.in/Rules-Regulations.pdf`. Put the file at `public/Rules-Regulations.pdf`, and the present links keep working.
- [ ] Backup: `node --env-file=.env.supabase scripts/backup.mjs save before-move.backup`, then `drill`.
- [ ] `SITE_URL` to `https://vitopia.vitap.ac.in`, the same for Google and Turnstile (step 5), and build.
- [ ] Decide whether search engines may list it. This address is not a test address: once it is live they may.

## 3. The address

1. [ ] Amplify, custom domains, add `vitopia.vitap.ac.in`. It shows two DNS records.
2. [ ] The college's IT team first adds the **certificate record**, exactly as shown, and leaves it there for good. Wait until Amplify says the domain is ready.
3. [ ] Then they change the present CNAME of `vitopia` (it points to Vercel) to the target Amplify shows. It can take up to 48 hours; ask them to lower the record's TTL to 300 a day before.
4. [ ] Go through step 6 again on the real address.

**Back again:** they set the old CNAME. So write it down first.

## 4. The database

Today: Supabase, whose servers are AWS's in Mumbai. The website uses it for four things: the database, staff and player accounts, the uploaded pictures, and telling open pages of a new theme (without that they ask every few seconds).

| | Stay with Supabase | Amazon RDS in the college's account | Supabase's own software on a college server (EC2) |
|---|---|---|---|
| What changes in the code | Nothing | Accounts, passwords, email codes and pictures (S3) get new code | Almost nothing |
| Who looks after it | Supabase | AWS: backups, repairs, a second copy | Somebody at the college, day and night |
| How the website reaches it | As now | Privately, through Amplify's network connector (VPC, NAT gateway) and a connection pooler | Over the internet or the same connector |

Recommended, if the data has to be in the college's own account: **RDS**, after the website itself runs well on Amplify. One move at a time: then a fault has one possible cause.

The order for RDS: new code tested on this computer; a trial database with made-up data; RDS PostgreSQL private, encrypted, two zones, 14 days of backups, with RDS Proxy; the pictures to a private S3 bucket; a practice move with a copy, everything counted on both sides; then the real move at a quiet hour, voting closed, the old database kept and read-only for 30 days.
