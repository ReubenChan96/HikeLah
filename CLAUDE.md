# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

HikeLah is a hiking trail discovery web app for Singapore. Built with Next.js 15 (App Router) + TypeScript + Tailwind CSS, deployed on Vercel, with trail data stored in a PostgreSQL database via Supabase.

- **Live URL:** https://hikelah.vercel.app
- **GitHub:** https://github.com/ReubenChan96/HikeLah
- **Vercel project ID:** `prj_O4eG5ULoThSyo7Fck9golV1QwyDU` (team: `team_RgrIWjJuw9a5qcAyY43PZoTT`)
- **Deployment:** Push to `main` → Vercel auto-deploys. Other branches get a preview only if named `claude/preview-<topic>` or `preview-<topic>` (`vercel.json`)
- **Server region:** `sin1` (Singapore, `vercel.json`), next to the Supabase database in ap-southeast-1

## Commands

```bash
npm run dev                # Run dev server on http://localhost:3000
npm run check              # Lint + typecheck + unit tests (run before every PR)
npm test                   # Vitest unit tests (tests/)
npm run test:browser       # Phone-size browser tests; CI runs them (docs/browser-tests.md)
npm run build              # Production build
npm run data:check         # Has data.gov.sg published a new version of a dataset we use?
npm run data:build         # Rebuild public/data/ map files from data.gov.sg (see docs/opendata.md)
npm run closures:check     # Are the closure notices still right at the source? (docs/closures.md)
npm start                  # Serve production build locally
npx prisma studio          # Open Prisma DB GUI in browser (it edits whatever DATABASE_URL points at)
```

Database migrations: read `docs/database.md`. Never run `prisma db push`,
`migrate deploy` or `migrate resolve` against the live database; a person does that.

