# Test results

## Final round, 26 December 2026, commit `30885e8`

On one Windows computer, against its own database, with made-up people.

| Check | Result |
|---|---|
| Types, lint | 0 errors; 2 lint warnings, on purpose |
| Unit and database rules (`vitest`) | **235 of 235 passed** |
| Browser (`playwright`, production build, Edge) | **183 of 183 passed** in 5.1 minutes |
| The same without a graphics chip, as on GitHub's machines | **183 of 183 passed** in 5.6 minutes |
| Production build with the host's settings (`build:hosted`) | Passed in 42 seconds |
| Packages (`npm audit`, signatures) | 0 known problems |
| Secrets in 549 files, 85 built files and all history (59,423 lines) | Nothing found |
| Code scan (Semgrep, 110 rules, 364 files) | 0 findings |
| Setup pages at eight widths, 360 to 1920 | Nothing too wide, no errors |
| GitHub's own checks, `f43e198` | Secrets, code and scan passed. Browser: **170 of 171 passed, 1 failed**: a voting test read a label before the slow machine had drawn it. The test now waits for it. Newer results are on GitHub under Actions |

**New things tried:** a deletion that storage refuses, one it says is done while the file stays, a connection cut in the middle, a stop between copy and database, two people at once, trying again · a password without a setup code, a wrong code, an old code, a code used twice · the database switched off during sign-in, code, setup and vote · a false certificate on the database · every table of a backup brought back, and one changed letter in the record noticed.

## Seen on the live website and its database (only reading)

| | Result |
|---|---|
| Database steps | 20 recorded, `security_base` and `security_lock` among them |
| Row rules | On for all 44 public and 6 internal tables; no function without a fixed search path |
| What a stranger may run | 8 harmless functions |
| Private pictures | 324 in the private folder, the public one is empty; all 324 old addresses closed |
| Permanent record | 326 entries, whole |
| Encrypted connection with the new code | Works; a false certificate is refused |
| A backup, brought back in memory | 49 tables, 2,336 rows, all back |
| The new database step on that copy | Ran; nothing lost |
| Headers on 11 addresses | HTTPS only, a fresh script code on every page, no private page kept by the network |
| Its 23 scripts | No secret, no source maps |
| Google return addresses | The live one and `localhost:3200`; others refused |
| Previews | Ask for a Vercel login |

## After publishing, on the live website, 26 December 2026, commit `f43e198`

As a stranger, without signing in, voting or changing anything. No student record was opened.

| | Result |
|---|---|
| Backup just before | 49 tables, 2,345 rows, all back in a trial restore; permanent record of 329 entries whole |
| Database step | Recorded as applied. Row rules on for all 52 tables |
| Encrypted database connection | The new code accepts no other kind, and the live pages are served from the database |
| Headers on 12 addresses | HTTPS only, no guessing of file types, framing limited, a fresh script code on every page, no inline scripts allowed, pages not kept by the network |
| HTTP | Sent on to HTTPS |
| Dashboard without a sign-in, or with a made-up cookie | Sent to the sign-in page. The old `/admin` is 404 |
| A sign-in from before the update | Still works |
| A vote from another website / without a sign-in | Refused, 403 / 401 |
| Voting data for a stranger | Titles and open or closed only; no designs, no registration numbers |
| Google sign-in, first step | Goes to Google with the live return address; its cookie is Secure and HttpOnly |
| Private pictures through the website | All 324 answer 404 |
| 40 of them straight from storage | All refused. Both folders are private |
| The public key on the data API | 23 tables closed, votes, voters, staff, sign-ins and sports entries among them. The rest hold public website content |
| 26 scripts | No secrets, no source maps |
| Error pages | No internal details |
| Watch | Nothing unusual in 200 minutes |

