# What was changed

Branch `security-hardening`, on top of `5b7ea7a`. **Nothing of this is live yet**: no push, no live database change, no setting changed. The design and every feature stay as they were, apart from the extra sign-in step for staff.

## Rating

| Area | Weight | Live today | Branch, once fully live | Why not 10 |
|---|---|---|---|---|
| Sign-in and sessions | 15 | 6.5 | 9 | Codes can be typed into a fake page; passkeys cannot. First use decides who sets up the app |
| Who may do what | 15 | 8.5 | 9.5 | No outside tester has tried it |
| Database and private files | 15 | 7 | 9 | Older public addresses stay open until step 8 of the checklist |
| Voting | 10 | 8.5 | 9.5 | Tried at 50 requests at once on one computer, not on the real servers |
| Sports, tickets, DigiLocker | 10 | 8 | 9 | DigiLocker has never run with a real account |
| Limits and abuse | 10 | 5.5 | 8.5 | The firewall rules are yours to switch on |
| Browser rules and uploads | 10 | 7.5 | 9 | Styles still allow inline ones |
| Logs and record | 5 | 6 | 8.5 | The copy outside the database is made by hand |
| Checks before going live | 5 | 5 | 8 | GitHub's checks have not run yet; the rule that enforces them needs a paid plan |
| Backups and staging | 5 | 5 | 7 | Restore not tried on a real project; no staging project yet |
| **Weighted total** | 100 | **7.05** | **8.9** | |

The first report gave 7.4. Counted this way, with what the audit found, the live site is 7.05. The 8.9 is my own judgement from the evidence in these papers, not a certificate. No website is impossible to break into.

## Before and after

| | Before | After |
|---|---|---|
| Staff sign-in | Password or Google | The same, and a code from the phone, 12 hours at most |
| Stolen staff password used directly on the database | Had that person's role | Has no role |
| Role taken away | Open sessions checked again on the next page | All sessions end at once |
| Limits on tries | One server's memory | Shared by all servers |
| New pictures | Public address | Private until published |
| Voters' cookie key | Could come from the database key | Its own, required |
| Scripts in a page | Any inline script | Only with that page's code |
| Clearing the log | Nothing left | Permanent copy stays, and shows tampering |
| Publishing a broken version | Possible | The host's build stops |
| Largest request | 9 MB everywhere | 64 KB, uploads 9 MB |
| Backup | None | Encrypted, restore tested on a sample database |

## Fixes and where they are

| Finding | Files |
|---|---|
| H1, M7, M8, M9 | `src/lib/auth/*`, `src/components/admin/SecondStep.tsx`, `GateForms.tsx`, `src/app/admin/actions.ts`, both migrations |
| H2, M2, L10 | `src/app/media/[...path]/route.ts`, `src/lib/admin/storage.ts`, `src/lib/media/*`, `src/lib/vote/server.ts`, both migrations |
| M1, L2, L3, L7 | `20261226100000_security_lock.sql`, `src/lib/database/claims.ts` |
| M3, L5, L6 | `src/lib/auth/rate-limit.ts`, `sign-in.ts`, `google.ts`, `app.take` |
| M4, M6 | `src/lib/env.ts`, `src/app/(vote)/shirt-vote/test-voter/route.ts` |
| M5 | `app.audit_trail`, `src/lib/security-log.ts`, `scripts/audit-export.mjs` |
| M10, L1, L8 | `src/lib/csp.ts`, `src/proxy.ts`, `next.config.ts` |
| M11 | `.github/*`, `vercel.json`, `scripts/scan-secrets.mjs` |
| L4, L9 | `record_page_view`, `src/lib/database/client.ts` |

Database changes are in two files. The first only adds, and the old site works with it. The second closes the old ways in and runs after the new site is live.

## What remains

1. Everything in PRODUCTION_DEPLOYMENT_CHECKLIST.md. Until then the live site has every finding in the audit.
2. The permanent record lies in the same database as everything else. Someone with the database's own password could cut off its newest lines without a gap showing. The weekly export and the host's log are what reveal that.
3. The vote page is now made on each visit instead of once, because its scripts carry a fresh code. It answered in 1.6 s with 300 visitors at once on one computer.
4. If the database does not answer, each server counts tries on its own, so that nobody is locked out by a fault.
5. After a published picture is hidden again, copies on the network can stay for up to an hour.
6. Not done, and worth doing: a test by an outside team, passkeys for Super Admins, a staging project, an automatic daily export of the record.

## Ready?

**The branch is ready to publish under the checklist. The live site should not open the vote or sports registration to thousands of people until parts A and B of it are done.**
