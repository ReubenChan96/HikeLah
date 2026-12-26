# Open data pipeline

HikeLah's map lines come from NParks open data on data.gov.sg. This page
explains how that data gets from data.gov.sg into the app, and what to do
when it changes.

## The short version

1. Every Monday at 10am Singapore time, a GitHub Action
   (`.github/workflows/opendata-refresh.yml`) asks data.gov.sg when each
   dataset was last updated.
2. If a date differs from the one recorded in
   `public/data/opendata-sources.json`, it downloads the data, checks it,
   transforms it and writes the files in `public/data/`.
3. It runs lint, typecheck and tests, then opens (or updates) one pull
   request, `Refresh NParks open data from data.gov.sg`, whose description
   lists what was added, removed and changed.
4. You review it. Merging deploys the new map data to the live site. Nothing
   is ever written to the database.

You can also run it by hand: **Actions → Open data refresh → Run workflow**
(tick *force* to rebuild even when nothing changed), or locally with
`npm run data:check` and `npm run data:build`.

## Datasets

| Key | Dataset | id | Fields used |
| --- | --- | --- | --- |
| `tracks` | [NParks Tracks](https://data.gov.sg/datasets/d_306cc1018cb733346681883ee6d73054/view) | `d_306cc1018cb733346681883ee6d73054` | PARK, TYPE, PARK_TYPE |
| `loops` | [Park Connector Loop](https://data.gov.sg/datasets/d_a69ef89737379f231d2ae93fd1c5707f/view) | `d_a69ef89737379f231d2ae93fd1c5707f` | PARK, PCN_LOOP |

Publisher: National Parks Board. Licence: [Singapore Open Data
Licence](https://data.gov.sg/open-data-licence); the map credit on /explore is
generated from `opendata-sources.json`, so its date is always right.

**How a change is detected:** `GET
https://api-production.data.gov.sg/v2/public/api/datasets/{id}/metadata`
returns `data.lastUpdatedAt`. The build records it (and a SHA-256 of the raw
download) in `opendata-sources.json`; the next check compares against it.

## The transformations

These are the steps that were done by hand in May 2024 (reconstructed from
`NParksTracks_w_Name.geojson` and the first `merged-NParks-tracks.geojson` in
the git history), now in `scripts/opendata/transform.mjs`:

| 2024, by hand | Now, in code |
| --- | --- |
| Download KML, convert to GeoJSON | Download GeoJSON directly |
| Pull PARK, TYPE, PARK_TYPE, PCN_LOOP out of the KML's HTML description table | Read the fields; PCN_LOOP now comes from the Park Connector Loop dataset, joined on park name |
| Dissolve 8,740 segments into one feature per park, which kept only the first segment's type | One feature per park **and** track type, so the map colours stay right |
| Export at full precision with a zero height (6.5 MB) | Drop height, round to about 1 m, simplify within 3 m (about 1.5 MB) |
| Park names in capitals ("ADAM PC") | Title case with PC and PK spelled out ("Adam Park Connector") |

## Safety checks

The build stops, and no pull request opens, if a download:

- isn't a GeoJSON FeatureCollection, or has fewer features than expected
  (a truncated download);
- has points outside Singapore (for example, coordinates in SVY21 metres);
- is missing a field the transform needs;
- would leave the map with under 80% of its current lines (rerun with
  `--allow-shrink` once you've checked the source).

A new track type the map legend doesn't know is not an error: it's listed
under *Check these* in the pull request, because it would show grey until a
colour is added to `lib/trailLines.ts`.

Also check the **Removed** list against `TRAIL_TRACK_PARKS` in
`lib/trailTracks.ts`, which links each trail to NParks park names. If NParks
renames or drops one of those parks, that trail loses its line on the map
until the table is updated.

## Adding a dataset

1. Ask the `trail-data-scout` agent to assess it (`docs/discovery/data/`).
2. Add it to `scripts/opendata/datasets.mjs`.
3. Write a builder in `scripts/opendata/transform.mjs` and tests in
   `tests/opendata.test.ts`.
4. Call it from `build()` in `scripts/opendata.mjs`.

## What this pipeline doesn't do (yet)

- The 25 trails in the database, their facilities and the photos in
  `trail-metadata.json` are curated by hand, not open data. Linking each trail
  to its NParks lines, and moving geometry into the database, are listed in
  `docs/database.md`. When that happens, the build would produce a migration
  for review here; it would still never write to the live database itself.
- `park-connector-loops.geojson` is built but not drawn on the map yet.
