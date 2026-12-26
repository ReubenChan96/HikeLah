import type { Position } from '@/lib/geo';

// The walks people actually do, as a list of stops. lib/buildRoutes.ts traces
// each one along the NParks path network from stop to stop, so only the
// stops are kept here, not the line: a data refresh redraws every route on
// the new paths.
//
// Adding a route:
//   1. `trail` is the trail's name in the database (one trail can have
//      several routes; the first is the one the map shows).
//   2. Stops are [longitude, latitude]. Named stops show on the map; stops
//      without a name only steer the route onto the right path.
//   3. `reference` is a published length to check against (NParks or
//      AllTrails, with the date read). tests/routes.test.ts fails if the
//      traced route drifts more than 20% from it.

export interface RouteStop {
  /** Shown on the map and in the stop list. Leave out for a steering point. */
  name?: string;
  at: Position;
}

export interface RouteDefinition {
  /** URL-safe and stable. */
  id: string;
  trail: string;
  name: string;
  /** A loop returns to its first stop; out-and-back walks back the same way. */
  shape: 'loop' | 'one-way' | 'out-and-back';
  stops: RouteStop[];
  reference?: { km: number; source: string };
}

export const ROUTES: RouteDefinition[] = [
  {
    id: 'southern-ridges',
    trail: 'Southern Ridges',
    name: 'Mount Faber to Kent Ridge Park',
    shape: 'one-way',
    stops: [
      { name: 'Mount Faber', at: [103.8193, 1.2719] },
      { name: 'Henderson Waves', at: [103.8155, 1.276] },
      { name: 'Telok Blangah Hill Park', at: [103.8128, 1.2779] },
      { name: 'Forest Walk', at: [103.808, 1.2779] },
      { name: 'Alexandra Arch', at: [103.8028, 1.28] },
      { name: 'HortPark', at: [103.8003, 1.2794] },
      { name: 'Reflections at Bukit Chandu', at: [103.7925, 1.2805] },
      { name: 'Canopy Walk', at: [103.7915, 1.2842] },
      { name: 'Kent Ridge Park', at: [103.7895, 1.287] },
    ],
    reference: { km: 6.6, source: 'AllTrails, Southern Ridges Trail (read 26 Dec 2026)' },
  },
  {
    id: 'marang-faber',
    trail: 'Marang Trail and Faber Walk, Mt Faber Park',
    name: 'HarbourFront up the Marang Trail to Faber Peak',
    shape: 'one-way',
    stops: [
      { name: 'HarbourFront MRT (Marang Road)', at: [103.8213, 1.266] },
      { name: 'Marang Trail', at: [103.8205, 1.2685] },
      { name: 'Faber Peak', at: [103.8193, 1.2719] },
    ],
  },
  {
    id: 'kent-ridge-chandu',
    trail: 'Kent Ridge Park',
    name: 'Canopy Walk to Bukit Chandu and back',
    shape: 'out-and-back',
    stops: [
      { name: 'Kent Ridge Park car park', at: [103.7895, 1.287] },
      { name: 'Canopy Walk', at: [103.7915, 1.2842] },
      { name: 'Reflections at Bukit Chandu', at: [103.7925, 1.2805] },
    ],
  },
  {
    id: 'macritchie-treetop',
    trail: 'MacRitchie Reservoir Trail',
    name: 'MacRitchie loop via the TreeTop Walk',
    shape: 'loop',
    stops: [
      { name: 'MacRitchie Reservoir Park', at: [103.8331, 1.3425] },
      { at: [103.822, 1.343] },
      { name: 'Jelutong Tower', at: [103.8148, 1.3537] },
      { name: 'TreeTop Walk', at: [103.8121, 1.3598] },
      { name: 'Ranger Station', at: [103.818, 1.3596] },
      { at: [103.83, 1.3555] },
    ],
    reference: { km: 12.1, source: 'AllTrails, MacRitchie Reservoir and TreeTop Walk Loop (read 26 Dec 2026)' },
  },
  {
    id: 'windsor-treetop',
    trail: 'TreeTop Walk (From Windsor Nature Park)',
    name: 'Windsor Nature Park to the TreeTop Walk',
    shape: 'out-and-back',
    stops: [
      { name: 'Windsor Nature Park', at: [103.8253, 1.3592] },
      { name: 'TreeTop Walk', at: [103.8121, 1.3598] },
    ],
  },
  {
    id: 'bukit-timah-summit',
    trail: 'Bukit Timah Nature Reserve',
    name: 'Summit loop',
    shape: 'loop',
    stops: [
      { name: 'Visitor Centre', at: [103.77668, 1.34839] },
      { name: 'Summit', at: [103.7763, 1.3546] },
      { at: [103.7795, 1.3525] },
    ],
    reference: { km: 2.7, source: 'AllTrails, Main Path, Cave and South View Loop (read 26 Dec 2026)' },
  },
  {
    id: 'labrador-coast',
    trail: 'Labrador Nature Park',
    name: 'Labrador Park MRT to the jetty',
    shape: 'out-and-back',
    stops: [
      { name: 'Labrador Park MRT', at: [103.80283, 1.27216] },
      { name: 'Labrador jetty', at: [103.80512, 1.26234] },
    ],
  },
  {
    id: 'bedok-reservoir-loop',
    trail: 'Bedok Reservoir Park',
    name: 'Around the reservoir',
    shape: 'loop',
    stops: [
      { name: 'Bedok Reservoir Park', at: [103.93205, 1.33796] },
      { at: [103.91882, 1.34203] },
      { at: [103.92758, 1.3459] },
      { at: [103.93239, 1.34192] },
    ],
    reference: { km: 4.3, source: 'NParks, Bedok Reservoir Park (4.3 km loop)' },
  },
  {
    id: 'bukit-batok-loop',
    trail: 'Bukit Batok Nature Park Walking Trail',
    name: 'Quarry lake loop',
    shape: 'loop',
    stops: [
      { name: 'Bukit Batok Nature Park', at: [103.76103, 1.34683] },
      { at: [103.76139, 1.34814] },
      { at: [103.76435, 1.35014] },
      { at: [103.76645, 1.34952] },
      { at: [103.76537, 1.3477] },
    ],
  },
  {
    id: 'bukit-gombak-loop',
    trail: 'Bukit Gombak Park',
    name: 'Park loop',
    shape: 'loop',
    stops: [
      { name: 'Bukit Gombak Park', at: [103.75109, 1.36686] },
      { at: [103.75298, 1.3679] },
      { at: [103.75351, 1.36749] },
      { at: [103.75283, 1.36678] },
    ],
  },
  {
    id: 'changi-beach',
    trail: 'Changi Beach Park',
    name: 'Changi Point to the end of the beach',
    shape: 'one-way',
    stops: [
      { name: 'Changi Point', at: [103.98678, 1.39301] },
      { at: [103.9985, 1.38906] },
      { name: 'Changi Beach Park (east end)', at: [104.00583, 1.37099] },
    ],
  },
  {
    id: 'punggol-promenade',
    trail: 'Punggol Promenade Nature Walk',
    name: 'Punggol Point to the Riverside Walk',
    shape: 'one-way',
    stops: [
      { name: 'Punggol Point', at: [103.9117, 1.4212] },
      { at: [103.91364, 1.4038] },
      { name: 'Nature Walk end', at: [103.92565, 1.40052] },
    ],
  },
  {
    id: 'bishan-amk',
    trail: 'Bishan-Ang Mo Kio Park',
    name: 'Pond Gardens to River Plains along the river',
    shape: 'one-way',
    stops: [
      { name: 'Pond Gardens', at: [103.83, 1.365] },
      { at: [103.842, 1.3645] },
      { name: 'River Plains', at: [103.851, 1.36] },
    ],
  },
  {
    id: 'east-coast-park',
    trail: 'East Coast Park',
    name: 'Tanjong Rhu end to Changi end',
    shape: 'one-way',
    stops: [
      { name: 'East Coast Park (Area A)', at: [103.8768, 1.2946] },
      { at: [103.905, 1.2985] },
      { name: 'Bedok Jetty', at: [103.944, 1.3088] },
      { name: 'East Coast Park (Area H)', at: [103.976, 1.3165] },
    ],
    reference: { km: 15, source: 'NParks, East Coast Park (over 15 km of coastline)' },
  },
  {
    id: 'rail-corridor-north',
    trail: 'Rail Corridor',
    name: 'Bukit Timah Railway Station to Kranji',
    shape: 'one-way',
    stops: [
      { name: 'Former Bukit Timah Railway Station', at: [103.77905, 1.34067] },
      { name: 'Hillview', at: [103.7665, 1.3654] },
      { at: [103.75243, 1.39865] },
      { name: 'Kranji end', at: [103.76162, 1.42597] },
    ],
  },
];