CI (`.github/workflows/ci.yml`) runs lint, typecheck, tests, build and the browser tests on every pull request,
with a throwaway Postgres, and keeps phone screenshots.
`.github/workflows/security.yml` runs npm audit and CodeQL on every pull request and a weekly
OWASP ZAP scan of the live site (docs/security.md).
`.github/workflows/opendata-refresh.yml` checks data.gov.sg every Monday and opens
a pull request when NParks data changes (docs/opendata.md).
`.github/workflows/closure-check.yml` reads the pages behind `lib/closures.ts` every Monday and
keeps one issue of notices to look at; it never edits a notice (docs/closures.md).
`.github/workflows/db-backup.yml` backs up the database every Monday and test-restores it
(docs/database.md#backups). `.github/dependabot.yml` opens weekly dependency update PRs.

## Architecture

```
app/                        → Next.js App Router pages (server components by default)
  layout.tsx                → Root layout: Navbar, Footer, fonts (app/fonts.ts, self-hosted)
  home.css                  → Home page layout and motion (off for people who prefer less motion)
  page.tsx                  → Home page: hero, featured trails and facts from the DB (lib/familyTrails.ts)
  explore/page.tsx          → Explore: trail list and map in one view (ExploreView); ?trail=ID&f=filters
  trails/[id]/page.tsx      → Trail detail: hero, stats, map, weather widget
  map/page.tsx              → Redirects to /explore (the old map page)
  about-me/page.tsx
  whats-new/page.tsx        → Release notes since 2024, with snapshots (lib/releaseNotes.ts)
  icon.tsx / apple-icon.tsx / opengraph-image.tsx → Favicon, home screen icon and default link preview, drawn in lib/brandImage.tsx
  not-found.tsx / error.tsx → 404 and "something went wrong" pages (components/states/StatePage.tsx); error.tsx reports to PostHog
  global-error.tsx          → Last resort when the root layout fails (inline styles only)
  explore/loading.tsx, trails/[id]/loading.tsx → Skeletons while the database answers
  sitemap.ts / robots.ts    → /sitemap.xml (pages + open trails, hourly) and /robots.txt
  useful-links/page.tsx    → Useful links: grouped, checked links (lib/usefulLinks.ts) + a guide for every trail
  api/
    paths/overview, paths/tiles/[tile] → Static: every mapped path, as one light overview and ~4 km detail tiles (lib/pathNetwork.ts)
    paths/picture           → Static: every mapped path as one SVG, for the home page (lib/networkPicture.ts)
    trail-tracks/route.ts   → Static: our trails' lines only, cut from the NParks Tracks GeoJSON at build
    routes/route.ts         → Static: linked routes (line, gaps, stops, km), traced at build
    weather/route.ts        → GET /api/weather?lat&lng&region → NEA weather near a trail + hike verdict (cached 5 min)
components/                 → React components ('use client' where interactivity needed)
  Navbar.tsx                → Sticky header; its height is --header-h in app/globals.css
  Footer.tsx                → Link columns, dynamic year
  LineIcon.tsx              → Hikelah's line icons
  explore/ExploreView.tsx   → Client: filters, selection, location; map + bottom sheet (side panel on lg)
  explore/ExploreMap.tsx    → Google Map: trail pins, trail lines, selected-trail highlight, park paths (off until asked for)
  explore/BottomSheet.tsx   → Draggable sheet with peek/half/full stops on phones
  explore/TrailPreview.tsx  → Selected trail's panel: photo, figures, closures, the walk stop by stop, facilities
  explore/TrailDirections.tsx → The panel's bottom bar: directions to the start, and Start
  explore/WalkBar.tsx       → The same bar during a walk: how sure the pin is, and End
  StartWalkLink.tsx         → Start, from the trail page: opens the walk on Explore
  LineIcon.tsx              → Hikelah's line icons
  explore/TrailListItem.tsx / TrailPhoto.tsx → A row in the list; a photo or a leaf tile
  GetThere.tsx              → Trail page: the one place to start, its station and exit, and one button there (docs/starts.md)
  TrailMap.tsx              → Trail page map: the trail's line, its stops and nearby attractions
  MapKey.tsx                → What each map line and pin means, drawn from lib/trailLines.ts
  WeatherWidget.tsx         → "Should you hike today?" card: calls /api/weather, shows verdict, readings, forecast
  PhotoCredit.tsx           → Author, date and licence under a trail photo (docs/photos.md)
  NearbyAttractions.tsx     → Trail page: nearest STB attractions, numbered like the TrailMap pins
  TrailClosures.tsx         → Trail page: closure box, from the database and lib/closures.ts (docs/closures.md)
  StationTag.tsx            → A station's codes on their line colours, with its name
  NatureNotes.tsx           → Trail page: animals and plants to look out for, with photos
  NParksFacilities.tsx / HeritageTrees.tsx → Trail page: toilets, water, shelters, playgrounds and heritage trees near the paths
  FamilyTrailCard.tsx       → Home page: a featured trail's tall photo card
  home/HeroPhoto.tsx / home/FirstVisitIntro.tsx → Home page: the photo with its drawn trail; the once-only opening
lib/
  prisma.ts                 → Singleton PrismaClient (globalForPrisma pattern)
  buildTrailData.ts         → Derives CSS filter classes and pill labels from DB fields
  facilities.ts             → A trail's facilities: there, not there, or nobody has checked (docs/facilities.md)
  regions.ts                → The only place that reads the five region columns
  levels.ts                 → Basic / Intermediate / Advanced: the only place that reads the difficulty column (docs/levels.md)
  filters.ts                → Explore filter groups; OR within a group, AND across groups
  closures.ts               → Closures typed in from NParks' notices, with dates and sources (docs/closures.md)
  familyTrails.ts           → Home page picks: easy, open, short, with toilets and a photo
  useShare.ts               → The share sheet or a copied link, counted
  explore.ts                → Builds ExploreTrail (what the list and map need) from a Trail + metadata
  trailStarts.ts            → Where each trail starts and the station and exit for it: the only place that says so (docs/starts.md)
  directions.ts             → Google Maps directions links
  trailTracks.ts            → Links NParks track lines to our trails by park name; simplifies them
  routes.ts                 → Linked routes: the walks people do, as stops (docs/routes.md)
  walks.ts                  → Trails with several walks: each one's level, distance, time and tips
  routeGraph.ts             → Repairs the NParks lines into one walkable network; shortest paths
  buildRoutes.ts            → Traces each route stop to stop into one line with distance and gaps
  trailLines.ts / mapStyle.ts → Every map colour and pattern; the base map (docs/map-colours.md)
  trailWalk.ts              → A linked route in words: summary, stops with distances, closures by stop
  trailShape.ts / trailOverlay.ts → What to draw for a chosen trail, and how, on both maps
  walk.ts / useWalk.ts      → A walk under way: what the bar says about the position; starting, resuming, counting
  useLivePosition.ts / useKeepScreenOn.ts → Follows the phone while a walk is on screen; the screen switch
  geo.ts / sheet.ts         → Line simplification and bounds; bottom sheet stops
  weather.ts / weatherQuery.ts → Weather icon, distance, time formatting; checks /api/weather's query
  nea.ts                    → Parsers for NEA's data.gov.sg real-time APIs (station readings, 2-hour, 24-hour)
  neaClient.ts              → Server-only fetch of those APIs (x-api-key, 5 min cache, partial failure) → WeatherReport
  hikeAdvice.ts             → The go / caution / wait rules behind "Should you hike today?"
  gmaps.ts / useGoogleMap.ts → Typed one-time Google Maps loader and map hook
  natureNotes.ts / spotPhotos.ts → "What you might spot": a line and a credited photo for each animal and plant (docs/photos.md)
  trailMetadata.ts          → Typed import of trail-metadata.json
  stations.ts               → Station codes and train line colours
  placesAlong.ts / placesSource.ts → Facilities and heritage trees along a trail (pure / server-only file read)
  pathNetwork.ts / pathSource.ts → Light overview and tiles of all paths (pure / server-only file read)
  openDataSources.ts        → Map data credit on /explore, from opendata-sources.json
  nearbyAttractions.ts      → Picks the attractions near a trail's NParks lines (pure, tested)
  attractionSource.ts       → Server only: reads attractions.geojson and our trails' lines once
  analytics.ts              → Every PostHog event we send, typed; PostHog options; who gets counted (docs/measurement.md)
  releaseNotes.ts           → What's new, newest first; the home page banner comes from the newest (docs/release-notes.md)
  site.ts                   → SITE_URL (NEXT_PUBLIC_SITE_URL), name, description, absoluteUrl, summarise
  structuredData.ts         → schema.org JSON-LD: WebSite (home), TouristAttraction (trail pages)
  usefulLinks.ts            → /useful-links groups, who publishes a link, trail guide list
scripts/
  opendata.mjs              → check / build commands for the open data pipeline
  opendata/                 → dataset list, data.gov.sg client, pure transforms (tested)
  closures.mjs              → weekly closure check: read the pages, compare, keep one GitHub issue
  closures/                 → pure comparison (check.mjs), page reader, issue sync (tested)
tests/                      → Vitest unit tests for lib/ (fixtures in tests/fixtures.ts)
  browser/                  → Playwright: seven journeys at phone size (docs/browser-tests.md)
docs/
  browser-tests.md          → What the browser tests cover, and that they can't see the Google map
  database.md               → Migrations, planned schema changes, RLS note
  facilities.md             → Yes, no or not checked: the source of every "no dogs" and "not wheelchair accessible"
  levels.md                 → What makes a trail Basic, Intermediate or Advanced
  map-colours.md            → Rules for map colours and patterns
  measurement.md            → What we measure and why: the outcome metric and the question each event answers
  photos.md                 → Where trail photos come from, licences, how to add one
  opendata.md / routes.md / closures.md → The data pipeline; how routes are traced; how closures are kept
  release-notes.md          → How to add a release, its banner and its snapshots
  starts.md                 → How each trail's start was chosen, and which ones still need checking on the ground
  voice.md                  → How the app talks, and when it may name an agency
  discovery/                → Research, competitor and data findings (discovery agents write here)
  product/                  → One-pager and research scan from 25 Dec 2026 (dated, not kept current)
types/
  trail.ts                  → Trail, TrailMeta, PhotoCredit interfaces
public/
  data/
    merged-NParks-tracks.geojson  → NParks Tracks, read on the server only (built by scripts/opendata.mjs)
    park-connector-loops.geojson  → PCN loop routes (built by scripts/opendata.mjs; not shown in the UI yet)
    attractions.geojson           → STB tourist attractions, cleaned (built by scripts/opendata.mjs; scripts/opendata/attractionFixes.mjs)
    mrt-exits.geojson             → LTA station exits (built by scripts/opendata.mjs); tests check lib/trailStarts.ts against them
    park-facilities.geojson, heritage-trees.geojson → NParks facilities and trees (built by scripts/opendata.mjs)
    opendata-sources.json         → Which data.gov.sg versions the files were built from; feeds the data credits
    trail-metadata.json           → Display-only fields (images, links, pills; distance and time live in the database) keyed by trail name
prisma/
  schema.prisma             → Trail model
  migrations/               → 0_init is the baseline; trail description changes are migrations too (docs/database.md)
```

### Data Flow

- **Explore page:** `app/explore/page.tsx` (server component) calls `prisma.trail.findMany()`, merges with `trail-metadata.json` via `buildExploreTrail()`, passes `ExploreTrail[]` to `<ExploreView>`. Filtering, selection and "Near me" (only the `NEAREST_COUNT` nearest trails, on the map and in the list) are client-side. The map fetches `/api/trail-tracks` (our trails' lines), `/api/routes` (linked routes) and `/api/paths/overview` (every path, light), then `/api/paths/tiles/[tile]` once you zoom in. The app never sends the 1.6 MB NParks file itself to the browser.
- **Trail detail:** `app/trails/[id]/page.tsx` fetches one trail by ID, merges metadata, passes `GOOGLE_MAPS_API_KEY` down to `<TrailMap>`. Facilities, heritage trees and attractions are read on the server from `public/data/`, so a new data file must also be listed in `outputFileTracingIncludes` in `next.config.ts`. `<WeatherWidget>` calls `/api/weather`, which calls NEA's APIs on data.gov.sg server-side (`lib/neaClient.ts`). The browser never calls data.gov.sg, so the optional API key stays on the server.
- **Getting there:** `lib/trailStarts.ts` holds one start per trail, with its station and exit. The trail page, Explore, the home page and both maps read it, and a trail's pin is its start. `lib/directions.ts` builds the Google Maps link (no key, no cost). New trail? Add its start there, and its NParks park names to `TRAIL_TRACK_PARKS` in `lib/trailTracks.ts`.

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
- `DATABASE_URL` — PostgreSQL connection string (Supabase; `lib/prisma.ts` holds one connection per server)
- `GOOGLE_MAPS_API_KEY` — read in `app/explore/page.tsx` and `app/trails/[id]/page.tsx`, then used in the browser, so restrict the key to our domains in Google Cloud
- `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` — PostHog analytics; only the site at `SITE_URL` sends anything (`lib/analytics.ts`)

Optional:
- `NEXT_PUBLIC_SITE_URL` — the site's address in links, the sitemap and previews (`lib/site.ts`). Set it when the site moves to its own domain, or PostHog stops counting visits.
- `DATA_GOV_SG_API_KEY` — data.gov.sg API key (sent as `x-api-key`). Weather works without it at 6 requests per 10 s; a production key raises that to 30. Server-side only, never `NEXT_PUBLIC_`.

## Tailwind Brand Colours

Defined in `tailwind.config.ts`:
- `brand-dark: #3D550C`, `brand-mid: #4A7212`, `brand-light: #6BA51A`
- `brand-pale: #f0f7e6`, `brand-bg: #FFF9EC`, `brand-deep: #24380A`
- `leaf: #CBDBA3` for the header (`leaf-line: #A8BC7B`, `leaf-mist: #E9F0D8` for the footer)
- `sun: #F6B93B` (`sun-light: #FAD27A`), `ink: #1F2A14` for text

## Software factory (Claude Code subagents)

HikeLah is built with a small team of subagents in `.claude/agents/`. The main
Claude Code session is the lead: it plans, dispatches agents, merges their
work on a feature branch and opens the pull request. The owner reviews and merges.

| Stage | Agent | Writes to |
| --- | --- | --- |
| Discover | `user-research-synthesiser` | `docs/discovery/research/` |
| Discover | `competitor-scout` | `docs/discovery/competitors/` |
| Discover | `trail-data-scout` | `docs/discovery/data/` |
| Design review | `ux-ia-advisor` | review notes, its own memory (`.claude/agent-memory/ux-ia-advisor/`) |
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
6. **Ship:** name the branch `claude/preview-<topic>` when a visitor would see the change, and `claude/<topic>` when not (README, "Making a change"). Test locally, then push once per finished PR: every push to a preview branch is a Vercel build. Open a pull request, with the preview link if it has one. Only the owner merges to `main`, because that deploys the live site.

Rules every agent follows: work on a branch, never push to `main`, never change Vercel or Supabase settings, never touch the live database, never commit secrets.
