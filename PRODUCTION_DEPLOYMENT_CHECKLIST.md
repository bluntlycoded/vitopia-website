# Going live, and the settings only you can change

Both updates are live since 26 December 2026. In part A, steps 1 to 3 are done; 4 is done in part (home page, an existing sign-in). A6 is done too. **Next: A5.** The order matters.

## A. Publishing (about 20 minutes)

1. [x] Backup: `node --env-file=.env.supabase scripts/backup.mjs save before-final-2.backup`, then `drill` in place of `save` to see that it comes back.
2. [x] Database: `node --env-file=.env.supabase scripts/migrate.mjs`. The live site keeps working. Nobody can set up a new phone app until step 3 is done.
3. [x] Merge `security-final` into `main` and wait until Vercel says Ready.
4. [ ] Look: home page, sign in, one upload, Media library, "Check the folders", the vote with a campus account.
5. [ ] Users: press **Setup code** beside each of the five admins, and give it to them in person or by phone. It works for 3 days. Not in the same message as a password.
6. [x] Done 26 December 2026, and checked. Supabase, Database, Settings, **Enforce SSL on incoming connections**. Before step 3 this would stop the live site. The database restarts for a moment.

**Going back.** Vercel, Deployments, the previous one, Promote. If step 6 is done, switch it off first. The database step can stay.

## B. Replace what was seen in chats

One at a time, in this order. After each: does the site open, can you sign in? Keep your present sign-in open in a second browser until the end.

1. [ ] **Google client secret.** Google Cloud, the project with the web client, Clients: add a secret, then delete the old one. The website does not use it, so nothing breaks. (The project "VITopia" that opens first is empty. It is another project or another Google account.)
2. [ ] **Dashboard passwords** that were in a chat. Each person changes their own under Account. Every other sign-in of theirs ends.
3. [ ] **Database password**, if it was ever in a chat. Supabase, Database, Settings, Reset password. The site is down from that moment until Vercel has the new `DATABASE_URL` and is redeployed: about 3 minutes, so do it at night. Then `.env.supabase`. The backup has its own sign-in and does not change.
4. [ ] **Supabase secret key.** Settings, API keys: make a second one, put it in Vercel, redeploy, test an upload, then delete the old one.
5. [ ] **Cloudflare Turnstile.** The widget, Rotate secret key: the old one works for 2 more hours. Vercel, redeploy, vote once.
6. **Leave `AUTH_SECRET` and `VOTE_SECRET`.** They are apart, 64 characters each, never shown. Changing `AUTH_SECRET` makes everybody set up their phone app again.

**If you are locked out:** `node --env-file=.env.supabase scripts/reset-mfa.mjs YOUR-EMAIL --go` prints a new setup code.
Every six months, and when someone leaves: 3, 4 and 5.

## C. Settings, as seen on 26 December 2026

| | Seen | To do |
|---|---|---|
| **Vercel** previews | Closed to strangers | Nothing |
| Vercel, Environment Variables | The two secrets for signing are for Production only. `DATABASE_URL`, `VITOPIA_BACKEND` and `NEXT_PUBLIC_*` are for Previews as well | Untick Preview on `DATABASE_URL` and `VITOPIA_BACKEND` |
| Vercel, Firewall | Flood protection on. No rules of your own. Managed rules need Pro | One rule: path starts with `/vitapadmins`, method POST, by IP, 600 in a minute, then Challenge. Not lower: a hostel can share one address. For a flood: Attack Mode |
| Vercel plan | Hobby: for personal, non-commercial use | Ask whether the festival, with sponsors, fits; otherwise Pro |
| **Supabase** encryption | Enforced; a connection without it is refused | Nothing |
| Supabase sign-ups | Off, also anonymous ones. Only the email way is on | Nothing |
| Supabase return addresses | The live site twice, and an old test address | Remove the one that starts with `bhczxtest` |
| Supabase staging | None. The only project holds the real data | Make a second project before testing on real servers |
| Supabase plan | Free: no backups of its own | Section D, or Pro |
| **Google** return addresses | The live site and `http://localhost:3200` | Remove localhost once you no longer test Google sign-in on your computer |
| **Cloudflare** Turnstile | One widget, one host name, managed | Open it and see that the name is `vitopia27webtest.protryx.com` |
| **GitHub** branch rules | None. On a private repository they need a paid plan | With GitHub Team: a rule for `main` with a pull request, one approval, and the checks `secrets`, `code`, `scan`, `browser`; no force pushes. Until then Vercel's own checks stop a broken version |
| GitHub, Advanced Security | Dependency graph and all alerts are **off** | Turn on Dependency graph, Dependabot alerts and security updates: free |
| GitHub secret scanning | Not offered on this plan | `scan-secrets.mjs` does it on every push and every build |
| Two-step sign-in | Not seen: the pages ask for your password | Turn it on for GitHub, Vercel, Supabase, Google and Cloudflare. Whoever opens one of these opens the website |

## D. Nightly backup and watch (10 minutes)

1. [ ] `node --env-file=.env.supabase scripts/backup-secrets.mjs` makes a sign-in that can read and change nothing (`supabase/backup_reader.sql`), and puts the two values below on the clipboard one after the other.
2. [ ] GitHub, Settings, Secrets and variables, Actions, two new secrets:
   - `BACKUP_DATABASE_URL`: the first value
   - `BACKUP_PASSPHRASE`: the second value, the same passphrase as in `.env.supabase`. **Keep it in a password manager as well: without it no backup opens.**
3. [ ] GitHub, Actions, care, Run workflow. Both parts should turn green.
4. [ ] GitHub, your picture, Settings, Notifications, Actions: email for failed workflows.

## E. Kept apart

| | Local | Staging | Live |
|---|---|---|---|
| Database | made up, in `.data*` | a second Supabase project, made-up people | the real one |
| Secrets | `.env.local`, random | its own | its own, in Vercel only |
| Sample accounts, test sign-in | yes | refused by the code | refused by the code |
| Search engines | not reachable | `noindex` | `noindex` until the address no longer has "test" in it |

If the test address should be private, turn on Vercel's Deployment Protection. The T-shirt vote on it would then be closed to students.
