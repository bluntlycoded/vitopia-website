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

**The site is flooded.** Vercel, Firewall, Attack Challenge Mode. Then find the pattern and add a rule.

**A bad version is live.** Vercel, Deployments, the last good one, Promote.

**The database is lost or wrong.** Close the vote and the portal. New Supabase project, `migrate.mjs`, then `backup.mjs restore FILE` with the new project's address in `.env.restore`. Put the new address and keys in Vercel. Everybody signs in again. Pictures are not in the backup: copy the storage folders `media` and `vault` from the old project, or upload them again.

**The only Super Admin lost their phone and codes.** `node --env-file=.env.supabase scripts/reset-mfa.mjs THEIR-EMAIL`, then again with `--go`.

**"The permanent record does not fit together."** Someone changed it with the database's own password. Treat it as serious, 1. Compare with the last export: `audit-export.mjs compare FILE`. Change the database password.

## If personal data has got out

Tell the university's data protection contact at once. India's Digital Personal Data Protection Act asks for notice to the Data Protection Board and to the people concerned. The university's legal office decides what to say and by when. Write down whose data, which kind, how many, since when.

## Afterwards, within a week

What happened, why, what stopped it, what to change, who does it, by when. No blame. Add a test for it.

## Regular work

| When | What |
|---|---|
| Every week | Backup, kept in two places. Permanent record exported to a place dashboard admins cannot reach. Read Sign-ins |
| Every month | Look at who has access. Merge Dependabot's updates |
| Before the festival | Restore the newest backup into an empty project. Practise "an admin account is in the wrong hands" |

**Kept for:** activity and sign-in logs 180 days; permanent record until a year after the festival; backups 90 days; personal data of players and voters until the festival office no longer needs it, then deleted. *The office has to confirm these.*
**Aims:** at most one week of work lost (one day in festival month, with daily backups), working again within four hours. The four hours have not been tried with the real project.
