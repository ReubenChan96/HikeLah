# Open data pipeline

HikeLah's map lines, park facilities and heritage trees come from NParks open
data on data.gov.sg, the MRT exits from LTA's, and the nearby attractions from
the Singapore Tourism Board's. This page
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
| `tracks` | [NParks Tracks](https://data.gov.sg/datasets/d_306cc1018cb733346681883ee6d73054/view) | `d_306cc1018cb733346681883ee6d73054` | PARK, TYPE, PARK_TYPE, ALLOW_WALKING, ALLOW_WHEELING, PATH_WIDTH |
| `loops` | [Park Connector Loop](https://data.gov.sg/datasets/d_a69ef89737379f231d2ae93fd1c5707f/view) | `d_a69ef89737379f231d2ae93fd1c5707f` | PARK, PCN_LOOP |
| `attractions` | [Tourist Attractions](https://data.gov.sg/datasets/d_0f2f47515425404e6c9d2a040dd87354/view) | `d_0f2f47515425404e6c9d2a040dd87354` | PAGETITLE, LATITUDE, LONGTITUDE, ADDRESS, POSTALCODE, META_DESCRIPTION, OVERVIEW, OPENING_HOURS, URL_PATH, EXTERNAL_LINK |
| `exits` | [LTA MRT Station Exit](https://data.gov.sg/datasets/d_b39d3a0871985372d7e1637193335da5/view) | `d_b39d3a0871985372d7e1637193335da5` | STATION_NA, EXIT_CODE |
| `facilities` | [Park Facilities](https://data.gov.sg/datasets/d_14d807e20158338fd578c2913953516e/view) | `d_14d807e20158338fd578c2913953516e` | CLASS (toilets, drinking fountains, shelters and playgrounds are kept; every class's count is in the refresh PR) |
| `trees` | [Heritage Trees](https://data.gov.sg/datasets/d_644ff187b6d14d6316f47284a4a6c81f/view) | `d_644ff187b6d14d6316f47284a4a6c81f` | NAME, DESCRIPTION ("Common name: ... Found in ..."), HT, HYPERLINK |
| `cycling` | [Cycling Path Network](https://data.gov.sg/datasets/d_8f468b25193f64be8a16fa7d8f60f553/view) | `d_8f468b25193f64be8a16fa7d8f60f553` | CYL_PATH (the town), AGENCY_MAINT; only the lines are used, to join up long routes (docs/routes.md) |

Publishers: National Parks Board (tracks, loops, facilities, heritage trees),
Singapore Tourism Board (attractions) and Land Transport Authority (MRT
exits, cycling paths). LTA also publishes cycling paths on its DataMall, but
DataMall's terms allow personal, non-commercial use only, so Hikelah uses the
data.gov.sg copy. NParks' facilities map has gaps (it shows no toilets along
MacRitchie), so trail pages list only what it finds and never say "none". Licence: [Singapore Open Data
Licence](https://data.gov.sg/open-data-licence); the map credit on /explore and
the credits on trail pages are generated from
`opendata-sources.json`, so their dates are always right.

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

## NParks path flags

NParks draws its paths for maintenance as well as for visitors, and flags
each one. The build keeps three flags on every line group of
`merged-NParks-tracks.geojson`, and drops nothing:

| Property | From | Meaning |
| --- | --- | --- |
| `walk` | `ALLOW_WALKING` | false when NParks closes the path to walkers |
| `wheel` | `ALLOW_WHEELING` | true when NParks marks it fit for wheelchairs and prams |
| `width` | `PATH_WIDTH` | NParks' width band in metres, such as `<2.5` |

Each is null (or empty, for width) when NParks didn't record it, so an older
download still builds.

**Closed to walkers.** In the Aug 2025 data NParks marks 24.7 km closed to
walkers, nearly all of it mountain-bike trails (Chestnut, Pulau Ubin West,
Bukit Timah, Kent Ridge). Some may still be walkable in practice, so they stay
on the map, drawn as *Bikes only* in grey (`displayType()` in
`lib/trailLines.ts`), and the route network (`lib/routeGraph.ts`) gives them
the same cost as a bridge, so routes only use one when nothing else gets
through.

Every rebuild reports, in the pull request and under `datasets.tracks.report`
in `public/data/opendata-sources.json`, the km by track type, the km fit for
wheels, and the metres closed to walkers in each park
(`scripts/opendata/trackReport.mjs`). The git history of that file shows how
NParks' flags change from one release to the next.

**Tried and dropped (Dec 2026):** removing lines under 1 m (2,056 lines,
1 km) and stray scraps under 50 m (under 1 km). They look like noise, but the
route network joins and bridges across them, and without them the Bedok
Reservoir loop route came out 1.7 times its length. Fix the network's joins
before trying again.

**Attractions** (new in Dec 2026, `buildAttractions()`): STB's file is a 2018
export of its website, so the build turns page titles into place names,
repairs double-encoded text, drops duplicates and applies the corrections in
`scripts/opendata/attractionFixes.mjs` (places that have closed, moved or been
renamed since). Each kept place has name, summary, address, hours and link;
the trail page shows name and summary, and measures distance to the trail's
NParks lines (`lib/nearbyAttractions.ts`). When STB publishes an update,
check the pull request's added and removed places against that file.

## Safety checks

The build stops, and no pull request opens, if a download:

- isn't a GeoJSON FeatureCollection, or has fewer features than expected
  (a truncated download);
- has points outside Singapore (for example, coordinates in SVY21 metres);
  for attractions, more than 5% of them;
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
  `trail-metadata.json` are curated by hand, not open data. `lib/trailTracks.ts`
  links each trail to its NParks lines by park name; moving that geometry into
  the database is listed in `docs/database.md`. When that happens, the build would produce a migration
  for review here; it would still never write to the live database itself.
- `park-connector-loops.geojson` is built but not drawn on the map yet.
- data.gov.sg isn't reachable from Claude's cloud sandbox. To build a new
  dataset from there, push the pipeline change to a branch and run **Open
  data refresh** on that branch with *force*; it opens a pull request into the
  branch with the built files.

## OpenStreetMap paths for the small parks

No data.gov.sg dataset maps the paths in Sungei Buloh, Kranji Marshes, Coney
Island, Bidadari or Sentosa's Imbiah area, so those come from OpenStreetMap.

- **Licence:** Open Database Licence (ODbL) 1.0, not the Singapore Open Data
  Licence. The data lives in its own file, `public/data/osm-park-paths.geojson`,
  so the ODbL covers that file only. It carries the licence, the credit and
  the download date. Routes traced on it (`network: 'osm'`, docs/routes.md)
  show "© OpenStreetMap contributors", linked to
  https://www.openstreetmap.org/copyright, on the trail page map and the
  explore map (`components/OsmCredit.tsx`), and the explore and about pages
  credit it too.
- **Which parks are drawn (Dec 2026):** Bidadari; Coney Island along the
  reservoir-side park connector, the way round on NParks' 14 Dec 2026 notice
  while part of the main track is closed; Sungei Buloh's Coastal Trail, which
  skips the closed Eagle Point boardwalk. Not drawn: Kranji Marshes, which has
  only scattered pieces in OpenStreetMap, and Sentosa, whose paths don't say
  which ones make up the Imbiah Trail (1.85 km, Sentosa Nature Discovery to the
  top of Mount Imbiah, per Sentosa's Dec 2016 release). When a closure ends,
  check whether the route should go back on the main path.
- **How it's refreshed:** `.github/workflows/osm-refresh.yml` runs
  `scripts/osm/parks.mjs` by hand from the Actions tab or on the 1st of each
  month, and opens one pull request from `osm/refresh`. That branch doesn't
  build on Vercel (`vercel.json`), so the job never deploys. It needs no secrets,
  and its actions are pinned to commits. Pull requests it opens don't start
  CI, so run the checks and look at the lines before merging.
- **Shelter, steps and crossings (Dec 2026):** the file keeps `covered`,
  `tunnel` and `crossing` (from `footway=crossing`) on every way. The route
  cost uses `covered`, `tunnel` and `highway=steps` on every `network: 'osm'`
  route (docs/routes.md); `crossing` is kept for the trail page's notes. Singapore's covered walkways
  in OpenStreetMap were added from LTA's Covered Linkway data, with LTA's
  go-ahead, by the OpenStreetMap community
  (https://wiki.openstreetmap.org/wiki/Add_sheltered_walkways_in_Singapore).
  We don't use LTA DataMall's own Covered Linkway, Footpath or Road Crossing
  files (Sep 2026): the DataMall site's terms of use (read 28 Dec 2026) limit
  its contents to personal, non-commercial use without LTA's written
  permission. Ask LTA, or wait for them on data.gov.sg, before using them.
- **Closures:** OpenStreetMap doesn't know about closures. Check each park's
  lines against `lib/closures.ts` and the park's own page before showing them.
