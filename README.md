# VITopia

The website for VITopia, the annual international sports and cultural festival of VIT-AP University, Amaravati.
One site, three complete themes, and an admin dashboard that switches the theme for every visitor at once.

## Run it on your computer

You need Node 20.9 or newer. Nothing else: the local database runs inside the app.

```
npm install
npm run setup:local
npm run dev
```

Open http://localhost:3000. The dashboard is at http://localhost:3000/vitapadmins.
Sign in as `super@vitopia.test` with the `LOCAL_ADMIN_PASSWORD` that `setup:local` wrote to `.env.local`.
`events@`, `media@`, `content@` and `norole@vitopia.test` use the same password and show what the other roles see.

**The local mode is for development only.** It uses an in-process database and local sign-in. A public site must run with `VITOPIA_BACKEND=supabase`; see [DEPLOYMENT.md](DEPLOYMENT.md).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build`, `npm start` | Production build and server |
| `npm run check` | Type check, lint and unit tests |
| `node scripts/scan-secrets.mjs` | Looks for passwords and keys in the files; add `--history` for everything git ever kept |
| `node scripts/load-test.mjs` | Made-up visitors, on this computer only |
| `npm run test:e2e` | Browser tests against the production build (run `npm run build` first) |
| `npm run db:reset:local` | Deletes the local database; it is rebuilt from the migrations and sample data |
| `npm run db:migrate` | Applies migrations to `DATABASE_URL` |
| `npm run admin:bootstrap` | Makes the first Super Admin on Supabase |

Browser tests use Microsoft Edge. Set `PW_CHANNEL=chrome` to use Chrome.

## How it fits together

- **Pages** (`src/app/(public)`) load data and decide logic. **Themes** (`src/themes/*`) decide composition and markup, through one typed interface, `ThemeKit`.
- **The live theme** is one row in the database. The server reads it for every request, so the first HTML is already right. Open tabs learn about a change through Supabase Realtime, or by polling `/api/theme-state`.
- **Security lives in the database.** Row-level security decides who can read and write each table. Theme switches and role changes go through database functions that check the caller. The dashboard hides what you cannot do, but does not rely on hiding it.
- **Registration** never happens here. `/go/register/<event>` re-checks the state and the address, counts the click, and redirects to https://events.vitap.ac.in.

| Folder | Contents |
|---|---|
| `src/themes` | Rangverse, Navarasa and Maya |
| `src/components/shared` | Pieces every theme uses, including the people in Indian dress |
| `src/components/effects`, `src/shaders` | WebGL, cursor trails, particles, scroll effects |
| `src/app/admin`, `src/components/admin`, `src/lib/admin` | Dashboard |
| `supabase` | Migrations, policies, sample data, local shim |
| `tests` | Unit, database and browser tests |

## More

[ADMIN_GUIDE.md](ADMIN_GUIDE.md), [THEME_GUIDE.md](THEME_GUIDE.md), [DEPLOYMENT.md](DEPLOYMENT.md), [TASKS.md](TASKS.md), [SECURITY.md](SECURITY.md),
[content inventory](docs/CONTENT_INVENTORY.md), [asset requirements](docs/ASSET_REQUIREMENTS.md), [testing report](docs/TESTING_REPORT.md)
