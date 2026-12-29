# After the ARGUS test: what was found, changed and checked

29 December 2026. Branch `security/argus-remediation`, on top of the live version `37f16d9`. **Nothing in this paper is live yet**, except where it says so. In every part, "in the code" means changed and tested on one computer with made-up people; "seen live" means read on the real servers, changing nothing.

## 1. In short

- **The claim that someone got into the dashboard by SQL injection: no trace of it was found** in anything that is still kept, and no way to do it was found in the code. Older logs are gone, so this is not proof that it never happened (part 2).
- Of the eight ARGUS findings, **five are closed in the code** (F1, F3, F4, F5, and F6 for style sheets; styles on single elements stay allowed, on purpose). **Two are ready and wait for a step by the owner:** F2 a database step and one switch in Supabase, F8 a contact address. **F7 (DNSSEC) is the owner's decision**; the steps are written down.
- Every statement to the database, about 190 in 40 files, now goes through one gate that accepts only text from our own source.
- Four weaknesses that ARGUS did not list were found on the way: three are closed in the code, one can only be watched (part 4).
- The design, themes, loops, music, voting, registration and dashboard are as they were. No package was added.

No website is unhackable, and this paper does not say that this one is.

## 2. The claim: "admin access through SQL injection"

**Outcome: not confirmed.** Read on 29 December, without changing anything. No log was cleared.

| Where | What it says | Speaks |
|---|---|---|
| Permanent record (`app.audit_trail`) | 396 entries, none altered, no gaps, chain whole. Every change of role or access was made by the owner's account | against |
| Accounts | 9, all known to the record, 1 Super Admin. Newest: 27 December, added by the owner. All 7 running sessions belong to the owner | against |
| Live database compared with the code | 125 functions, 117 rules, 90 triggers: all the same. Nothing planted | against |
| Supabase, sign-ins, 28 December 06:00 to 29 December 05:45 UTC | 65 wrong passwords and 30 refused for too many tries, all between 15:09 and 15:32 UTC, which fits the ARGUS test. 2 right passwords; both match the owner's own sign-ins in our list | against |
| Supabase, database errors, same hours | No syntax error (42601), which failed injections usually leave behind. 4 requests for columns that do not exist, through the public interface, refused | against |
| Supabase, public interface, same hours | Private tables: "permission denied". Writing: refused. Guessed names: not found | against |
| Source code | Values always travelled apart from the statement, also before this change. `unsafe()` was used, but only with text from our own source and names from fixed lists. No statement could be built from what a visitor types | against |
| ARGUS report | "No injection found on public pages" | against |
| Vercel | Firewall, last 24 hours: 43,600 let through, 7,600 challenged as a flood, 1 refused. Request logs: the free plan keeps about an hour, so nothing from the test was left | nothing either way |
| Before 28 December 06:00 UTC | Supabase's logs are gone. The owner cleared the dashboard's two lists on 27 December; the permanent record kept its own copy and notes the clearing | nothing either way |

**The four things that get mixed up.** *Failed sign-in:* 65, the testers. *Right password:* 2, the owner. *Second step passed:* only then does a role count, and the database itself checks it. *Something privileged done:* only by the owner's account and the admins the owner added.

**If the person has proof** (a picture, a time, a name of a record), the section "Someone says they got in" in `INCIDENT_RESPONSE_PLAN.md` says what to look at.

## 3. The eight findings

| | Before | Now | State |
|---|---|---|---|
| **F1** False page views. *Seen live:* `/pentest-nonexistent` was counted twice | Any address was counted; other sites on the same domain could send | Counts only pages that exist, entries that are published, and the theme that is on. The request must come from exactly our own address, with a signed pass that the page brought along; a pass is good for 80 views and 12 hours. From one internet address 900 a minute and 20,000 an hour, on all servers together, so a campus fits. What is refused is not counted, and tests prove it | Closed in the code |
| **F2** Open live channel. *Seen live:* 3 messages on invented channels were accepted | Anyone could open channels and send | The website uses one private channel. A database rule lets visitors listen to it; there is no rule for sending. If it does not work, pages ask every 15 seconds, as before | Code and database step ready. **Closed only when the owner switches public channels off** |
| **F3** The "not found" page named private areas | Private and invented addresses differed inside the page | All go to one page. Status, headers and text are the same, apart from the address that the visitor typed. The framework's list of folders is gone. Missing files get a short plain answer | Closed in the code |
| **F4** Expired link named a role | "Ask a Super Admin" | "This link does not work any more. Ask the person who sent it for a new one." | Closed in the code |
| **F5** Script rule trusted all of YouTube | Two whole hosts | Only `/iframe_api` and `/s/player/`. The second host is gone. The dashboard and the vote have no YouTube at all | Closed in the code |
| **F6** Inline styles | Any | A style sheet written into a page needs the page's own code. Styles on single elements stay allowed: React, the 3D and the animations set them all the time, and some change with every frame | Closed for style sheets; the rest is a known limit |
| **F7** DNSSEC | Not signed | Not touched. Registrar and nameservers are both Hostinger. Steps, checks and the way back: `PRODUCTION_DEPLOYMENT_CHECKLIST.md`, part F | **Owner** |
| **F8** No security contact | None | `/.well-known/security.txt` (RFC 9116) and a policy appear once `SECURITY_CONTACT` is set. Until then they do not exist: no address was made up | Ready. **Owner chooses the address** |

