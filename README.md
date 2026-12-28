# Hikelah!

A community app for walking in Singapore, made for families, young parents and
anyone curious about the island's trails. Paths, stations, weather and closures
sit on different websites; Hikelah puts what you need for one walk in one place.

Find a trail on the map, see which MRT exit to use, what's along the way and
whether today is a good day to go, then hand off to Google Maps for directions.

Hikelah is an independent project, not a government service.

**Live:** https://hikelah.vercel.app

## How it works

| Part | What it uses |
| --- | --- |
| Web app | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS |
| Trails | Supabase Postgres (`trails` table) through Prisma; photos and guide links in `public/data/trail-metadata.json` |
| Maps | Google Maps JavaScript API, with our own trail lines and routes on top |
| Paths, MRT exits, toilets, water, playgrounds, heritage trees, attractions | Open data from data.gov.sg, built into `public/data/` (`docs/opendata.md` lists the datasets, `opendata-sources.json` their dates) |
| Weather | Real-time readings from data.gov.sg, called server-side by `/api/weather` |
| Closures | Typed in by hand from each park's notices, with dates and links (`docs/closures.md`) |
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
| `npm run data:check` | Has data.gov.sg published a newer version of a dataset we use? |
| `npm run data:build` | Rebuild the open data files in `public/data/` |
| `npm run closures:check` | Which closure notices are ending, changed or unreadable at the source? |

## Making a change

1. Branch from `main`. The branch name decides whether Vercel builds a preview:

   | Branch | Preview? | Use it for |
   | --- | --- | --- |
   | `claude/preview-<topic>` or `preview-<topic>` | Yes, behind your Vercel login | Anything a visitor would see or press |
   | Any other name, such as `claude/<topic>` | No | Docs, tests, workflows, dependency updates |

2. Test locally (`npm run check`, then `npm run build`), and push once, when the
   pull request is finished. Put small related fixes in one pull request.
3. Open the pull request. Whatever the branch is called, GitHub runs lint,
   typecheck, tests, a build and five journeys in a phone-size browser, and
   keeps the screenshots (`docs/browser-tests.md`).
4. Merge to `main`. Vercel deploys to production in a few minutes.

Every push to a preview branch and every merge to `main` is a Vercel build, and
builds use up the plan's allowance. The branch rules are in `vercel.json`
(`git.deploymentEnabled`). An Ignored Build Step is no substitute: the builds it
skips still count as deployments.

Database changes, trail descriptions included, go through Prisma migrations,
never `prisma db push` (see `docs/database.md`). Read `docs/voice.md` before
changing any words a visitor sees; a test checks them.

## When something goes wrong

- **Bad deploy:** in Vercel, open the project's Deployments, pick the last good
  production deployment and choose **Instant Rollback**. Then fix forward with a
  pull request.
- **A page shows "We lost the path for a moment":** read the error reference on
  the page, then look it up in Vercel's runtime logs or PostHog error tracking.
- **"max clients reached" from the database:** the Supabase pooler is full.
  `lib/prisma.ts` keeps one connection per server and moves a session-pooler
  URL to the transaction pooler (port 6543); see docs/database.md#how-the-app-connects.
- **A trail shows an old closure, or misses one:** edit `lib/closures.ts`
  (`docs/closures.md` says how; the weekly check below catches most).

## What runs on its own

| Job | When | Where |
| --- | --- | --- |
| Open data check | Mondays 10 am SGT | `.github/workflows/opendata-refresh.yml` opens a PR when a dataset changes |
| OpenStreetMap paths | The 1st of each month, 10 am SGT | `.github/workflows/osm-refresh.yml` opens a PR when a park's paths change (`docs/opendata.md`) |
| Closure check | Mondays 9:30 am SGT | `.github/workflows/closure-check.yml` keeps one issue listing closure notices to look at (`docs/closures.md`) |
| Keep Supabase awake | Every six hours | `.github/workflows/keep-supabase-alive.yml` loads the live Explore page (`docs/database.md`) |
| Security scans | Every pull request, and weekly | `.github/workflows/security.yml` (`docs/security.md`) |
| Database backup | Mondays 2 am SGT | `.github/workflows/db-backup.yml`; needs one repository secret (`docs/database.md`) |
| Package updates | Weekly, and monthly for the GitHub Actions | `.github/dependabot.yml` opens PRs |

## More

- `CLAUDE.md`: architecture, conventions and the Claude Code agent team (`.claude/agents/`)
- `docs/database.md`: migrations, keeping the database awake, backups, Row Level Security
- `docs/security.md`: the automatic checks and the known gaps
- `docs/opendata.md`, `docs/routes.md`, `docs/closures.md`, `docs/photos.md`: where the trail data and photos come from
- `docs/voice.md`: how the app talks
- `docs/discovery/` and `docs/product/`: research, and the first one-pager

Hikelah contains information from data.gov.sg datasets published by NParks, LTA,
NEA and the Singapore Tourism Board, used under the terms of the
[Singapore Open Data Licence](https://data.gov.sg/open-data-licence).
