# Security audit, December 2026

Audited: commit `5b7ea7a`, which is the version that was live on 26 December 2026, its history, and the settings of the live database (read only: settings and counts, no personal data).
**Verified** means it was seen in the code, the database rules or an answer from the server. **Risk** means it could go wrong but was not shown to. Nothing was attacked on the live site.

| | Critical | High | Medium | Low | Info |
|---|---|---|---|---|---|
| Found | 0 | 2 | 11 | 10 | 4 |
| **Fixed on the live website** (published 26 December 2026, both database steps run) | 0 | 2 | 11 | 10 | 1 |

A second look on the same day found six more things. They are at the end, under "Second look". Their fixes are in the branch `security-final` and are **not live yet**.

## High

**H1. A password alone opened the whole dashboard.** *Verified: 0 second factors for 6 staff accounts.* One guessed or reused password was enough to change content, roles and votes. `src/lib/auth/session.ts`, `sign-in.ts`. **Now:** an authenticator app is required for Super Admin, Admin, Event, Media and Content Admin. Tests: "a password alone does not open the dashboard", "gives a role only to someone who…".

**H2. Unpublished pictures lay in a public folder.** *Verified: bucket `media` was public, and held the vote's designs and any unrevealed artist.* The names are random, so nobody could list them, but anyone given an address kept it for good, and staff addresses never ran out. `src/lib/admin/storage.ts`. **Now:** a private folder; `/media/<name>` checks who asks; voters get links that run out within three hours. Tests: "an uploaded picture stays private…", "links to private pictures".

## Medium

**M1. The database's own address accepted staff sign-ins.** *Verified in the rules.* A staff password worked straight against Supabase, around the website's limits, log and checks. **Now:** a role counts only with a mark that only the website's server can set. Test: "opens nothing to a stolen staff password used straight against Supabase".

**M2. The list of pictures showed drafts and unrevealed artists.** *Verified: rule `media is public` allowed every picture that was not only on a shirt.* **Now:** only pictures that something published uses. Test: "lists a picture for visitors only once…".

**M3. Limits on tries were kept in one server's memory.** *Verified: `Map` in `rate-limit.ts`.* On Vercel each instance counted alone and forgot when it stopped. **Now:** counted in the database.

**M4. `VOTE_SECRET` could be left out.** *Verified in `src/lib/env.ts`.* The key that signs voters' cookies was then made from the database's master key. **Now:** required, 32 characters or more, no replacement. **The live site relies on this until you set one.**

**M5. A Super Admin could clear both logs and leave no copy.** *Verified: `app.clear_log`.* **Now:** a permanent record, chained so that a changed line shows, plus one line for each security event on the host's own log.

**M6. Test accounts were kept off the live site by one setting.** *Verified: `VITOPIA_BACKEND`.* **Now:** a hosted server refuses to start with it, and the test sign-in needs a second setting.

**M7. First passwords never ran out.** *Verified.* **Now:** three days, and they open only the page to choose your own.

**M8. Sensitive actions did not ask who you are again, and a new password left old sessions open.** *Verified.* **Now:** a code from the last 15 minutes, the present password, and every other browser is signed out.

**M9. Staff sessions had no end.** *Verified for password sessions.* **Now:** 12 hours, and at once when a role changes or is taken away.

**M10. Any inline script could run.** *Verified: `script-src 'unsafe-inline'` on every page.* If someone had found a way to put a script in a page, nothing would have stopped it. None was found. **Now:** a new code for every answer. Test: "a script slipped into a page does not run".

**M11. No automatic checks before a version went live.** *Verified: no workflows, no Dependabot.* A teammate's push went straight to visitors. **Now:** checks on GitHub, and the host refuses to publish when types, lint, unit tests or the secret scan fail.

## Low

