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

## Long routes between parks

Long park connector routes (Eastern Corridor, Western Adventure Loop, Coast to
Coast) leave
the parks, so they set `network: 'connectors'`: they're traced on the Tracks
lines plus the Park Connector Loop lines and LTA's Cycling Path Network
(`routeNetwork()` in `lib/routeGraph.ts`). A park connector costs the same as
a footpath and a cycling path beside a road costs 1.4x, so a route keeps to
parks and connectors and uses the road only between them. Walks inside a park
leave `network` out: the extra lines would pull their stops onto roads.

Small parks no open government dataset maps (Bidadari, Coney Island, Sungei Buloh) set
`network: 'osm'`: the connector network plus OpenStreetMap's paths from
`public/data/osm-park-paths.geojson` (docs/opendata.md). Their summary has
`osm: true`, and the trail page map and the explore map then show
"© OpenStreetMap contributors". Check the park's own page for closures first:
OpenStreetMap doesn't know about them.

Where no open dataset maps a stretch at all, like the 2024 connector along
Tampines Ave 9, the stop after it is marked `link: 'suggested'`. That leg is
drawn as a straight gap, the dotted Hikelah suggested-link style, and counts
toward `bridgedMetres`. Put both stops on the mapped paths at each end, and
say in a comment why the stretch is missing.

## Several walks on one trail

A trail can have more than one route. The map draws the first (`mapRoutes()` in
`lib/routes.ts`); `lib/walks.ts` gives each walk its own level, distance, time
and tips for "Pick your walk" on the trail's page. A walk whose paths aren't in
the dataset lists its landmarks instead, like the Cave Path at Bukit Timah.

## Where a walk starts

A route begins at the trail's start in `lib/trailStarts.ts` (docs/starts.md). If the
start is partway along, like Round Island's, mark that stop `start: true`: the map
then tags both ends "Finish" and counts distances from the start.

## Adding or fixing a route

1. Add an entry to `ROUTES` in `lib/routes.ts`: the trail's name as in the
   database, named stops at the landmarks, unnamed stops to steer it onto the
   right path, and a published length if there is one.
2. Run `npm test`: `tests/routes.test.ts` traces every route on the real
   file and checks it stays on mapped paths (under 15% bridged), its stops are
   within 300 m of a path, and its length is within 30% of the published one.
3. Look at it on the explore map in the preview deploy (name the branch
   `claude/preview-<topic>` to get one).

The routes rebuild from the stops whenever the open data pipeline refreshes
the tracks file, so a route doesn't depend on park names in the dataset.

## Known gaps (27 Dec 2026)

- Rail Corridor: only Bukit Timah Railway Station to Kranji is in the file;
  the southern half is missing, so that's the route.
- Coast to Coast measures 38.9 km against the guide's 36 km. The stops are
  the guide's checkpoints in order. Three stretches aren't in any open
  government dataset, so they're traced on OpenStreetMap's footpaths and
  streets (`network: 'osm'`, boxes in `scripts/osm/parks.mjs` OSM_LINKS):
  Adam Park Connector up to Lornie, Lornie along Upper Thomson Road to
  Bishan-Ang Mo Kio Park, and Punggol Waterway through Campus Boulevard to
  the Coney Island bridge. Streets cost 1.5x a path and main-road pavements
  2x, so the trace keeps to paths where it can. On OpenStreetMap lines, a
  metre under cover (a covered walkway or underpass) counts 0.8x, so the
  trace takes shelter that adds up to a quarter more walking on that stretch,
  and steps count 3x, so it goes round them where the step-free way is no
  more than three times as long. Each crossing also says how much is under
  cover, where the steps are and how to cross main roads (`shelter`, `steps`,
  `roads`), measured on the trace in Dec 2026. That text is written by hand,
  so check it against the trace after each OpenStreetMap refresh. The route's `crossings` name
  the way on the trail page. The guide
  also lists a tenth checkpoint, Rower's Bay Park, which isn't drawn. Part
  of the Ang Mo Kio Ave 6 connector is closed to the end of 2028 (see
  `lib/closures.ts`).
- Punggol Promenade Nature Walk follows the shore from the bridge to Coney
  Island, 2.3 km against the published 2.4 km. Punggol Point Park, the usual
  start, is closed until 31 Dec 2027.
- Bedok Reservoir (still open): at the east end the line goes round by the
  Bedok North connector, about 0.8 km more. The Park Connector Loop file has
  the north and west shores as one 3.5 km line, but the south shore is only
  in short pieces, under the 300 m a stop can snap to, so neither steering
  stops nor a dotted link (which takes the loop past the 15% bridged limit)
  fixes it. It needs a better south shore line in the data. Meanwhile the
  trail panel shows the published 4.3 km and leaves the walk's distances out
  (`panelLengths()` in `lib/explore.ts`).
- Eastern Corridor measures 13.8 km against NParks' 18 km. The stops follow
  NParks' list; two short stretches are suggested links (Tampines Ave 9, and
  the underpass into East Coast Park).
- Western Adventure Loop measures 20.0 km, as NParks says. NParks' own
  brochure lists segments that add to about 29 km, and the Park Connector
  Loop file's "Western Adventure Loop" lines add to 54 km, because they
  include every connector in the west, so the route follows the 20 km loop
  through the parks NParks names.
- No line at all, so the map shows a pin and the page says so
  (`components/NoLineNote.tsx`): Kranji Marshes and Sentosa.
- Chestnut shows its park's paths but has no route: couldn't confirm the
  hiking loop.
