# Linked routes

Each trail used to be "every NParks line in these parks" (`lib/trailTracks.ts`),
so the map showed a tangle of paths, not the walk people do. Routes fix that:
a route is a list of stops (`lib/routes.ts`), traced along the path network
into one continuous line with a distance (`lib/buildRoutes.ts`).

## Why the network needs repair first

The NParks Tracks file is drawn park by park. Read as-is, its 900 km of lines
fall into about 4,480 separate pieces, and the biggest is 37 km: paths stop a
metre short of the path they meet, and park connectors stop at the kerb on
both sides of a road. `lib/routeGraph.ts` joins them:

| Repair | Rule | Cost to the router |
| --- | --- | --- |
| Join | loose end within 10 m of another line: connect at the nearest point | same as a path |
| Short bridge | loose end within 40 m of a point it can't otherwise reach in a short walk | 3x a path |
| Long bridge | two loose ends up to 250 m apart, pointing at each other | 6x a path |
| Gap | a stop the network can't reach, or only by a long detour: straight line | 6x a path |

After repair: about 500 pieces, the biggest about 290 km. Each route reports
`bridgedMetres` (bridges and gaps), and the map draws gaps of 30 m or more as
dots on the chosen trail, so holes in the data stay visible rather than hidden.

## Several walks on one trail

A trail can have more than one route. The map draws the first (`mapRoutes()` in
`lib/routes.ts`); `lib/walks.ts` gives each walk its own level, distance, time
and tips for "Pick your walk" on the trail's page. A walk whose paths aren't in
the dataset lists its landmarks instead, like the Cave Path at Bukit Timah.

## Adding or fixing a route

1. Add an entry to `ROUTES` in `lib/routes.ts`: the trail's name as in the
   database, named stops at the landmarks, unnamed stops to steer it onto the
   right path, and a published length if there is one.
2. Run `npm test`: `tests/routes.test.ts` traces every route on the real
   file and checks it stays on mapped paths (under 15% bridged), its stops are
   within 300 m of a path, and its length is within 30% of the published one.
3. Look at it on the explore map in the preview deploy.

The routes rebuild from the stops whenever the open data pipeline refreshes
the tracks file, so a route doesn't depend on park names in the dataset.

## Known gaps (26 Dec 2026)

- Rail Corridor: only Bukit Timah Railway Station to Kranji is in the file;
  the southern half is missing, so that's the route.
- Bedok Reservoir: the south shore path is in pieces; about 700 m of the loop
  is bridged, and the loop measures 5.5 km against NParks' 4.3 km.
- No line at all, so the map shows a pin and the page says so
  (`components/NoLineNote.tsx`): Coast to Coast, Round Island, Eastern
  Corridor and Western Adventure Loop (long, need their official line), and
  Coney Island, Sungei Buloh, Kranji Marshes, Bidadari and Sentosa (not in the
  NParks file).
- Chestnut shows its park's paths but has no route: couldn't confirm the
  hiking loop.
- The Park Connector Loop dataset (docs/discovery/data/park-connector-loop.md)
  has NParks' official loops and is the next source for long routes.
