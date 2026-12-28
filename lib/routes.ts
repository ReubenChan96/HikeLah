import type { Position } from '@/lib/geo';

// The walks people actually do, as a list of stops. lib/buildRoutes.ts traces
// each one along the NParks path network from stop to stop, so only the
// stops are kept here, not the line: a data refresh redraws every route on
// the new paths.
//
// Adding a route:
//   1. `trail` is the trail's name in the database (one trail can have
//      several routes; the first is the one the map shows, and lib/walks.ts
//      describes the rest).
//   2. Stops are [longitude, latitude]. Named stops show on the map; stops
//      without a name only steer the route onto the right path.
//   3. `reference` is a published length to check against (NParks or
//      AllTrails, with the date read). tests/routes.test.ts fails if the
//      traced route drifts more than 20% from it.

export interface RouteStop {
  /** Shown on the map and in the stop list. Leave out for a steering point. */
  name?: string;
  at: Position;
  /**
   * 'suggested': no open dataset maps the way from the stop before to this
   * one (a stretch of pavement, a new connector), so it's drawn as a
   * straight dotted suggested link instead of traced. Put both stops on the
   * mapped paths at each end, and say why in a comment.
   */
  link?: 'suggested';
  /** The trail's main start (lib/trailStarts.ts), when that isn't the first stop. */
  start?: true;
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
  /**
   * Leave out for a walk inside parks: it's traced on the NParks Tracks
   * paths only. 'connectors' also uses the park connector lines and LTA's
   * cycling paths beside roads, for long routes from park to park (they'd
   * otherwise jump the gaps in straight lines). 'osm' is 'connectors' plus
   * OpenStreetMap's paths, for the small parks no open government dataset
   * maps; the map and trail page then credit OpenStreetMap.
   */
  network?: 'connectors' | 'osm';
  /**
   * How to get from one pathway to the next where the route leaves them, as
   * shown on the trail page: the paths and streets to follow, by their names
   * in the map data, and a line in our own words.
   */
  crossings?: {
    from: string;
    to: string;
    via: string[];
    note: string;
    /** What a walker with a pram or in the rain wants to know, in our own words, from the map data's tags. */
    shelter: string;
    steps: string;
    roads: string;
  }[];
}

/** A crossing's heading, "The Lornie Trail to …", with a capital first letter. */
export function crossingHeading({ from, to }: { from: string; to: string }) {
  return `${from.charAt(0).toUpperCase()}${from.slice(1)} to ${to}`;
}

