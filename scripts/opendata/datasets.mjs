// The data.gov.sg datasets HikeLah builds its map data from.
// Publisher: National Parks Board (NParks). Licence: Singapore Open Data Licence,
// https://data.gov.sg/open-data-licence (attribution shown on /explore).
//
// To add a dataset: add an entry here, a builder in transform.mjs, and a test.

export const DATASETS = [
  {
    key: 'tracks',
    id: 'd_306cc1018cb733346681883ee6d73054',
    name: 'NParks Tracks',
    page: 'https://data.gov.sg/datasets/d_306cc1018cb733346681883ee6d73054/view',
    // Fields used: PARK, TYPE, PARK_TYPE. Updated quarterly.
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
];

// Files the build writes, relative to the repository root.
export const OUTPUTS = {
  tracks: 'public/data/merged-NParks-tracks.geojson',
  loops: 'public/data/park-connector-loops.geojson',
  sources: 'public/data/opendata-sources.json',
};
