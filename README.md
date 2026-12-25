# HikeLah

A Singapore trail finder for families, young parents and anyone curious about
the island's trails. Live at https://hike-lah.vercel.app.

Built with Next.js (App Router), TypeScript, Tailwind CSS, Prisma and Supabase,
deployed on Vercel. Trail lines come from NParks data on data.gov.sg.

## Run it locally

```bash
cp .env.example .env   # fill in DATABASE_URL and GOOGLE_MAPS_API_KEY
npm ci
npm run dev            # http://localhost:3000
```

## Before you open a pull request

```bash
npm run check          # lint, typecheck and unit tests
npm run build
```

CI runs the same checks on every pull request. Merging to `main` deploys the
live site.

## Where things are

- `CLAUDE.md`: architecture, conventions and the Claude Code agent team.
- `docs/database.md`: migrations and planned schema changes.
- `docs/discovery/`: user research, competitors and open data.