export const SHAPE_LABELS: Record<RouteDefinition['shape'], string> = {
  loop: 'loop',
  'one-way': 'one way',
  'out-and-back': 'there and back',
};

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
    name: 'Bukit Chandu to the Canopy Walk and back',
    shape: 'out-and-back',
    stops: [
      { name: 'Reflections at Bukit Chandu', at: [103.7925, 1.2805] },
      { name: 'Canopy Walk', at: [103.7915, 1.2842] },
      { name: 'Kent Ridge Park car park', at: [103.7895, 1.287] },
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
      // On the trail east of Sime Track. Further north it snapped onto a
      // playground outside the forest and added a 550 m detour.
      { at: [103.8297, 1.3508] },
    ],
    reference: { km: 12.1, source: 'AllTrails, MacRitchie Reservoir and TreeTop Walk Loop (read 26 Dec 2026)' },
  },
  {
    id: 'macritchie-prunus-petai',
    trail: 'MacRitchie Reservoir Trail',
    name: 'Prunus and Petai boardwalks',
    shape: 'loop',
    stops: [
      { name: 'MacRitchie Reservoir Park', at: [103.8331, 1.3418] },
      { at: [103.836, 1.3459] },
      { name: 'Prunus Trail', at: [103.8325, 1.3455] },
      { name: 'Petai Trail', at: [103.8297, 1.3478] },
      { at: [103.8296, 1.351] },
      { at: [103.8325, 1.349] },
      { at: [103.836, 1.3459] },
    ],
  },
  {
    id: 'macritchie-chemperai',
    trail: 'MacRitchie Reservoir Trail',
    name: 'Chemperai, Jering and Lornie loop',
    shape: 'loop',
    stops: [
      { name: 'MacRitchie Reservoir Park', at: [103.8331, 1.3418] },
      { at: [103.8297, 1.3413] },
      { name: 'Chemperai Trail', at: [103.8236, 1.3442] },
      { name: 'Jering Trail', at: [103.8174, 1.3385] },
      { name: 'Lornie Trail', at: [103.823, 1.343] },
      { at: [103.8297, 1.3413] },
    ],
    reference: { km: 4.8, source: 'NParks, Central Catchment map, Route 2 (read 27 Dec 2026)' },
  },
  {
    id: 'macritchie-jelutong',
    trail: 'MacRitchie Reservoir Trail',
    name: 'Long loop by Jelutong Tower',
    shape: 'loop',
    stops: [
      { name: 'MacRitchie Reservoir Park', at: [103.8331, 1.3418] },
      { at: [103.836, 1.3459] },
      { name: 'MacRitchie Nature Trail', at: [103.8183, 1.3525] },
      { at: [103.8148, 1.356] },
      { at: [103.8112, 1.3565] },
      { name: 'Jelutong Tower', at: [103.808, 1.3535] },
      { at: [103.8145, 1.345] },
      { at: [103.8172, 1.3385] },
      { name: 'Lornie Trail', at: [103.8236, 1.3442] },
      { at: [103.8297, 1.3413] },
    ],
    reference: { km: 11, source: 'NParks, Central Catchment map, Route 4 (read 27 Dec 2026)' },
  },
  {
    id: 'macritchie-rifle-range',
    trail: 'MacRitchie Reservoir Trail',
    name: 'MacRitchie to Rifle Range Road',
    shape: 'one-way',
    stops: [
      { name: 'MacRitchie Reservoir Park', at: [103.8331, 1.3418] },
      { at: [103.836, 1.3459] },
      { name: 'MacRitchie Nature Trail', at: [103.8183, 1.3525] },
      { at: [103.8148, 1.356] },
      { at: [103.8125, 1.3608] },
      { name: 'TreeTop Walk', at: [103.8093, 1.3613] },
      { at: [103.807, 1.3562] },
      { at: [103.808, 1.3535] },
      { name: 'Sime Track', at: [103.805, 1.3568] },
      { at: [103.797, 1.355] },
      { at: [103.7855, 1.3533] },
      { name: 'Rifle Range Road', at: [103.7877, 1.346] },
    ],
    reference: { km: 9.5, source: 'NParks, Central Catchment map, Route 5 (read 27 Dec 2026)' },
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
    id: 'bukit-timah-dairy-farm',
    trail: 'Bukit Timah Nature Reserve',
    name: 'Summit and Dairy Farm Loop',
    shape: 'loop',
    stops: [
      { name: 'Visitor Centre', at: [103.77668, 1.34839] },
      { name: 'Summit', at: [103.7763, 1.3546] },
      { name: 'Dairy Farm Loop', at: [103.7763, 1.359] },
      { at: [103.7748, 1.3595] },
      { at: [103.7763, 1.3546] },
    ],
    // Route 4 (3 km) ends back at the summit; this one also walks down the 1.2 km main road.
    reference: { km: 4.2, source: 'NParks, Bukit Timah Nature Reserve, Routes 4 and 1 (read 27 Dec 2026)' },
  },
  {
    id: 'labrador-coast',
    trail: 'Labrador Nature Park',
    name: 'Labrador Villa Road to the jetty',
    shape: 'out-and-back',
    stops: [
      // Not from the MRT: the creek boardwalk is closed until 31 Mar 2027.
      { name: 'Labrador Villa Road', at: [103.80353, 1.2655] },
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
    name: 'Coney Island bridge to the Riverside Walk',
    shape: 'one-way',
    // Not from Punggol Point: its park is closed until 31 Dec 2027 (lib/closures.ts).
    stops: [
      { name: 'Coney Island bridge', at: [103.91415, 1.41611] },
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
      { name: 'Old Bukit Timah Railway Station', at: [103.78104, 1.33403] },
      { name: 'Hillview', at: [103.7665, 1.3654] },
      { at: [103.75243, 1.39865] },
      { name: 'Kranji end', at: [103.76162, 1.42597] },
    ],
  },
  {
    id: 'faber-labrador',
    trail: 'Mount Faber to Labrador',
    name: 'HarbourFront over the ridges to the sea',
    shape: 'one-way',
    stops: [
      { name: 'HarbourFront MRT (Marang Road)', at: [103.8213, 1.266] },
      { name: 'Marang Trail', at: [103.8205, 1.2685] },
      { name: 'Faber Peak', at: [103.8193, 1.2719] },
      { name: 'Henderson Waves', at: [103.8155, 1.276] },
      { name: 'Telok Blangah Hill Park', at: [103.8128, 1.2779] },
      { name: 'Alexandra Arch', at: [103.8044, 1.2803] },
      { at: [103.8025, 1.2803] },
      { name: 'Labrador Park MRT', at: [103.8022, 1.273] },
      { name: 'Berlayar Creek', at: [103.803, 1.27] },
      { at: [103.8068, 1.2657] },
      { name: 'Labrador jetty', at: [103.80512, 1.26234] },
    ],
  },
  {
    id: 'henderson-telok-blangah',
    trail: 'Henderson Waves and Telok Blangah Hill',
    name: 'Faber Peak to Alexandra Arch',
    shape: 'one-way',
    stops: [
      { name: 'Faber Peak', at: [103.8193, 1.2719] },
      { name: 'Henderson Waves', at: [103.8155, 1.276] },
      { name: 'Telok Blangah Hill Park', at: [103.8128, 1.2779] },
      { name: 'Alexandra Arch', at: [103.8044, 1.2803] },
    ],
  },
  {
    id: 'bukit-timah-mandai',
    trail: 'Bukit Timah to Mandai',
    name: 'Old railway station to Mandai Road',
    shape: 'one-way',
    stops: [
      { name: 'Old Bukit Timah Railway Station', at: [103.78104, 1.33403] },
      { name: 'Hillview', at: [103.7665, 1.36] },
      { name: 'Dairy Farm Nature Park', at: [103.7705, 1.3635] },
      { at: [103.7775, 1.364] },
      { name: 'Zhenghua Nature Park', at: [103.7765, 1.3755] },
      { at: [103.7772, 1.385] },
      { name: 'Track 15', at: [103.7745, 1.3975] },
      { name: 'Mandai Road', at: [103.7785, 1.4105] },
    ],
  },
  {
    id: 'mandai-track-15',
    trail: 'Mandai Track 15',
    name: 'Zhenghua to Mandai Road',
    shape: 'one-way',
    stops: [
      { name: 'Zhenghua Nature Park', at: [103.7767, 1.377] },
      { at: [103.7772, 1.385] },
      { name: 'Track 15', at: [103.7745, 1.3975] },
      { name: 'Mandai Road', at: [103.7785, 1.4105] },
    ],
  },
  {
    id: 'eastern-corridor',
    trail: 'Eastern Corridor',
    // NParks gives 18 km for the corridor; this traces the main way through
    // its stops, 13.8 km. The name says so, because the trail page shows 18.
    name: 'Main way through, Pasir Ris Park to East Coast Park',
    shape: 'one-way',
    network: 'connectors',
    // NParks lists the stops from Pasir Ris to East Coast Park; the order
    // between them follows its route along Sungei Tampines, Tampines Ave 9
    // and 10, Bedok Reservoir and Sungei Bedok.
    stops: [
      { name: 'Kingfisher Bridge, Pasir Ris Park', at: [103.9535, 1.3805] },
      { name: 'Pasir Ris Town Park', at: [103.952, 1.3735] },
      { name: 'Tampines Eco Green', at: [103.95, 1.361] },
      { name: 'Sun Plaza Park', at: [103.94433, 1.36036] },
      // About 650 m of the connector along Tampines Ave 9 (opened 2024) isn't
      // in any open dataset yet.
      { at: [103.93787, 1.36044], link: 'suggested' },
      { name: 'Bedok Reservoir Park (Tampines Ave 10)', at: [103.9255, 1.3473] },
      { name: 'Bedok Reservoir Park (Bedok Reservoir Road)', at: [103.9356, 1.3392] },
      { at: [103.952, 1.3303] },
      { name: 'Sungei Bedok at Bedok Junction', at: [103.9561, 1.32] },
      { at: [103.95165, 1.3126] },
      // The underpass into East Coast Park isn't mapped.
      { name: 'East Coast Park Area G', at: [103.95214, 1.31198], link: 'suggested' },
    ],
    reference: { km: 18, source: 'NParks, Eastern Corridor (read 27 Dec 2026)' },
  },
  {
    id: 'western-adventure-loop',
    trail: 'Western Adventure Loop',
    name: 'Zhenghua Park round to Bukit Batok and back',
    shape: 'loop',
    network: 'connectors',
    // Through the parks NParks names for the loop, along its Park Connector
    // Loop lines.
    stops: [
      { name: 'Zhenghua Park', at: [103.77578, 1.37883] },
      { name: 'Bukit Panjang Park Connector', at: [103.77387, 1.38875] },
      { name: 'Pang Sua Park Connector', at: [103.7555, 1.3835] },
      { name: 'Choa Chu Kang Park Connector', at: [103.74478, 1.37222] },
      { name: 'Bukit Batok West Park Connector', at: [103.75042, 1.35679] },
      { name: 'Bukit Batok Town Park (Little Guilin)', at: [103.7637, 1.348] },
      { name: 'Hillview Park Connector', at: [103.76486, 1.36215] },
      { name: 'Dairy Farm Nature Park', at: [103.77442, 1.36444] },
    ],
    reference: { km: 20, source: 'NParks, Western Adventure Loop (read 27 Dec 2026)' },
  },  {
    id: 'coast-to-coast',
    trail: 'Coast to Coast Trail',
    name: 'Jurong Lake Gardens to Coney Island',
    shape: 'one-way',
    network: 'osm',
    // Checkpoints in order from the official trail guide (Dec 2024). Three
    // stretches between the pathways aren't in any open government dataset,
    // so they're traced on OpenStreetMap's footpaths and streets
    // (scripts/osm/parks.mjs OSM_LINKS), and `crossings` names the way.
    stops: [
      { name: 'Jurong Lake Gardens', at: [103.72632, 1.33685] },
      { name: 'Bukit Batok Nature Park', at: [103.7645, 1.35] },
      { name: 'Hindhede Drive', at: [103.777, 1.3455] },
      { name: 'Adam Road', at: [103.8139, 1.3247] },
      { at: [103.8176, 1.33144] },
      { at: [103.81832, 1.3355] },
      { at: [103.8305, 1.3408] },
      { name: 'Bishan-Ang Mo Kio Park', at: [103.83188, 1.36736] },
      { name: 'Ang Mo Kio Town Garden West', at: [103.8424, 1.37453] },
      { name: 'Luxus Hills Park', at: [103.87503, 1.37953] },
      { name: 'Sengkang Floating Wetland', at: [103.886, 1.399] },
      { name: 'Punggol Waterway Park', at: [103.90545, 1.41005] },
      { name: 'Coney Island Park (west entrance)', at: [103.9152, 1.4163] },
    ],
    reference: { km: 36, source: 'NParks, Coast-to-Coast Trail guide (Dec 2024, read 27 Dec 2026)' },
    // The ways the trace takes, in our own words, from the path and street
    // names in OpenStreetMap (tests/routes.test.ts checks each name is there).
    crossings: [
      {
        from: 'Adam Road',
        to: 'the Lornie Trail',
        via: ['Adam Park Connector', 'Kheam Hock Park Connector', 'Coast-to-Coast Trail', 'Lornie Park Connector'],
        note: 'Up the Kheam Hock Park Connector, with steps, then the Coast-to-Coast path to Lornie.',
        shelter: 'About 230 m under cover, on the Kheam Hock Park Connector.',
        steps: 'About 40 m of steps on its covered bridge. The nearest step-free way is over twice as long.',
        roads: 'No main road to cross on foot.',
      },
      {
        from: 'the Lornie Trail',
        to: 'Bishan-Ang Mo Kio Park',
        via: ['Lornie Park Connector', 'Upper Thomson Park Connector', 'Upper Thomson Road', 'Bright Hill Crescent'],
        note: 'North along the park connector beside Upper Thomson Road, then the quieter side road and Bright Hill Crescent into the park.',
        shelter: 'About 300 m under cover, near Sin Ming Road and along Bright Hill Crescent.',
        steps: 'No steps.',
        roads: 'Cross Upper Thomson Road at the traffic lights and Sin Ming Avenue at the zebra crossing.',
      },
      {
        from: 'Punggol Waterway Park',
        to: 'Coney Island',
        via: ['Punggol Waterway Park', 'Campus Boulevard', 'Punggol Promenade Nature Walk', 'Coney Island Park Connector'],
        note: 'Through Punggol Digital District on Campus Boulevard to the promenade, then over the bridge to the island.',
        shelter: 'No covered walkway on this stretch in the map data.',
        steps: 'No steps.',
        roads: 'Meets Punggol North Avenue and New Punggol Road. The map data shows no crossing there, so check on the ground.',
      },
    ],
  },  {
    id: 'round-island-phase-1',
    trail: 'Round Island Park Connector',
    // Only phase 1 is open: about 75 km from Rower's Bay to Berlayer Creek,
    // round the east of the island (NParks Round Island Route page, updated
    // 16 Nov 2026). The full 150 km isn't open yet, so the name says so.
    name: "Phase 1, Rower's Bay to Labrador",
    shape: 'one-way',
    network: 'connectors',
    stops: [
      { name: "Rower's Bay", at: [103.8635, 1.42215] },
      { name: 'Sengkang Riverside Park', at: [103.88397, 1.39624] },
      { name: 'Punggol Point', at: [103.91369, 1.41876] },
      { name: 'Lorong Halus', at: [103.92978, 1.3885] },
      { name: 'Pasir Ris Park', at: [103.95229, 1.37705], start: true },
      { name: 'Changi Beach Park', at: [103.98962, 1.39201] },
      { at: [103.99847, 1.38906] },
      // The beach path's pieces here aren't joined up in the data.
      { at: [103.9993, 1.3879], link: 'suggested' },
      { name: 'Changi Bay Point', at: [104.03165, 1.35631] },
      { name: 'East Coast Park', at: [103.97537, 1.31687] },
      { at: [103.86826, 1.29442] },
      { name: 'Gardens by the Bay', at: [103.8689, 1.28813] },
      { name: 'Singapore River', at: [103.84401, 1.29007] },
      { name: 'Alexandra Canal', at: [103.81054, 1.29493] },
      { name: 'Berlayer Creek, Labrador', at: [103.80163, 1.26666] },
    ],
    reference: { km: 75, source: 'NParks, Round Island Route phase 1 (read 27 Dec 2026)' },
  },


  {
    id: 'bidadari-lake',
    trail: 'Bidadari Park Connector',
    name: 'Upper Serangoon Road to the lake',
    shape: 'one-way',
    network: 'osm',
    // No open government dataset maps Bidadari's paths yet (the park opened
    // in 2024), so this is traced on OpenStreetMap's: along the park
    // connector from the Woodleigh end, then round the lake.
    stops: [
      { name: 'Upper Serangoon Road side', at: [103.8728, 1.33953] },
      { at: [103.874, 1.3388] },
      { at: [103.8728, 1.338] },
      { name: 'Lakeside', at: [103.8733, 1.3392] },
    ],
  },
  {
    id: 'coney-island-connector',
    trail: 'Coney Island Park',
    name: 'West entrance to East entrance',
    shape: 'one-way',
    network: 'osm',
    // Traced on OpenStreetMap's paths along the park connector on the
    // Serangoon Reservoir side. That's the way round NParks gives on its
    // 14 Dec 2026 notice while part of the main track is closed (to 31 Mar
    // 2027); the mangrove boardwalk, closed to 28 Feb 2027, is off this line.
    stops: [
      { name: 'West entrance', at: [103.9152, 1.4163] },
      { name: 'East entrance', at: [103.9301, 1.3994] },
    ],
  },
  {
    id: 'sungei-buloh-coastal',
    trail: 'Sungei Buloh Wetland Reserve',
    name: 'Coastal Trail, Visitor Centre to Wetland Centre',
    shape: 'one-way',
    network: 'osm',
    // The wheelchair-accessible Coastal Trail on the NParks park map, traced
    // on OpenStreetMap's paths. It passes the turn to Eagle Point but doesn't
    // take it: that boardwalk is closed to 28 Feb 2027 (NParks notice).
    reference: { km: 1.3, source: 'NParks, Sungei Buloh nature walks page, Coastal Trail (read 28 Dec 2026)' },
    stops: [
      { name: 'Visitor Centre', at: [103.7357, 1.4398] },
      { at: [103.7368, 1.4418] },
      { at: [103.7345, 1.4446] },
      { name: 'Wetland Centre', at: [103.73, 1.4459] },
    ],
  },
  {
    id: 'coney-island-beaches',
    trail: 'Coney Island Park',
    name: 'West entrance to the beach path',
    shape: 'out-and-back',
    network: 'osm',
    // Only the first few hundred metres of the main track from the west
    // entrance, well short of the section closed to 31 Mar 2027 (NParks'
    // 14 Dec 2026 notice), then the path along the northern beaches.
    stops: [
      { name: 'West entrance', at: [103.9152, 1.4163] },
      { at: [103.9163, 1.4145] },
      { at: [103.9172, 1.4153] },
      { name: 'Beach path', at: [103.919, 1.4139] },
    ],
  },
];

/** One route per trail for the map: drawing every walk at once would be a tangle. */
export function mapRoutes(routes: RouteDefinition[] = ROUTES): RouteDefinition[] {
  return routes.filter((route, i) => routes.findIndex(r => r.trail === route.trail) === i);
}
