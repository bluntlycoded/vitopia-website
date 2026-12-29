# When something goes wrong

**In charge:** the convenor decides, a Super Admin acts, one person writes down times and steps. *Fill in names and phone numbers here and keep a printed copy: ____________*

## First ten minutes

1. Write down what was seen, when, and by whom. Take pictures of the screen. Delete nothing.
2. Choose how serious it is:

| | Example | Act within |
|---|---|---|
| 1 | Someone else is in the dashboard; personal data has got out; votes were changed | 15 minutes |
| 2 | Defaced page, sign-in not working, a leaked key | 1 hour |
| 3 | Strange traffic, many wrong passwords | 1 day |

3. Save the evidence: `node --env-file=.env.supabase scripts/audit-export.mjs save record-DATE.jsonl`, and download Vercel's logs at once, because they are kept only briefly.

## What to do

**An admin account is in the wrong hands.** Users: switch it off (ends every sign-in at once). Reset its authenticator app. Read Activity log for what it did. Undo with each page's history. Give a new first password only after speaking to the person.

**A key has leaked.** Make a new one, put it in Vercel, redeploy, then remove the old one. `SUPABASE_SECRET_KEY` and the database password first: they open everything. `AUTH_SECRET`: everybody sets up their app again. `VOTE_SECRET`: voters sign in again.

**The vote looks wrong.** Close voting. Export the record. Compare "People who voted" with the results. One person can have only one ballot; a deleted vote leaves a line in the record. Do not delete votes until the convenor has decided.

**Someone says they got in.** Ask how, when and what they saw, and change nothing yet. Then look in this order, and write down what each one says:
1. The permanent record (`audit-export.mjs`): is it whole, and are there changes to access or content nobody on the team made?
2. Users: accounts nobody knows, roles nobody gave. Activity log, sign-ins: "in", "wrong" and "blocked" are different things, and a right password alone opens nothing without the second step.
3. Supabase, Logs, soon: a free project keeps about a day. `auth_logs` for the passwords tried straight at Supabase, which never reach our own list; `postgres_logs` for error 42601, the mark of an injection that broke a statement; `edge_logs` for the public interface.
4. Vercel, Logs and Firewall: about an hour on Hobby.
5. `node --env-file=.env.supabase scripts/watch.mjs`.
No trace is not proof that nothing happened, only that nothing was found in what is still kept. Say it like that.

**The site is flooded.** Vercel, Firewall, Attack Challenge Mode. Then find the pattern and add a rule.

**A bad version is live.** Vercel, Deployments, the last good one, Promote.

**The database is lost or wrong.** Close the vote and the portal.
1. Newest backup: GitHub, Actions, care, the last green run, Artifacts. Unpack it.
2. Try it first: `node --env-file=.env.supabase scripts/backup.mjs drill vitopia.backup` brings it back in memory only.
3. New Supabase project, its address in `.env.restore`, `migrate.mjs`, then `backup.mjs restore vitopia.backup`.
4. The new address and keys into Vercel, redeploy. Everybody signs in again. The phone apps still work if `AUTH_SECRET` is the same.
5. Pictures are not in the backup: copy the storage folder `vault` from the old project, or upload them again.

**An email says "care" failed.** Open the run and read the red lines. They hold counts, never names.
- *access changed, app reset, setup code, votes deleted:* ask the Super Admin whether it was them. If not: "An admin account is in the wrong hands".
- *wrong sign-ins, guessing, unusually many tries:* Activity log, Sign-ins. If it goes on: Vercel, Attack Mode.
- *a public copy:* Media library shows it, with a button to try again.
- *the permanent record does not fit:* see below.
- *the backup itself:* press "Re-run". Twice in a row: make one by hand.

**The only Super Admin lost their phone and codes.** `node --env-file=.env.supabase scripts/reset-mfa.mjs THEIR-EMAIL`, then again with `--go`. It prints a setup code.

**"The permanent record does not fit together."** Someone changed it with the database's own password. Treat it as serious, 1. Compare with the last export: `audit-export.mjs compare FILE`. Change the database password.

## If personal data has got out

Tell the university's data protection contact at once. India's Digital Personal Data Protection Act asks for notice to the Data Protection Board and to the people concerned. The university's legal office decides what to say and by when. Write down whose data, which kind, how many, since when.

## Afterwards, within a week

What happened, why, what stopped it, what to change, who does it, by when. No blame. Add a test for it.

## Regular work

| When | What |
|---|---|
| Every night, by itself | Encrypted backup, tried out, and the permanent record, kept at GitHub. *Starts once the two secrets are set: checklist, D. Until then by hand every week* |
| Every three hours, by itself | A look for trouble |
| Every week | Read Sign-ins. Keep one backup away from GitHub too, for instance on the festival office's drive |
| Every month | Look at who has access. Merge Dependabot's updates |
| Before the festival | Restore the newest backup into an empty Supabase project. Copy the picture folder `vault`. Practise "an admin account is in the wrong hands" |

**Kept for:** activity and sign-in logs 180 days; permanent record until a year after the festival; backups 14 days, Sunday's 90 days; personal data of players and voters until the festival office no longer needs it, then deleted. *The office has to confirm these.*
**Aims:** at most one day of work lost, working again within four hours. A backup of the live database was brought back in memory on 26 December 2026, every row. The four hours have not been tried with a second project.