| | Finding (all verified) | Now |
|---|---|---|
| L1 | Any page took requests of up to 9 MB | 64 KB, 1 KB for page views, 9 MB only for dashboard uploads |
| L2 | Visitors could ask the database for the email behind a username | Only the server's own role |
| L3 | A signed-in player could mark themself verified by DigiLocker, by calling the database directly (DigiLocker is not switched on yet) | Only the server, after DigiLocker answered |
| L4 | Made-up addresses could fill the page-view table | 2,000 new ones a day |
| L5 | Eight wrong passwords from anywhere locked an account for its owner | Counted by address and account together, with a higher limit for the account alone |
| L6 | A Google answer could be used again within its hour | Each works once |
| L7 | Visitors could read who is allowed to see live vote counts | Column hidden |
| L8 | Search engines could list the test address | Marked `noindex` on test, staging and preview addresses |
| L9 | No time limits on database work | 10 seconds for a query, 5 for a lock |
| L10 | Moving pictures (animations) were accepted and could use a lot of memory | Refused |

## Information

- I1. `app.migrations` had no row security. It is not reachable from outside. Fixed.
- I2. Styles still allow `unsafe-inline`: React and the animations set them all the time. A style cannot run code.
- I3. Whoever first signs in with an account that has no authenticator yet can set theirs up. Closed by S3 below.
- I4. A Google client secret and some passwords were pasted into chats during the project. They are not in the code or its history. **They should all be replaced.**

## OWASP Top 10

| | Result |
|---|---|
| A01 Access control | H2, M1, M2, L2, L3, L7 fixed. Row rules on every table; changing an id in a request gives nothing |
| A02 Cryptography | M4 fixed. Authenticator secrets are encrypted for one person each. HTTPS only |
| A03 Injection | None found. Queries take their values apart from the text; React escapes text; the few raw pieces of HTML hold no visitor's words; the CSV download guards against formulas |
| A04 Design | M7, M8, L4, L5 fixed. The approval steps are held by the database |
| A05 Settings | M6, M10, L1, L8 fixed |
| A06 Old packages | `npm audit`: 0 known problems. Every package is used |
| A07 Sign-in | H1, M3, M9, L6 fixed |
| A08 Integrity | M11 fixed. Actions are pinned to exact versions. No data is unpacked into code |
| A09 Logging | M5 fixed |
| A10 Requests to other servers | The server calls only fixed addresses. The one it can be given (`SECURITY_WEBHOOK_URL`) is a server setting |

Also looked at and found sound: tickets and invite codes are long and random and work once in one database step; one ballot for each person by a unique key; links out go only to an approved list; no secret file was ever in git; the live site's `SameSite`, `HttpOnly` and `Secure` cookies; the sign-in with Google checks signature, issuer, audience, time, nonce and university.

## Second look, 26 December 2026 (live version `b0c8286`)

| | How serious | Finding | Live | Branch `security-final` |
|---|---|---|---|---|
| S1 | Medium | The website and the scripts spoke to the database **without encryption**. *Verified: the library does not encrypt unless told to, and Supabase accepts it. The value in Vercel was not read.* Someone on the way between Vercel and Supabase could have read the traffic. No sign that anyone did | Open | Fixed. Encrypted, and refused when the certificate is not Supabase's |
| S2 | Medium | Moving or deleting a picture did not check that the public file was really gone, and could say "done" while it was still open. *Verified in the code. On the live site all 324 old addresses were tried and none opens any more* | Open in the code, no picture affected | Fixed. A list in the database, tried again until the file is seen to be gone |
| S3 | Medium | Five of six admins have not set up their phone app. Whoever knows one of their passwords could set it up first. *Verified: counts in the database* | **Open** | Fixed. A setup code from a Super Admin is needed |
| S4 | Medium | If the database did not answer, each server counted tries on its own, also for sign-in and codes. *Verified in the code* | Open | Fixed for sign-in, codes, setup, portal codes and votes: they stop |
| S5 | Low | A viewer could read players' and voters' details with a password alone. *Verified. No viewer exists on the live site* | No one affected | Fixed. Viewers need the app too |
| S6 | Low | Preview versions on Vercel have the live database's address in their settings. *Verified. Previews ask for a Vercel login, and strangers were turned away* | Open | A preview now refuses to use it, and only `main` is built. Removing the setting is for the owner |

Also found: "Make them private" could end with an error after it had done its work (a rule in the database refused its log line). Nothing was lost. Fixed.
