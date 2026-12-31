# Security

## Reporting a problem

Write to the convenor, convenor.vitopia@vitap.ac.in, with "Security" in the subject. Say what you found and how to see it. Please do not open a public issue, do not look at other people's data, and do not test against the live website. We do not offer rewards. *(This address is shown on the website. Confirm that someone reads it before relying on it.)*

## How the website protects itself

| Part | Rule | Where |
|---|---|---|
| Sign-in | Password or university Google account. Everyone in the dashboard, viewers too, also needs a code from an authenticator app, for 12 hours at a time, unless a Super Admin has let that person in without one on the Users page (never another Super Admin; each change is logged). To set the app up they need a setup code that a Super Admin gives them | `src/lib/auth` |
| Dangerous actions | Need a code entered in the last 15 minutes | `app.require_fresh` in the database |
| Who may do what | Decided by the database for every row, not by the page. A role counts only for someone who came through the website and passed the second step | `supabase/migrations` |
| Limits on tries | Counted in the database, so all servers count together. If the database does not answer, sign-in, codes and votes stop, and ordinary pages carry on | `src/lib/auth/rate-limit.ts` |
| Pictures | Uploads are re-encoded and private until something published uses them. A removal counts only once the file is seen to be gone, and is tried again until it is | `src/app/media`, `src/lib/admin/pictures.ts` |
| Database connection | Encrypted, and only to a server that Supabase's own certificate vouches for | `scripts/db-tls.mjs` |
| Watch and backup | Every night and every three hours, from GitHub, once the owner adds two secrets | `.github/workflows/care.yml` |
| Browser rules | A script, or a style sheet written into the page, works only with a code that is new for each page | `src/lib/csp.ts`, `src/proxy.ts` |
| Statements to the database | Only templates from our own source run. Values always travel apart from the text; names of tables and columns come from a fixed list | `src/lib/database/query.ts` |
| Page counter | Counts only real, published pages, asked for by our own pages, with a signed pass that wears out | `src/app/api/view`, `src/lib/view-pass.ts` |
| Live changes | One private channel, to listen only | `supabase/migrations/20261229120000_realtime_private.sql` |
| Unknown addresses | Private and made-up ones get the same answer | `src/lib/public-pages.ts` |
| Record | A copy of both logs that nobody can edit or clear in the dashboard, and that shows if it was changed | `app.audit_trail`, `scripts/audit-export.mjs` |
| Votes | One ballot for each person and vote, held by a unique key | `supabase/migrations` |

## Rules for everyone who changes the code

1. Secrets live only in the host's settings, or in `.env.local` and `.env.supabase` on your own computer. `.env.production` is on GitHub and takes only the four public values that `scripts/scan-secrets.mjs` allows.
2. A name that starts with `NEXT_PUBLIC_` is sent to every visitor.
3. Every new table has row security on. Every new `security definer` function sets `search_path`, checks the caller, and is taken away from `public`. `tests/unit/security.test.ts` fails otherwise.
4. Every new inline script needs `nonce`. Every new outside address goes into `src/lib/csp.ts`.
5. Never log an address, a code, a cookie or a password. Use `securityEvent`, which shortens what it gets.
6. Test only against your own computer, with made-up people.
7. Write every statement as SQL`...` with $1, $2 for values. Anything else is refused when it runs, by `npm run lint`, and by `tests/unit/injection.test.ts`.
8. A new public page goes into `src/lib/public-pages.ts`, or it answers "not found". `tests/unit/pages.test.ts` says so.

Other papers: [after the ARGUS test](FINAL_SECURITY_REMEDIATION_REPORT.md), [audit](SECURITY_AUDIT_REPORT.md), [what was changed](SECURITY_REMEDIATION_REPORT.md), [test results](SECURITY_TEST_RESULTS.md), [going live](PRODUCTION_DEPLOYMENT_CHECKLIST.md), [when something goes wrong](INCIDENT_RESPONSE_PLAN.md).