**Not tested on live:** a new sign-in with a phone code, a setup code, an upload and a removal, a real vote, sports registration and tickets (they would write to live data; all passed on the test copy); many voters at once on the real servers; the nightly job with the real secrets; a restore into a second Supabase project; Safari, Firefox and real phones; DigiLocker.

---

# First round (branch `security-hardening`), 26 December 2026

All on one Windows computer, against its own database, with made-up people. The live website and its data were not tested against, apart from reading its settings.

| Check | Result |
|---|---|
| Types (`tsc`) | 0 errors |
| Lint (`eslint`) | 0 errors, 2 warnings (two plain images inside the share picture, on purpose) |
| Unit and database rules (`vitest`) | **207 of 207 passed** |
| Browser (`playwright`, production build, Edge) | **181 of 181 passed** in 5.0 minutes |
| Production build with the host's settings (`build:hosted`) | Passed in 31 seconds |
| Packages (`npm audit`) | 0 known problems |
| Secrets in the files, the built browser code and all history | Nothing found. Checked with planted keys: all found |
| Code scan (Semgrep 1.190.0, 110 rules, 354 files) | 0 findings. The first run had 3, all in files new in this branch, now fixed |
| New sign-in pages and team page at 360, 390, 430, 768, 1024, 1366, 1440 and 1920 | Nothing too wide, no errors |
| YouTube player and Cloudflare's robot check under the new browser rules | Both loaded, nothing blocked |

## Attacks tried, and what happened

| Attack | Result |
|---|---|
| Staff password without the phone, on every dashboard page and on a real saved request | Refused |
| Staff token used straight on the database, claiming to be Super Admin | No role, no rows, no changes |
| Another person's second-step cookie | Refused |
| The same code twice; a recovery code twice | Second one refused |
| Ninth password try with the right password | Refused |
| Sending a dashboard request from another website | Refused |
| Inline script, `onerror`, and a script from another address put into a page | None ran |
| Choosing the script code or the preview through made-up headers | Ignored |
| Opening an unpublished picture: plain, resized, with a false link, with another picture's link, through the image resizer | Refused each time |
| SVG with a script as `.png`, a web page as `.jpg`, an animation as `.webp` | Refused |
| 70 KB sent to pages that take short forms | Refused before being read |
| 50 ballots at once from one person | **One** accepted; the results show one |
| Voting after closing; voting without signing in; from another website | Refused |
| Clearing both logs, then changing or deleting a line of the permanent record | Refused; with the guard switched off by the database owner, the check names the line |
| Sample accounts or test sign-in on a hosted server | Server refuses to run them |
| Two redemptions of one ticket; another player's entry; another coordinator's sport | Refused (tests that were there before) |

## Backup and restore

A sample database was saved, encrypted, and restored into an empty one: every table equal, a wrong passphrase and a changed file refused, the permanent record whole and still going. **Not tried with the real Supabase project.**

## Load, on one computer

| Visitors at once | Answers in 15 s | Errors | Middle | 95% within |
|---|---|---|---|---|
| 25 | 2,643 | 0 | 0.16 s | 0.23 s |
| 100 | 2,631 | 0 | 0.70 s | 0.81 s |
| 300 | 3,268 | 0 | 1.61 s | 2.43 s |

One process answers about 175 to 220 requests a second. Vercel starts more processes as needed, but each opens up to 5 database connections, so the pooler's limit of your Supabase plan is what to watch. These numbers say nothing exact about the live servers.

## The two database steps

- The old site's own tests with the first step in place: 180 of 181 passed. The one that did not only lists functions by name and does not know the new one.
- The new site with only the first step: sign-in, limits, headers and passwords passed. The picture rule starts with the second step, as planned.

## Not tested

GitHub's checks (they start with the first push); the "Make them private" button on real storage (its order of steps passed with a stand-in); real Google and DigiLocker sign-ins in this branch; Safari, Firefox and real phones; the sample database handles one transaction at a time, so the 50 ballots reached the server together but the database one after another. On the live database the unique key decides.
