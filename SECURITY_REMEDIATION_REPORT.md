# What was changed, and where it stands

**Live today:** `b0c8286` on `main`, with the first security update and both of its database steps.
**Ready, not live:** branch `security-final`, commit `30885e8`, with one more database step, `20261226110000_security_final.sql`. The design, themes, animations and every feature are as they were. What people notice: a "Setup code" field for staff who set up their phone app, two buttons in Users and one in Media library.

## Rating

How it is counted: ten areas, each scored from 0 to 10 against what was tested or seen, times its weight. "Branch" means published with its database step and nothing else done. "Everything" adds the owner's steps in the checklist. The scores are my judgement from the evidence in these papers. They are not a certificate, and no website is impossible to break into.

| Area | Weight | Live today | Branch, once live | Everything done | Why not 10 |
|---|---|---|---|---|---|
| Sign-in and sessions | 15 | 7.5 | 9 | 9.5 | Five admins have no app yet. Codes can be typed into a fake page; passkeys cannot |
| Who may do what | 15 | 9.5 | 9.5 | 9.5 | No outside tester has tried it |
| Database and private files | 15 | 8 | 9 | 9.5 | Supabase still accepts connections without encryption until the owner turns that off |
| Voting | 10 | 9.5 | 9.5 | 9.5 | Fifty at once tried on one computer, not on the real servers |
| Sports, tickets, DigiLocker | 10 | 9 | 9 | 9 | DigiLocker has never run with a real account |
| Limits and abuse | 10 | 8 | 9 | 9 | The free plan has little robot protection |
| Browser rules and uploads | 10 | 9 | 9 | 9 | Styles still allow inline ones |
| Logs and watch | 5 | 7.5 | 8 | 9 | The watch starts when the owner adds a secret |
| Checks before going live | 5 | 6 | 8 | 8.5 | GitHub cannot force them on this plan. Vercel's own checks can and do |
| Backups and staging | 5 | 6.5 | 7.5 | 8.5 | No staging project. Never restored into a second real project |
| **Weighted total** | 100 | **8.3** | **8.95** | **9.2** | |

## This update

| Finding | What happens now | Files |
|---|---|---|
| S1 Unencrypted database connection | TLS, checked against Supabase's own certificate, for the website and all scripts. 37 ms for a used connection; a new one takes about 0.14 s longer | `scripts/db-tls.mjs`, `connect.mjs`, `src/lib/database/client.ts` |
| S2 Pictures left public | The database notes each file that has to go in the same step that stops using it. The private copy is read back first. A file counts as gone only when storage says so and its public address no longer opens it. Failures stay on the list, and are tried again by themselves. Two people pressing at once do not disturb each other. "Check the folders" finds files that nothing uses | `src/lib/admin/pictures.ts`, `storage.ts`, `sizes.ts`, `src/app/admin/actions.ts`, the database step |
| S3 First sign-in decided who set up the app | A Super Admin gives a setup code: 64 random bits, 3 days, 10 tries, shown once, kept only as a hash. Checked in the database | the database step, `src/lib/auth/second-step.ts`, `SecondStep.tsx`, `UserForms.tsx` |
| S4 Limits when the database is down | Sign-in, codes, setup, portal codes and votes stop with a plain sentence. Ordinary pages carry on | `src/lib/auth/rate-limit.ts`, `sign-in.ts`, `google.ts`, `cast/route.ts` |
| S5 Viewers | Need the app | `permissions.ts`, the database step |
| S6 Previews | Refuse the live database. Only `main` is built | `src/lib/env.ts`, `vercel.json` |
| Links to voting pictures | Work for 1 to 2 hours instead of 2 to 3. An open page renews its own | `src/lib/media/pass.ts`, `Vote.tsx` |
| Backup, record, alarms | `care.yml`: every night an encrypted backup, a trial restore, and the encrypted record; every three hours a look for trouble. An email when something is wrong | `.github/workflows/care.yml`, `scripts/watch.mjs`, `backup.mjs`, `supabase/backup_reader.sql` |

**The database step** only adds, and tightens who may set up an app. The site that is live now works with it, except that nobody can set up a new phone app until the new version is published. To go back: Vercel, Promote the previous version; the database step can stay.

## Decided, with reasons

- **Voting pictures.** A signed-in voter can save or share what is on their screen, and no website can stop that. A link that is passed on works for at most 2 hours, is not sent on to other websites, and shows only a design that is in the vote. Asking who the visitor is for every picture would mean 1 to 3 million more server calls in a vote, over the free plan's limit, and slower pages. The original of a design in the vote opens the same way. A design that is not in the vote opens only for the dashboard.
- **Passkeys** for Super Admins would protect against fake sign-in pages. They are not built: they need a new way in with its own recovery, and there is one Super Admin today. Until then: type the address yourself, never through a link.
- **Sports and radio coordinators** sign in without the app. None exists today. They reach their own sport or the radio only, and what they change waits for the Super Admin. A sports coordinator can read the details of players in their own sport. If that is too much, add their roles to `app.needs_second_step`.
- **Published pictures** hidden again can stay on the network for up to an hour.

## What remains

| | What | How serious | State |
|---|---|---|---|
| 1 | S1 to S4 on the live site | Medium | Fixed in the branch, waiting for the owner's yes |
| 2 | Google client secret and passwords seen in chats | Medium | Owner: replace them (checklist, B) |
| 3 | Five admins without the app | Medium | Owner: give each a setup code |
| 4 | Backup and watch not running | Medium | Owner: two secrets (checklist, D) |
| 5 | Supabase accepts unencrypted connections | Low once 1 is live | Owner: one switch, **after** publishing |
| 6 | `localhost:3200` is still an allowed return address at Google | Low | Owner. Only a program on the visitor's own computer could use it |
| 7 | No staging project, no outside test, Free and Hobby plans | Low | Owner decides |
| 8 | The permanent record lies in the same database | Low | The nightly copy closes this |
| 9 | Pictures are not in the backup | Low | Copy the folder `vault` before the festival |

## Ready?

**The live site is sound for showing the festival. Before voting opens to thousands or sports registration takes students' details, publish `security-final` and do items 2 to 5.**

The first update (findings H1 to L10) is described in the audit and in the history of this file.