**Looked at and not done.** *`strict-dynamic`:* it would switch the address list off, so that any script we trust could load any other; the list is narrower. *Trusted Types:* tried in report-only mode on seven pages of the test copy. Each public page breaks the rule four to seven times, all inside the framework's own script loader; the vote and the sign-in page did not. Switching it on would stop the public site, so it has to wait for the framework. *HSTS preload:* covers all of `protryx.com` and is hard to undo.

## 4. Found on the way

| | What | State |
|---|---|---|
| N1 | Clicks on "Register" could be counted by a page elsewhere that loads the address as a picture, and had no hourly end. The link itself was always safe | Closed in the code: only real visits, 5,000 an hour from one address, 30,000 in all. Whoever is over it still reaches the portal |
| N2 | Passwords can be tried directly at Supabase's public sign-in address. They never show in the dashboard's list, only in Supabase's logs. Supabase limits them, and a right password there opens nothing, because a role counts only after our own second step | Cannot be closed from the website. Written into the incident plan |
| N3 | Many wrong passwords from many places stayed under every single limit, unheard | More than 40 in ten minutes now raise an alarm, once an hour. Requests refused to a signed-in person do too. Both go to `SECURITY_WEBHOOK_URL`, if it is set, without password, code or full address |
| N4 | The page for missing files (such as `/brand/none.png`) was built for one visitor and kept for all, and could carry the address that visitor had asked for. The browser tests found it | Closed in the code: a plain "Not found" that is never kept |

## 5. Sign-in, roles, database

Read again from end to end. No new hole found.

- **Every action asks for itself.** All dashboard and portal actions were called directly: signed out, signed in without a role, and with the database down. None did anything, and none gave away an inner error.
- **A password alone opens nothing.** The role counts only with the second step, checked in the database. Dangerous actions need a code from the last 15 minutes.
- **Nobody can raise themselves.** Tried in every role, also through the database's own functions.
- **Changes work at once.** Switching a person off, a new role, a new password or a reset app ends their sessions.
- **Row security is on for every table.** Visitors can read published content and write nowhere. Every privileged function has a fixed search path, and those that people can call check the caller.
- **Pictures** are re-made on arrival, so a script inside an SVG or a false PNG does not survive. A failed deletion stays on the list and is tried again.
- **Injection on purpose:** 16 tricks, through every function that takes text, as four kinds of caller, and as stored values used later. No rights changed, no table was lost.

**What the gate does** (`src/lib/database/query.ts`). A statement is a template in our source. Values go in separately. Tables come from a fixed list; columns and sort orders must have a safe form. Anything else is refused when it runs, by `npm run lint`, and by a test, so a careless change cannot bring the old way back unnoticed.

## 6. Tests

All on one Windows computer with throwaway databases and made-up people, never on the live site.

| Check | Result |
|---|---|
| Types; lint | Clean; no errors, 2 old warnings about picture tags |
| Unit and database tests | 452 of 452 (269 before) |
| Production build | Built |
| Browser tests | 207 of 207 in the order GitHub uses, and one more for the theme previews, added with the last correction and run with the security tests: public site, all themes and phone sizes, dashboard with every role, sports portal, vote, and attacks from outside (Edge) |
| Moving backgrounds | Maya, the live theme, and Rangverse, at 1440, 820 and 390 pixels: moving, and nothing blocked by the new rules |
| YouTube | The real player script loads. Another YouTube address asked for as a script is blocked |
| Packages (`npm audit`) | 0 known weaknesses |
| Secrets in the code and the built files | None |
| Semgrep | Not on this computer. GitHub runs it on every push; its result stands on the pull request |

