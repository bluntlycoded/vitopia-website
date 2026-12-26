# Test results, 26 December 2026

All on one Windows computer, against its own database, with made-up people. The live website and its data were not tested against, apart from reading its settings.

| Check | Result |
|---|---|
| Types (`tsc`) | 0 errors |
| Lint (`eslint`) | 0 errors, 2 warnings (two plain images inside the share picture, on purpose) |
| Unit and database rules (`vitest`) | **206 of 206 passed** |
| Browser (`playwright`, production build, Edge) | **181 of 181 passed** in 5.0 minutes |
| Production build with the host's settings (`build:hosted`) | Passed in 31 seconds |
| Packages (`npm audit`) | 0 known problems |
| Secrets in the files, the built browser code and all history | Nothing found. Checked with planted keys: all found |
| Code scan (Semgrep 1.190.0, 110 rules, 347 files) | 3 findings, all in files new in this branch, all three fixed. Not run again since |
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
