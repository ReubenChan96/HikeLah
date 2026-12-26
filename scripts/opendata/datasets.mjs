// The data.gov.sg datasets HikeLah builds its map data from.
// Publishers: National Parks Board (NParks) for tracks, loops, park
// facilities and heritage trees, Singapore Tourism Board (STB) for
// attractions, Land Transport Authority (LTA) for MRT exits. Licence:
// Singapore Open Data Licence,
// https://data.gov.sg/open-data-licence (attribution shown on /explore and on
// each trail page).
//
// To add a dataset: add an entry here, a builder in transform.mjs, and a test.

export const DATASETS = [
  {
    key: 'tracks',
    id: 'd_306cc1018cb733346681883ee6d73054',
    name: 'NParks Tracks',
    page: 'https://data.gov.sg/datasets/d_306cc1018cb733346681883ee6d73054/view',
    // Fields used: PARK, TYPE, PARK_TYPE, ALLOW_WALKING, ALLOW_WHEELING and
    // PATH_WIDTH. Updated quarterly.
    minFeatures: 5000,
  },
  {
    key: 'loops',
    id: 'd_a69ef89737379f231d2ae93fd1c5707f',
    name: 'Park Connector Loop',
    page: 'https://data.gov.sg/datasets/d_a69ef89737379f231d2ae93fd1c5707f/view',
    // Fields used: PARK, PCN_LOOP.
    minFeatures: 10,
  },
  {
    key: 'attractions',
    id: 'd_0f2f47515425404e6c9d2a040dd87354',
    name: 'Tourist Attractions',
    page: 'https://data.gov.sg/datasets/d_0f2f47515425404e6c9d2a040dd87354/view',
    // Points, not lines. Fields used: PAGETITLE, LATITUDE, LONGTITUDE (sic),
    // ADDRESS, META_DESCRIPTION or OVERVIEW, OPENING_HOURS. STB last
    // updated it in June 2018, so some places may have changed or closed.
    minFeatures: 50,
    points: true,
  },
  {
    key: 'exits',
    id: 'd_b39d3a0871985372d7e1637193335da5',
    name: 'LTA MRT Station Exit',
    page: 'https://data.gov.sg/datasets/d_b39d3a0871985372d7e1637193335da5/view',
    // Publisher: Land Transport Authority (LTA). Points. Fields used:
    // STATION_NA, EXIT_CODE. Feeds "From the MRT" on trail pages.
    minFeatures: 300,
    points: true,
  },
  {
    key: 'facilities',
    id: 'd_14d807e20158338fd578c2913953516e',
    name: 'Park Facilities',
    page: 'https://data.gov.sg/datasets/d_14d807e20158338fd578c2913953516e/view',
    // Points. Fields used: CLASS. Updated every 6 months. HikeLah keeps
    // toilets, drinking water, shelters and playgrounds (FACILITY_KINDS).
    minFeatures: 1000,
    points: true,
  },
  {
    key: 'trees',
    id: 'd_644ff187b6d14d6316f47284a4a6c81f',
    name: 'Heritage Trees',
    page: 'https://data.gov.sg/datasets/d_644ff187b6d14d6316f47284a4a6c81f/view',
    // Points. Fields used: NAME (species), DESCRIPTION ("Common name: ...;
    // found in ..."), HT, HYPERLINK (heritagetrees.nparks.gov.sg).
    minFeatures: 100,
    points: true,
  },
];

// Files the build writes, relative to the repository root.
export const OUTPUTS = {
  tracks: 'public/data/merged-NParks-tracks.geojson',
  loops: 'public/data/park-connector-loops.geojson',
  attractions: 'public/data/attractions.geojson',
  exits: 'public/data/mrt-exits.geojson',
  facilities: 'public/data/park-facilities.geojson',
  trees: 'public/data/heritage-trees.geojson',
  sources: 'public/data/opendata-sources.json',
};
