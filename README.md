# Hikelah!

Easy Singapore trails for families, young parents and anyone curious about the
island's parks. Find a trail on the map, check the weather and closures, then
hand off to Google Maps for directions.

**Live:** https://hikelah.vercel.app

## How it works

| Part | What it uses |
| --- | --- |
| Web app | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS |
| Data | Supabase Postgres (`trails` table) through Prisma; display extras in `public/data/trail-metadata.json` |
| Maps | Google Maps JavaScript API; trail lines from NParks Tracks and Park Connector Loop on data.gov.sg |
| Weather | NEA real-time APIs on data.gov.sg, called server-side by `/api/weather` |
| Hosting | Vercel (push to `main` deploys); PostHog for analytics and error tracking |

`CLAUDE.md` has the full architecture: every page, API route and `lib/` module.

## Run it locally

You need Node 22 (`.nvmrc`) and the values in `.env.example`.

```bash
cp .env.example .env   # fill in DATABASE_URL and GOOGLE_MAPS_API_KEY at least
npm ci
npm run dev            # http://localhost:3000
```

Without a reachable database the home page still loads, and /explore shows the
"something went wrong" page.

| Command | What it does |
| --- | --- |
| `npm run check` | Lint, typecheck and unit tests. Run before every pull request. |
| `npm run build` | Production build |
| `npm test` | Unit tests only (Vitest, `tests/`) |
| `npm run data:check` | Has data.gov.sg published newer trail data? |
| `npm run data:build` | Rebuild `public/data/` map files from data.gov.sg |

## Making a change

1. Branch from `main` and open a pull request.
2. CI runs lint, typecheck, tests, a build and security checks. Vercel builds a
   preview (behind your Vercel login).
3. Merge to `main`. Vercel deploys to production in about two minutes.

Database schema changes go through Prisma migrations, never `prisma db push`
(see `docs/database.md`).

## When something goes wrong

- **Bad deploy:** in Vercel, open the project's Deployments, pick the last good
  production deployment and choose **Instant Rollback**. Then fix forward with a
  pull request.
- **A page shows "We lost the path for a moment":** read the error reference on
  the page, then look it up in Vercel's runtime logs or PostHog error tracking.
- **"max clients reached" from the database:** the Supabase pooler is full.
  `lib/prisma.ts` keeps one connection per server; `DATABASE_URL` should use
  Supabase's transaction pooler (port 6543, `?pgbouncer=true&connection_limit=1`).
- **Lost data:** restore the latest weekly backup (`docs/database.md#backups`).

## What runs on its own

| Job | When | Where |
| --- | --- | --- |
| Open data check | Mondays | `.github/workflows/opendata-refresh.yml` opens a PR when NParks data changes |
| Database backup and restore test | Mondays 2 am SGT | `.github/workflows/db-backup.yml` |
| Security scans | Every PR, plus weekly ZAP scan | `.github/workflows/security.yml`, `docs/security.md` |
| Dependency updates | Mondays | Dependabot (`.github/dependabot.yml`) |
| Keep Supabase awake | Mon and Thu | `.github/workflows/keep-supabase-alive.yml` |

## More

- `CLAUDE.md`: architecture, conventions and the Claude Code agent team (`.claude/agents/`)
- `docs/database.md`: migrations, backups, Row Level Security
- `docs/security.md`: security checks and known gaps
- `docs/opendata.md`, `docs/routes.md`, `docs/closures.md`: where the trail data comes from
- `docs/product/`: one-pager and research

Trail lines contain information from data.gov.sg, used under the
[Singapore Open Data Licence](https://data.gov.sg/open-data-licence).
