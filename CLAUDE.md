# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

HikeLah is a hiking trail discovery web app for Singapore. Built with Next.js 15 (App Router) + TypeScript + Tailwind CSS, deployed on Vercel, with trail data stored in a PostgreSQL database via Supabase.

- **Live URL:** https://hikelah.vercel.app
- **GitHub:** https://github.com/ReubenChan96/HikeLah
- **Vercel project ID:** `prj_O4eG5ULoThSyo7Fck9golV1QwyDU` (team: `team_RgrIWjJuw9a5qcAyY43PZoTT`)
- **Deployment:** Push to `main` → Vercel auto-deploys
- **Server region:** `sin1` (Singapore, `vercel.json`), next to the Supabase database in ap-southeast-1

## Commands

```bash
npm run dev                # Run dev server on http://localhost:3000
npm run check              # Lint + typecheck + unit tests (run before every PR)
npm test                   # Vitest unit tests (tests/)
npm run build              # Production build
npm run data:check         # Has data.gov.sg published a new version of a dataset we use?
npm run data:build         # Rebuild public/data/ map files from data.gov.sg (see docs/opendata.md)
npm start                  # Serve production build locally
npx prisma studio          # Open Prisma DB GUI in browser
```

Database migrations: read `docs/database.md`. Never run `prisma db push`,
`migrate deploy` or `migrate resolve` against the live database; a person does that.

CI (`.github/workflows/ci.yml`) runs lint, typecheck, tests and build on every pull request.
`.github/workflows/opendata-refresh.yml` checks data.gov.sg every Monday and opens
a pull request when NParks data changes (docs/opendata.md).

## Architecture