**What the tests caught in this work itself:** with the new style rule, the page colour was blocked when the theme changed on an open page. The same rule stopped the dashboard's small theme previews from standing still. Corrected before this paper. One full run also failed in a picture test, because it was started in the wrong order and the security tests had left pictures behind; in the official order it passes.

**Not tested:** real phones; Safari and Firefox on this computer (GitHub does that); the private channel against the real Supabase after the switch; a flood; how much a determined person with many addresses and many passes could still add to the page counter (some, more slowly).

## 7. Before and after

| | Live now | After publishing and part 9 |
|---|---|---|
| Statements to the database | Safe by care | Safe by construction |
| Page counter | Anyone could add invented pages | Real pages only, slowly at most |
| Live channel | Anyone could send | Listen only |
| Private addresses | Named inside the page | Same answer as an invented one |
| Attack on many accounts | Each try noted | Noted and heard |
| Reports from outside | No address | One address, with rules |

## 8. What stays open

- Free plans keep logs for an hour (Vercel) and a day (Supabase), so an incident is mostly gone by the time it is noticed.
- GitHub cannot force a review or the checks on `main` on this plan. Vercel's own checks stop a version that fails.
- There is no staging project. Real servers were only read.
- On 29 December five staff admins had never set up an authenticator, and one more had not confirmed it. Until then they cannot open the dashboard. Setting the app up needs a code from a Super Admin or their own university Google sign-in; a password alone is not enough.
- Whoever opens the Vercel, Supabase, GitHub, Google, Cloudflare or Hostinger account opens the website.
- An outside tester should try the signed-in parts with one made-up account for each role, on a separate copy.

## 9. What needs the owner's yes

Exact steps and ways back are in `PRODUCTION_DEPLOYMENT_CHECKLIST.md`, parts B, C and F.

1. Merge the branch (this publishes it).
2. The database step `20261229120000_realtime_private.sql`.
3. Supabase: public channels off.
4. The security contact.
5. Vercel Firewall: the rule for `/vitapadmins`.
6. DNSSEC, together with whoever owns `protryx.com`.
7. Replacing the keys and passwords that were seen in chats (part B).

## 10. Going back

| | How | Loses |
|---|---|---|
| Website | Vercel, Deployments, the previous one, Promote. If public channels are off, the older version asks every 15 seconds; or switch them on | Nothing |
| Database step | `drop policy "visitors listen for theme changes" on realtime.messages;` | Nothing: it adds one rule and changes no data |
| Contact | Remove `SECURITY_CONTACT` | The page |
| DNSSEC | DS record away first, wait a day, then signing off | |

When something happens: `INCIDENT_RESPONSE_PLAN.md`.

## 11. Ready to go live?

- [x] Findings closed in the code, or written down with an owner
- [x] Unit, database and build checks pass
- [x] Browser tests pass on one computer
- [ ] GitHub's checks pass on the pull request, Semgrep among them
- [ ] Backup, merge, database step, public channels off, and a look at the live site
- [ ] Security contact set
- [ ] Six admins finish their authenticator
- [ ] Seen keys and passwords replaced; two-step sign-in on all provider accounts
- [ ] A fresh backup made and tried out: `backup.mjs save`, then `backup.mjs drill`

## 12. Files

New: `src/lib/database/query.ts`, `src/lib/public-pages.ts`, `src/lib/view-pass.ts`, `src/lib/origin.ts`, `src/lib/disclosure.ts`, `src/lib/admin/old-public.ts`, `src/components/shared/PageColour.tsx`, `src/app/.well-known/*`, `src/app/[...missing]/route.ts`, `tests/unit/injection.test.ts`, `pages.test.ts`, `actions.test.ts`.
Moved: the public "not found" page, to `src/app/(public)/page-not-found`.
Changed most: `src/lib/csp.ts`, `src/proxy.ts`, `src/app/api/view/route.ts`, `src/app/go/register`, `src/components/shared/ThemeWatcher.tsx`, `src/lib/auth/sign-in.ts`, `src/lib/security-log.ts`, `eslint.config.mjs`, and about 40 files where a statement is now written as a template.
Database: `supabase/migrations/20261229120000_realtime_private.sql`. One rule, no data.