```
app/                        → Next.js App Router pages (server components by default)
  layout.tsx                → Root layout: Navbar, Footer, fonts (app/fonts.ts, self-hosted)
  page.tsx                  → Home page: family hero, featured trails and facts from the DB (lib/familyTrails.ts)
  explore/page.tsx          → Explore: trail list and map in one view (ExploreView); ?trail=ID&f=filters
  trails/[id]/page.tsx      → Trail detail: hero, stats, map, weather widget
  map/page.tsx              → Redirects to /explore (the old map page)
  about-me/page.tsx
  not-found.tsx / error.tsx → 404 and "something went wrong" pages (components/states/StatePage.tsx); error.tsx reports to PostHog
  global-error.tsx          → Last resort when the root layout fails (inline styles only)
  explore/loading.tsx, trails/[id]/loading.tsx → Skeletons while the database answers
  sitemap.ts / robots.ts    → /sitemap.xml (pages + open trails, hourly) and /robots.txt
  useful-links/page.tsx    → Useful links: grouped, checked links (lib/usefulLinks.ts) + a guide for every trail
  api/
    trail-tracks/route.ts   → Static: our trails' lines only, cut from the NParks Tracks GeoJSON at build
    routes/route.ts         → Static: linked routes (line, gaps, stops, km), traced at build
    weather/route.ts        → GET /api/weather?lat&lng&region → NEA weather near a trail + hike verdict (cached 5 min)
components/                 → React components ('use client' where interactivity needed)
  Navbar.tsx                → Mobile toggle via useState
  Footer.tsx                → Dynamic year
  explore/ExploreView.tsx   → Client: filters, selection, location; map + bottom sheet (side panel on lg)
  explore/ExploreMap.tsx    → Google Map: trail pins, trail lines, selected-trail highlight, all paths toggle
  explore/BottomSheet.tsx   → Draggable sheet with peek/half/full stops on phones
  explore/TrailPreview.tsx  → Selected trail: stats, Google Maps buttons, facilities
  NavigateButtons.tsx       → Directions / route / send links into Google Maps (explore + trail page)
  TrailMap.tsx              → Trail page map: the trail's line, its stops and nearby attractions
  MapKey.tsx                → What each map line and pin means, drawn from lib/trailLines.ts
  WeatherWidget.tsx         → "Should you hike today?" card: calls /api/weather, shows verdict, readings, forecast
  PhotoCredit.tsx           → Author, date and licence under a trail photo (docs/photos.md)
  NearbyAttractions.tsx     → Trail page: nearest STB attractions, numbered like the TrailMap pins
lib/
  prisma.ts                 → Singleton PrismaClient (globalForPrisma pattern)
  buildTrailData.ts         → Derives CSS filter classes and pill labels from DB fields
  regions.ts                → The only place that reads the five region columns
  filters.ts                → Explore filter groups; OR within a group, AND across groups
  explore.ts                → Builds ExploreTrail (what the list and map need) from a Trail + metadata
  trailNavigation.ts        → Google Maps URLs: start place per trail, curated routes, pin placement
  trailTracks.ts            → Links NParks track lines to our trails by park name; simplifies them
  routes.ts                 → Linked routes: the walks people do, as stops (docs/routes.md)
  routeGraph.ts             → Repairs the NParks lines into one walkable network; shortest paths
  buildRoutes.ts            → Traces each route stop to stop into one line with distance and gaps
  trailLines.ts / mapStyle.ts → Every map colour and pattern; the base map (docs/map-colours.md)
  trailShape.ts / trailOverlay.ts → What to draw for a chosen trail, and how, on both maps
  geo.ts / sheet.ts         → Line simplification and bounds; bottom sheet stops
  weather.ts                → Weather icon, distance, time formatting
  nea.ts                    → Parsers for NEA's data.gov.sg real-time APIs (station readings, 2-hour, 24-hour)
  neaClient.ts              → Server-only fetch of those APIs (x-api-key, 5 min cache, partial failure) → WeatherReport
  hikeAdvice.ts             → The go / caution / wait rules behind "Should you hike today?"
  gmaps.ts / useGoogleMap.ts → Typed one-time Google Maps loader and map hook
  trailMetadata.ts          → Typed import of trail-metadata.json
  openDataSources.ts        → Map data credit on /explore, from opendata-sources.json
  nearbyAttractions.ts      → Picks the attractions near a trail's NParks lines (pure, tested)
  attractionSource.ts       → Server only: reads attractions.geojson and our trails' lines once
  site.ts                   → SITE_URL (NEXT_PUBLIC_SITE_URL), name, description, absoluteUrl, summarise
  structuredData.ts         → schema.org JSON-LD: WebSite (home), TouristAttraction (trail pages)
  usefulLinks.ts            → /useful-links groups, who publishes a link, trail guide list
scripts/
  opendata.mjs              → check / build commands for the open data pipeline
  opendata/                 → dataset list, data.gov.sg client, pure transforms (tested)
tests/                      → Vitest unit tests for lib/ (fixtures in tests/fixtures.ts)
docs/
  database.md               → Migrations, planned schema changes, RLS note
  map-colours.md            → Rules for map colours and patterns
  photos.md                 → Where trail photos come from, licences, how to add one
  discovery/                → Research, competitor and data findings (discovery agents write here)
types/
  trail.ts                  → Trail, TrailMeta, TrailSighting, TrailCardData interfaces
public/
  data/
    merged-NParks-tracks.geojson  → NParks Tracks, read by lib/pathSource.ts and lib/trailTracks.ts (built by scripts/opendata.mjs)
    park-connector-loops.geojson  → PCN loop routes (built by scripts/opendata.mjs; not shown in the UI yet)
    attractions.geojson           → STB tourist attractions, cleaned (built by scripts/opendata.mjs; scripts/opendata/attractionFixes.mjs)
    opendata-sources.json         → Which data.gov.sg versions the files were built from; feeds the map credit
    trail-metadata.json           → Display-only fields (images, links, pills) keyed by trail name
prisma/
  schema.prisma             → Trail model
  migrations/0_init         → Baseline matching the live table (see docs/database.md)
```

### Data Flow

- **Explore page:** `app/explore/page.tsx` (server component) calls `prisma.trail.findMany()`, merges with `trail-metadata.json` via `buildExploreTrail()`, passes `ExploreTrail[]` to `<ExploreView>`. Filtering, selection and "near me" sorting are client-side. The map fetches `/api/trail-tracks` (our trails' lines) and only loads the full 1.5 MB NParks file when someone turns on "All park paths".
- **Trail detail:** `app/trails/[id]/page.tsx` fetches one trail by ID, merges metadata, passes `GOOGLE_MAPS_API_KEY` down to `<TrailMap>`. `<WeatherWidget>` calls `/api/weather`, which calls NEA's APIs on data.gov.sg server-side (`lib/neaClient.ts`). The browser never calls data.gov.sg, so the optional API key stays on the server.
- **Google Maps hand-off:** `lib/trailNavigation.ts` builds Maps URLs (no key, no cost). Directions go to a named start place per trail (`TRAIL_STARTS`); a few trails have a curated multi-stop route (`TRAIL_ROUTES`, max 3 waypoints because that's what Google Maps follows on phones). New trail? Add its start there, and its NParks park names to `TRAIL_TRACK_PARKS` in `lib/trailTracks.ts`.

### Words visitors read

Read `docs/voice.md` before writing or changing any text a visitor sees. Hikelah is an independent community app: it names an agency only in a data credit, on a closure notice, as the publisher of an outside link, or on the About page. `tests/voice.test.ts` fails on any other mention.

### Trail Model (Prisma)

Boolean fields for region (`north`, `south`, `east`, `west`, `central`, read only through `lib/regions.ts`) and terrain (`casualWalk`, `forestedTrail`, `floraFaunaSpotting`, `wildlifeSpotting`). `buildTrailData.ts` derives CSS filter classes from these. Display-only data (images, guide URLs, pills) lives in `trail-metadata.json`, keyed by trail `name`.

### Google Maps Loading

Maps load once per page through `loadGoogleMaps()` in `lib/gmaps.ts`; components use the `useGoogleMap()` hook in `lib/useGoogleMap.ts`, which is Strict Mode safe and typed with `@types/google.maps`. Never use `next/script` inside client components for Google Maps — it causes hydration issues.

Maps are styled in code (`lib/mapStyle.ts`). Do not add a `mapId` to a map: Google then ignores the `styles` array, which is why markers use `google.maps.Marker`. Every line and pin colour lives in `lib/trailLines.ts` and the key (`components/MapKey.tsx`) draws from it. Read `docs/map-colours.md` before changing a map colour; `tests/mapColours.test.ts` checks contrast and colour blindness.

### CSP

`next.config.ts` `headers()` sets Content Security Policy. `'unsafe-eval'` is added to `script-src` in development only (required for Next.js webpack HMR). Modifying allowed domains requires editing `next.config.ts`.

## Environment Variables

Required in `.env`:
- `DATABASE_URL` — PostgreSQL connection string (Supabase)
- `GOOGLE_MAPS_API_KEY` — used server-side in `app/map/page.tsx` and `app/trails/[id]/page.tsx`
- `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN`, `NEXT_PUBLIC_POSTHOG_HOST` — PostHog analytics

Optional:
- `DATA_GOV_SG_API_KEY` — data.gov.sg API key (sent as `x-api-key`). Weather works without it at 6 requests per 10 s; a production key raises that to 30. Server-side only, never `NEXT_PUBLIC_`.

## Tailwind Brand Colours

Defined in `tailwind.config.ts`:
- `brand-dark: #3D550C`, `brand-mid: #4A7212`, `brand-light: #6BA51A`
- `brand-pale: #f0f7e6`, `brand-bg: #FFF9EC`

## Software factory (Claude Code subagents)

HikeLah is built with a small team of subagents in `.claude/agents/`. The main
Claude Code session is the lead: it plans, dispatches agents, merges their
work on a feature branch and opens the pull request. The owner reviews and merges.

| Stage | Agent | Writes to |
| --- | --- | --- |
| Discover | `user-research-synthesiser` | `docs/discovery/research/` |
| Discover | `competitor-scout` | `docs/discovery/competitors/` |
| Discover | `trail-data-scout` | `docs/discovery/data/` |
| Design review | `ux-ia-advisor` | review notes, its own memory |
| Build | `frontend-dev` (worktree) | `app/`, `components/`, `lib/` |
| Build | `data-dev` (worktree) | `prisma/`, `app/api/`, `scripts/`, `lib/` |
| Test | `test-engineer` | `tests/` |
| Review | `code-reviewer` (read-only) | review report |

How work flows:

1. **Discover:** for a new problem, run the discovery agents in parallel and read their findings in `docs/discovery/`.
2. **Spec:** the lead writes a short spec (problem, user, outcome metric, scope) in the PR description or `docs/specs/`.
3. **Build:** dispatch `frontend-dev` and `data-dev` in parallel when their files don't overlap; each works in its own worktree.
4. **Test:** `test-engineer` adds or fixes tests until `npm run check` passes.
5. **Review:** `code-reviewer` (and `ux-ia-advisor` for UI) review the branch; fix Blockers before opening the PR.
6. **Ship:** open a pull request. Only the owner merges to `main`, because that deploys the live site.

Rules every agent follows: work on a branch, never push to `main`, never change Vercel or Supabase settings, never touch the live database, never commit secrets.
